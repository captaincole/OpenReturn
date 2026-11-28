/*
 * Form 8867 rules, written by hand from irs-8867-inst-2025 and
 * irs-8867-face-2025 (no answer key: QUESTIONS.md). Every field has a rule:
 * the header, Part I's benefit boxes (claims.ts) and each question's Yes, No
 * and N/A boxes. The form leaves the return when no benefit box ends up
 * checked.
 */

import { defineForm, type BindingFn, type FormAccessor } from "../../defineForm.js";
import { SSN } from "../../values.js";
import { namesOnReturn } from "../returnNames.js";
import { claimOf, claimsOf, form8862Attached, hohClaim } from "./claims.js";
import type { Form8867Figured, Form8867FilingInfo } from "./filingInfo.js";
import {
  TAX_YEAR_DIGITS,
  claimsOnlyHoh,
  creditQuestionLine,
  ctcResidencyLine,
  documentsLine,
  eicChildLine,
  inquiryLine,
  partLine,
  recertificationLine,
  scheduleCLine,
  tiebreakerLine,
  yesNo,
  yesNoOrNotApplicable,
  type Answers,
  type Claims,
  type LineChoice,
} from "./lines.js";
import type { Form8867 } from "./types.js";

type Info = Form8867FilingInfo;
type Form = FormAccessor<Form8867>;
type Binding = (form: Form, info: Info) => unknown;
type Bindings = Partial<{ [K in keyof Form8867]: BindingFn<Form8867, Info, K> }>;
type AnswerOf = (answers: Answers) => boolean | undefined;

/* What a question's rule reads: the return's lines, the resolver's settled facts and the answers. */
interface Question {
  form: Form;
  info: Info;
  figured: Form8867Figured;
  answers: Answers;
}
type Rule = (question: Question) => LineChoice;

const FORM_ID = "form-8867";

/* A question's choice, read only when the form files and the answers fact is stated. */
const fromAnswers =
  (rule: Rule) =>
  (form: Form, info: Info): LineChoice => {
    const figured = info.form8867;
    if (figured?.answers === undefined) return undefined;
    return rule({ form, info, figured, answers: figured.answers });
  };

/* The preparer's Yes or No. */
const preparerAnswer =
  (pick: AnswerOf): Rule =>
  ({ answers }) =>
    yesNo(pick(answers));

/* A question every return answers. */
const answered = (pick: AnswerOf) => fromAnswers(preparerAnswer(pick));

/* A question of Parts II to V: only when the return claims the part's benefit. */
const inPart = (claim: keyof Claims, rule: Rule) =>
  fromAnswers((question) =>
    partLine(claimOf(claim, question.form, question.info), () => rule(question)),
  );

/* Lines 2 and 7 (and 7a after a denial): N/A for a return that claims only head of household. */
const onlyHohOf = ({ form, info }: Question) => claimsOnlyHoh(claimsOf(form, info));

/*
 * One question's boxes: the box of the choice is checked and the others are
 * false; all blank while the question is skipped or waits; each the gap of
 * the line the choice waits on.
 */
function question(prefix: string, choice: Binding, withNa = false): Record<string, Binding> {
  const box = (value: "yes" | "no" | "na") => (form: Form, info: Info) => {
    const chosen = choice(form, info);
    if (chosen === undefined || typeof chosen === "object") return chosen;
    return chosen === value;
  };
  return {
    [`${prefix}_yes`]: box("yes"),
    [`${prefix}_no`]: box("no"),
    ...(withNa ? { [`${prefix}_na`]: box("na") } : {}),
  };
}

/* The header (irs-8867-inst-2025::sec::specific-instructions::b01). */
const header: Bindings = {
  "0.header.tax_year": (_, info) => (info.form8867 === undefined ? undefined : TAX_YEAR_DIGITS),
  // "Enter the taxpayer's name as it appears on the return".
  "0.header.taxpayer_name": (_, info) => namesOnReturn(info),
  // "the taxpayer identification number (TIN) for the taxpayer (primary TIN, if filing a joint return)".
  "0.header.taxpayer_tin": (_, info) => info.taxpayerSSN,
  "0.header.preparer_name": (_, info) => info.form8867?.preparer?.name,
  "0.header.preparer_tin": (_, info) => info.form8867?.preparer?.ptin,
};

/* Part I's boxes (irs-8867-face-2025::sec::face-part-i::b01; claims.ts). */
const benefitBoxes: Bindings = {
  "0.line.credit_claimed_eic": (form, info) => claimOf("eic", form, info),
  "0.line.credit_claimed_ctc_actc_odc": (form, info) => claimOf("ctc", form, info),
  "0.line.credit_claimed_aotc": (form, info) => claimOf("aotc", form, info),
  "0.line.credit_claimed_hoh": (_, info) => hohClaim(info),
};

/* Line 5's list; blank while the answers are not stated, a gap when it does not fit. */
function documentsRelied(_: Form, info: Info): ReturnType<typeof documentsLine> {
  const listed = info.form8867?.answers?.documentsReliedOn;
  return listed === undefined ? undefined : documentsLine(listed);
}

/* Part I, lines 1 to 8 (irs-8867-face-2025::sec::face-part-i::b01 to b04). */
const partI: Record<string, Binding> = {
  ...question(
    "0.line.1_info_from_taxpayer",
    answered((each) => each.usedTaxYearInformation),
  ),
  ...question(
    "0.line.2_completed_credit_worksheets",
    fromAnswers((asked) =>
      creditQuestionLine(onlyHohOf(asked), asked.answers.completedCreditWorksheets),
    ),
    true,
  ),
  ...question(
    "0.line.3_knowledge_requirement",
    answered((each) => each.satisfiedKnowledge),
  ),
  ...question(
    "0.line.4_info_appeared_incorrect",
    answered((each) => each.informationAppearedIncorrect),
  ),
  ...question(
    "0.line.4a_made_reasonable_inquiries",
    fromAnswers(({ answers }) => inquiryLine(answers, answers.madeReasonableInquiries)),
  ),
  ...question(
    "0.line.4b_documented_inquiries",
    fromAnswers(({ answers }) => inquiryLine(answers, answers.documentedInquiries)),
  ),
  ...question(
    "0.line.5_record_retention_requirement",
    answered((each) => each.satisfiedRecordRetention),
  ),
  "0.line.5_documents_relied_on": documentsRelied,
  ...question(
    "0.line.6_asked_for_substantiation",
    answered((each) => each.askedForSubstantiation),
  ),
  ...question(
    "0.line.7_credits_previously_disallowed",
    fromAnswers((asked) =>
      creditQuestionLine(onlyHohOf(asked), asked.answers.askedAboutEarlierDisallowance),
    ),
    true,
  ),
  ...question(
    "0.line.7a_completed_form_8862",
    fromAnswers((asked) =>
      recertificationLine(
        onlyHohOf(asked),
        asked.figured.denialStated,
        form8862Attached(asked.form, asked.info),
      ),
    ),
    true,
  ),
  ...question(
    "0.line.8_schedule_c_questions",
    fromAnswers(({ figured, answers }) =>
      scheduleCLine(figured.scheduleC, answers.askedScheduleCQuestions),
    ),
    true,
  ),
};

/* Part II, the EIC (irs-8867-face-2025::sec::face-part-ii::b01). */
const partII: Record<string, Binding> = {
  ...question(
    "1.line.9a_eic_eligibility_determined",
    inPart(
      "eic",
      preparerAnswer((each) => each.eicEligibilityDetermined),
    ),
  ),
  ...question(
    "1.line.9b_asked_child_residency",
    inPart("eic", ({ figured, answers }) =>
      eicChildLine(figured.eicChildren, answers.askedChildResidency),
    ),
  ),
  ...question(
    "1.line.9c_explained_eic_tiebreaker",
    inPart("eic", ({ figured, answers }) =>
      tiebreakerLine(figured.eicChildren, answers.explainedEicTiebreakerRules),
    ),
    true,
  ),
};

/* Parts III to VI (irs-8867-face-2025::sec::face-part-iii::b01 to face-part-vi). */
const laterParts: Record<string, Binding> = {
  ...question(
    "1.line.10_qualifying_person_dependent",
    inPart(
      "ctc",
      preparerAnswer((each) => each.qualifyingPersonsAreUsDependents),
    ),
  ),
  ...question(
    "1.line.11_explained_ctc_residency_rule",
    inPart("ctc", ({ figured, answers }) =>
      ctcResidencyLine(figured.ctcChildren, answers.explainedCtcResidencyRule),
    ),
    true,
  ),
  ...question(
    "1.line.12_explained_divorced_parents_rules",
    inPart("ctc", ({ answers }) => yesNoOrNotApplicable(answers.explainedDivorcedParentsRules)),
    true,
  ),
  ...question(
    "1.line.13_aotc_substantiation_provided",
    inPart(
      "aotc",
      preparerAnswer((each) => each.aotcSubstantiationProvided),
    ),
  ),
  ...question(
    "1.line.14_hoh_eligibility_determined",
    inPart(
      "hoh",
      preparerAnswer((each) => each.hohEligibilityDetermined),
    ),
  ),
  ...question(
    "1.line.15_certify_answers_true",
    answered((each) => each.certifiesAnswers),
  ),
};

/* Every Form 8867 binding; the unit tests evaluate them without the engine. */
export function form8867Bindings(): Bindings {
  return { ...header, ...benefitBoxes, ...partI, ...partII, ...laterParts } as Bindings;
}

export function register(): void {
  defineForm<Form8867, Form8867FilingInfo>(FORM_ID, {
    bindings: form8867Bindings(),
    // The TIN box holds 11 characters: the SSN with its dashes, as Form 8862 prints it.
    formatters: {
      "0.header.taxpayer_tin": (value) => SSN.format(value as Parameters<typeof SSN.format>[0]),
    },
    filesOnlyWithAmountOn: [
      `${FORM_ID}.0.line.credit_claimed_eic`,
      `${FORM_ID}.0.line.credit_claimed_ctc_actc_odc`,
      `${FORM_ID}.0.line.credit_claimed_aotc`,
      `${FORM_ID}.0.line.credit_claimed_hoh`,
    ],
  });
}
