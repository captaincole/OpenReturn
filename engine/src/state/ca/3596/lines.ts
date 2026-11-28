/*
 * FTB 3596 rules, from the form face (ca-3596-face-2025) and its instructions
 * (ca-3596-inst-2025). The form holds no amounts: each line is the paid
 * preparer's stated answer, or a skip that the return itself settles. Pure
 * functions; the bindings and the blind check call them.
 */

import type {
  CaEitcDueDiligenceFactValue,
  CaEitcPreparerFactValue,
  CaPreparerLicenseType,
} from "../../../facts/index.js";

export type YesNo = "yes" | "no";
export type YesNoOrNotApplicable = YesNo | typeof NOT_APPLICABLE;

/* The "N/A" box of lines 8 and 9c (the catalog's option value). */
export const NOT_APPLICABLE = "not_applicable";

/*
 * DECISION (2026-11-28, by the author): line 1c's state. The face: "If CPA,
 * Attorney, or Other, enter license, registration, or enrollment state"
 * (ca-3596-face-2025::sec::face-part-i::b01). The instructions: "Enter the
 * state where the tax preparer was licensed, registered, or enrolled"
 * (ca-3596-inst-2025::sec::line-1c-and-line-1d::b01), with no condition. The
 * engine follows the face, because the form's own box names the condition: an
 * EA and a CTEC registrant enter no state.
 */
export const LICENSE_TYPES_WITH_STATE: ReadonlySet<CaPreparerLicenseType> = new Set([
  "cpa",
  "attorney",
  "other",
]);

/* Line 6, "List those documents ... that you relied on": four lines on the form. */
export const DOCUMENT_LINES = 4;

/* Between two documents that share the last line of the list. */
const DOCUMENT_SEPARATOR = "; ";

export type Preparer = Partial<CaEitcPreparerFactValue>;
export type Answers = Partial<CaEitcDueDiligenceFactValue>;

export const yesNo = (answer: boolean | undefined): YesNo | undefined =>
  answer === undefined ? undefined : answer ? "yes" : "no";

/* Line 1c "Other (specify)": the text, only with the Other box. */
export const licenseTypeOtherLine = (preparer: Preparer): string | undefined =>
  preparer.licenseType === "other" ? preparer.licenseTypeOther : undefined;

/* Line 1c's state, only with the CPA, Attorney or Other box. */
export function licenseStateLine(preparer: Preparer): string | undefined {
  const type = preparer.licenseType;
  return type !== undefined && LICENSE_TYPES_WITH_STATE.has(type)
    ? preparer.licenseState
    : undefined;
}

/*
 * Lines 5a and 5b: "If 'Yes,' answer questions 5a and 5b. If 'No,' go to
 * question 6" (ca-3596-face-2025::sec::face-part-i::b02). Blank unless line 5
 * is Yes.
 */
export const asksInquiries = (answers: Answers): boolean =>
  answers.informationAppearedIncorrect === true;

export const inquiryLine = (answers: Answers, answer: boolean | undefined): YesNo | undefined =>
  asksInquiries(answers) ? yesNo(answer) : undefined;

/*
 * Line 6's list (ca-3596-inst-2025::sec::line-6::b01: "list the documents in
 * the space provided"): one document on each of the four lines. A fifth and
 * later document shares the fourth line, so none is left off. Blank lines
 * with no documents ("if any").
 */
export function documentLines(documents: readonly string[]): Array<string | undefined> {
  const listed = documents.map((each) => each.trim()).filter((each) => each !== "");
  const lines: Array<string | undefined> = listed.slice(0, DOCUMENT_LINES - 1);
  const rest = listed.slice(DOCUMENT_LINES - 1);
  lines.push(rest.length === 0 ? undefined : rest.join(DOCUMENT_SEPARATOR));
  while (lines.length < DOCUMENT_LINES) lines.push(undefined);
  return lines.slice(0, DOCUMENT_LINES);
}

/*
 * Line 8: "If the taxpayer is not reporting self employment income or net
 * farm profit (loss) on the above federal forms, check 'N/A'"
 * (ca-3596-inst-2025::sec::line-8::b01). With such income, the preparer's
 * answer.
 */
export function selfEmploymentLine(
  reported: boolean | undefined,
  answer: boolean | undefined,
): YesNoOrNotApplicable | undefined {
  if (reported === undefined) return undefined;
  return reported ? yesNo(answer) : NOT_APPLICABLE;
}

/*
 * Lines 9b and 9c are skipped with no qualifying child: "If your client is
 * eligible to claim the EITC without a qualifying child, skip line 9b and
 * line 9c" (ca-3596-inst-2025::sec::line-9a::b01).
 */
export const asksChildQuestions = (children: number | undefined): boolean =>
  children !== undefined && children > 0;

export const childResidencyLine = (
  children: number | undefined,
  answer: boolean | undefined,
): YesNo | undefined => (asksChildQuestions(children) ? yesNo(answer) : undefined);

/*
 * Line 9c: "If the taxpayer is not claiming the EITC for a child that is the
 * qualifying child of more than one person, check 'N/A'"
 * (ca-3596-inst-2025::sec::line-9c::b01). Whether a child is the qualifying
 * child of another person is the preparer's answer, not the return's.
 */
export function tiebreakerLine(
  children: number | undefined,
  answer: boolean | typeof NOT_APPLICABLE | undefined,
): YesNoOrNotApplicable | undefined {
  if (!asksChildQuestions(children)) return undefined;
  return answer === NOT_APPLICABLE ? NOT_APPLICABLE : yesNo(answer);
}

/* The return's settled skips: line 8's income and the children of lines 9b and 9c. */
export interface ReturnContext {
  selfEmploymentReported?: boolean;
  children?: number;
}

/* Each answer this return asks for (the fact's field names), in form order. */
export function answersAsked(answers: Answers, context: ReturnContext): Array<keyof Answers> {
  return [
    "completedForm3514",
    "completedWorksheet",
    "satisfiedKnowledge",
    "informationAppearedIncorrect",
    ...(asksInquiries(answers)
      ? (["madeReasonableInquiries", "documentedInquiries"] as const)
      : []),
    "satisfiedRecordRetention",
    "documentsReliedOn",
    "askedForSubstantiation",
    ...(context.selfEmploymentReported === true ? (["askedSelfEmploymentQuestions"] as const) : []),
    "eligibleForChildrenClaimed",
    ...(asksChildQuestions(context.children)
      ? (["askedChildResidency", "explainedTiebreakerRules"] as const)
      : []),
    "certifiesAnswers",
  ];
}

/* The answers this return asks for that are not stated yet. */
export const answersStillOpen = (answers: Answers, context: ReturnContext): Array<keyof Answers> =>
  answersAsked(answers, context).filter((field) => answers[field] === undefined);

/* Line 1's parts the preparer has not stated yet, by the box checked on line 1c. */
export function preparerStillOpen(preparer: Preparer): Array<keyof Preparer> {
  const asked: Array<keyof Preparer> = ["name", "ptin", "licenseType", "licenseNumber"];
  if (preparer.licenseType === "other") asked.push("licenseTypeOther");
  if (preparer.licenseType !== undefined && LICENSE_TYPES_WITH_STATE.has(preparer.licenseType)) {
    asked.push("licenseState");
  }
  return asked.filter((field) => preparer[field] === undefined);
}
