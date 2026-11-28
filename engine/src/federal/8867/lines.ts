/*
 * Form 8867 rules, from the form face (irs-8867-face-2025) and its
 * instructions (irs-8867-inst-2025). The form holds no amounts: each line is
 * the paid preparer's stated answer, or a skip or an N/A that the return
 * itself settles. Pure functions; the bindings and the blind check call them.
 */

import type { Form8867AnswersFactValue, Form8867PreparerFactValue } from "../../facts/index.js";
import { unsupported, type Unsupported } from "../../types.js";

export const TAX_YEAR = 2025;

/* "For tax year 20__": the widget holds the last two digits (maxLength 2). */
export const TAX_YEAR_DIGITS = String(TAX_YEAR).slice(-2);

/* The "N/A" answer of lines 9c and 12, as the fact states it. */
export const NOT_APPLICABLE = "not_applicable";

/* One question's boxes: Yes, No or N/A checked. */
export type Choice = "yes" | "no" | "na";
/* A line's choice, blank (skipped or not stated yet), or the gap of the return line it waits on. */
export type LineChoice = Choice | Unsupported | undefined;
/* Whether the return claims a benefit: a box, blank while it waits, or a gap. */
export type Claim = boolean | Unsupported | undefined;

/* Between two documents on line 5's list. */
const DOCUMENT_SEPARATOR = "; ";

export type Preparer = Partial<Form8867PreparerFactValue>;
export type Answers = Partial<Form8867AnswersFactValue>;

/* Part I's four boxes: each benefit the return claims. */
export interface Claims {
  eic: Claim;
  ctc: Claim;
  aotc: Claim;
  hoh: Claim;
}

const isGap = (value: unknown): value is Unsupported =>
  typeof value === "object" && value !== null && "unsupported" in value;

export const yesNo = (answer: boolean | undefined): Choice | undefined =>
  answer === undefined ? undefined : answer ? "yes" : "no";

/* A Yes/No/N/A answer as the fact states it. */
export const yesNoOrNotApplicable = (
  answer: boolean | typeof NOT_APPLICABLE | undefined,
): Choice | undefined => (answer === NOT_APPLICABLE ? "na" : yesNo(answer));

/*
 * The return claims only head of household filing status: the HOH box and
 * none of the three credit boxes. A credit box that still waits, or is a gap,
 * leaves the answer open (the first gap wins).
 */
export function claimsOnlyHoh(claims: Claims): Claim {
  const credits = [claims.eic, claims.ctc, claims.aotc];
  if (claims.hoh === false || credits.includes(true)) return false;
  const gap = [claims.hoh, ...credits].find(isGap);
  if (gap !== undefined) return gap;
  if (claims.hoh === undefined || credits.includes(undefined)) return undefined;
  return true;
}

/*
 * Lines 2 and 7: "If the taxpayer claimed HOH filing status and did not claim
 * any of the credits, check the 'N/A' box"
 * (irs-8867-inst-2025::sec::line-2::b01, ::line-7::b01). Otherwise the
 * preparer's answer.
 */
export function creditQuestionLine(onlyHoh: Claim, answer: boolean | undefined): LineChoice {
  if (onlyHoh === true) return "na";
  if (onlyHoh === false) return yesNo(answer);
  return onlyHoh;
}

/*
 * Parts II to V: "If the return does not claim EIC, go to Part III" and the
 * like (irs-8867-face-2025::sec::face-part-ii::b01 to face-part-v::b01). A
 * part's lines print only when its benefit's box is checked; they wait with
 * the box, and share its gap.
 */
export function partLine(claim: Claim, line: () => LineChoice): LineChoice {
  if (claim === true) return line();
  if (claim === false) return undefined;
  return claim;
}

/*
 * Lines 4a and 4b: "If 'Yes,' answer questions 4a and 4b. If 'No,' go to
 * question 5" (irs-8867-face-2025::sec::face-part-i::b02).
 */
export const asksInquiries = (answers: Answers): boolean =>
  answers.informationAppearedIncorrect === true;

export const inquiryLine = (answers: Answers, answer: boolean | undefined): LineChoice =>
  asksInquiries(answers) ? yesNo(answer) : undefined;

/*
 * Line 5's box is one widget of five printed lines at 8 points, about 105
 * characters a line. The PDF wraps a list at word breaks and cuts off what
 * falls below the fifth line, so a longer list is a gap, not a cut list.
 */
export const DOCUMENTS_LINE_MAX_CHARACTERS = 440;

/*
 * Line 5's list ("List the documents provided by the taxpayer in the space
 * provided", line-5::b01); blank with none. A list longer than the space
 * provided is unsupported: the engine attaches no continuation statement.
 */
export function documentsLine(documents: readonly string[]): string | Unsupported | undefined {
  const listed = documents.map((each) => each.trim()).filter((each) => each !== "");
  if (listed.length === 0) return undefined;
  const text = listed.join(DOCUMENT_SEPARATOR);
  if (text.length <= DOCUMENTS_LINE_MAX_CHARACTERS) return text;
  return unsupported(
    `Line 5's list of documents is ${text.length} characters, more than the ${DOCUMENTS_LINE_MAX_CHARACTERS} that fit in the space provided; the engine attaches no continuation statement.`,
  );
}

/*
 * Line 7a: "(If credits were disallowed or reduced, go to question 7a; if
 * not, go to question 8.)" (irs-8867-face-2025::sec::face-part-i::b03). The
 * return settles it: a stated earlier denial asks it, and Yes prints when
 * this return attaches Form 8862 (its line 2 has a checked box). With a
 * denial stated and no Form 8862 needed (the credit is not claimed again, or
 * a ban stops it), N/A. With no denial, 7a is skipped on every return, also
 * when line 7 is N/A: line 7's N/A rule ("If the taxpayer claimed HOH filing
 * status and did not claim any of the credits, check the 'N/A' box",
 * irs-8867-inst-2025::sec::line-7::b01) names line 7's box, and the face's
 * arrow still sends a return with no denial to question 8. A denial on a
 * head of household return with no credit is N/A: no Form 8862 is needed.
 */
export function recertificationLine(
  onlyHoh: Claim,
  denialStated: boolean,
  form8862Attached: Claim,
): LineChoice {
  if (!denialStated) return undefined;
  if (onlyHoh === true) return "na";
  if (onlyHoh !== false) return onlyHoh;
  if (form8862Attached === true) return "yes";
  if (form8862Attached === false) return "na";
  return form8862Attached;
}

/*
 * DECISION (2026-11-28, by the author): line 8's N/A. The face: "If the
 * taxpayer is reporting self-employment income, did you ask questions to
 * prepare a complete and correct Schedule C (Form 1040)?"
 * (irs-8867-face-2025::sec::face-part-i::b04). The instructions: "If a
 * taxpayer is not reporting self-employment income on Schedule C, check
 * 'N/A'" (irs-8867-inst-2025::sec::line-8::b01). They differ for a farmer
 * (Schedule F) or a partner (Schedule K-1 box 14) with no Schedule C. The
 * engine follows the instructions: N/A unless a Schedule C is on the return,
 * because the question asks about the Schedule C, and a form's own
 * instructions decide how it is filled. With a Schedule C, the preparer's
 * answer.
 */
export function scheduleCLine(scheduleC: boolean, answer: boolean | undefined): LineChoice {
  return scheduleC ? yesNo(answer) : "na";
}

/*
 * Lines 9b and 9c: "If the taxpayer is claiming the EIC and does not have a
 * qualifying child, skip questions 9b and 9c, and go to question 10"
 * (irs-8867-inst-2025::sec::line-9a::b01). `children` is undefined while a
 * child's test waits on an answer.
 */
export const asksEicChildQuestions = (children: number | undefined): boolean =>
  children !== undefined && children > 0;

export const eicChildLine = (children: number | undefined, answer: boolean | undefined) =>
  asksEicChildQuestions(children) ? yesNo(answer) : undefined;

/*
 * Line 9c's N/A: "If the taxpayer is not claiming the EIC for a child that
 * is the qualifying child of more than one person, check 'N/A'"
 * (irs-8867-inst-2025::sec::line-9c-tiebreaker-rules-these-rules-determine-if-a::b01).
 * Whether another person can claim the child is the preparer's answer.
 */
export const tiebreakerLine = (
  children: number | undefined,
  answer: boolean | typeof NOT_APPLICABLE | undefined,
): LineChoice => (asksEicChildQuestions(children) ? yesNoOrNotApplicable(answer) : undefined);

/*
 * Line 11 asks about the CTC/ACTC only ("may not claim the CTC/ACTC if the
 * child has not lived with the taxpayer", irs-8867-face-2025::sec::face-part-iii::b01).
 * A return that claims only the credit for other dependents checks N/A.
 * `ctcChildren` is Schedule 8812's line 4 count, undefined while a
 * dependent's answer is missing.
 */
export function ctcResidencyLine(
  ctcChildren: number | undefined,
  answer: boolean | undefined,
): LineChoice {
  if (ctcChildren === undefined) return undefined;
  return ctcChildren > 0 ? yesNo(answer) : "na";
}

/* What the return itself settles for the questions it asks. */
export interface ReturnContext {
  /* The EIC, the CTC/ACTC/ODC or the AOTC may be claimed (not head of household alone). */
  creditPossible: boolean;
  eicPossible: boolean;
  /* EIC qualifying children; undefined while a child's test waits on an answer. */
  eicChildren?: number;
  ctcPossible: boolean;
  /* Schedule 8812 line 4's children; undefined while a dependent's answer is missing. */
  ctcChildren?: number;
  aotcPossible: boolean;
  hoh: boolean;
  scheduleC: boolean;
}

type Field = keyof Answers;
const when = (asked: boolean, fields: Field[]): Field[] => (asked ? fields : []);

/* Each answer this return asks for (the fact's field names), in form order. */
export function answersAsked(answers: Answers, context: ReturnContext): Field[] {
  const ctcChildren = context.ctcChildren ?? 0;
  return [
    "usedTaxYearInformation",
    ...when(context.creditPossible, ["completedCreditWorksheets"]),
    "satisfiedKnowledge",
    "informationAppearedIncorrect",
    ...when(asksInquiries(answers), ["madeReasonableInquiries", "documentedInquiries"]),
    "satisfiedRecordRetention",
    "documentsReliedOn",
    "askedForSubstantiation",
    ...when(context.creditPossible, ["askedAboutEarlierDisallowance"]),
    ...when(context.scheduleC, ["askedScheduleCQuestions"]),
    ...when(context.eicPossible, ["eicEligibilityDetermined"]),
    ...when(context.eicPossible && asksEicChildQuestions(context.eicChildren), [
      "askedChildResidency",
      "explainedEicTiebreakerRules",
    ]),
    ...when(context.ctcPossible, ["qualifyingPersonsAreUsDependents"]),
    ...when(context.ctcPossible && ctcChildren > 0, ["explainedCtcResidencyRule"]),
    ...when(context.ctcPossible, ["explainedDivorcedParentsRules"]),
    ...when(context.aotcPossible, ["aotcSubstantiationProvided"]),
    ...when(context.hoh, ["hohEligibilityDetermined"]),
    "certifiesAnswers",
  ];
}

/* The answers this return asks for that are not stated yet. */
export const answersStillOpen = (answers: Answers, context: ReturnContext): Field[] =>
  answersAsked(answers, context).filter((field) => answers[field] === undefined);

/* The header's preparer parts that are not stated yet. */
export const preparerStillOpen = (preparer: Preparer | undefined): Array<keyof Preparer> =>
  (["name", "ptin"] as const).filter((field) => preparer?.[field] === undefined);
