/* FTB 3596 rules, written by hand from ca-3596-inst-2025 and ca-3596-face-2025 (no answer key: QUESTIONS.md). */

import { defineForm, type BindingFn } from "../../../defineForm.js";
import { namesOnCaliforniaReturn } from "../../../federal/returnNames.js";
import type { Form3596FilingInfo } from "./filingInfo.js";
import {
  childResidencyLine,
  documentLines,
  inquiryLine,
  licenseStateLine,
  licenseTypeOtherLine,
  selfEmploymentLine,
  tiebreakerLine,
  yesNo,
  type Answers,
  type Preparer,
} from "./lines.js";
import type { Form3596 } from "./types.js";

type Bindings = Partial<{ [K in keyof Form3596]: BindingFn<Form3596, Form3596FilingInfo, K> }>;
type Info = Form3596FilingInfo;

/* The EITC that puts the form on the return: FTB 3514 line 20 above 0. */
export const FTB_3514_EITC_LINE = "form-3514.1.line.20_ca_eitc";

const fromPreparer =
  (pick: (preparer: Preparer) => string | undefined) => (_: unknown, info: Info) =>
    info.caEitcPreparer === undefined ? undefined : pick(info.caEitcPreparer);

const fromAnswers =
  <V>(pick: (answers: Answers, info: Info) => V | undefined) =>
  (_: unknown, info: Info) =>
    info.caEitcDueDiligence === undefined ? undefined : pick(info.caEitcDueDiligence, info);

/* A Yes/No line that every return answers. */
const answered = (pick: (answers: Answers) => boolean | undefined) =>
  fromAnswers((answers) => yesNo(pick(answers)));

/* Line 6's list, line `index` (0 to 3); blank while the list is not stated. */
const documentLine = (index: number) =>
  fromAnswers((answers) =>
    answers.documentsReliedOn === undefined
      ? undefined
      : documentLines(answers.documentsReliedOn)[index],
  );

/* Header and Part I line 1: who the return is for and who determined the EITC. */
const headerAndLine1: Bindings = {
  // "Name(s) as shown on tax return": both spouses on a joint return.
  "0.header.taxpayer_name": (_, info) => namesOnCaliforniaReturn(info),
  // A nine-digit widget (maxLength 9): the SSN or ITIN as digits.
  "0.header.taxpayer_ssn": (_, info) => info.taxpayerSSN,
  // Lines 1a and 1b (ca-3596-inst-2025::sec::line-1a-and-line-1b::b01).
  "0.line.1a_preparer_name": fromPreparer((preparer) => preparer.name),
  "0.line.1b_preparer_ptin": fromPreparer((preparer) => preparer.ptin),
  // Lines 1c and 1d (ca-3596-inst-2025::sec::line-1c-and-line-1d::b01).
  "0.line.1c_preparer_license_type": fromPreparer((preparer) => preparer.licenseType),
  "0.line.1c_preparer_license_type_other": fromPreparer(licenseTypeOtherLine),
  "0.line.1c_preparer_license_state": fromPreparer(licenseStateLine),
  "0.line.1d_preparer_license_number": fromPreparer((preparer) => preparer.licenseNumber),
};

/* Part I lines 2 to 8 (ca-3596-face-2025::sec::face-part-i::b01 to b03). */
const partI: Bindings = {
  "0.line.2_completed_ftb_3514": answered((answers) => answers.completedForm3514),
  "0.line.3_completed_eitc_worksheet": answered((answers) => answers.completedWorksheet),
  "0.line.4_satisfied_knowledge_requirement": answered((answers) => answers.satisfiedKnowledge),
  "0.line.5_information_appeared_incorrect": answered(
    (answers) => answers.informationAppearedIncorrect,
  ),
  "0.line.5a_made_reasonable_inquiries": fromAnswers((answers) =>
    inquiryLine(answers, answers.madeReasonableInquiries),
  ),
  "0.line.5b_documented_inquiries": fromAnswers((answers) =>
    inquiryLine(answers, answers.documentedInquiries),
  ),
  "0.line.6_satisfied_record_retention": answered((answers) => answers.satisfiedRecordRetention),
  "0.line.6_documents_relied_on_1": documentLine(0),
  "0.line.6_documents_relied_on_2": documentLine(1),
  "0.line.6_documents_relied_on_3": documentLine(2),
  "0.line.6_documents_relied_on_4": documentLine(3),
  "0.line.7_asked_for_substantiation": answered((answers) => answers.askedForSubstantiation),
  "0.line.8_asked_self_employment_questions": fromAnswers((answers, info) =>
    selfEmploymentLine(info.caEitcSelfEmploymentReported, answers.askedSelfEmploymentQuestions),
  ),
};

/* Parts II and III, lines 9a to 10 (ca-3596-face-2025::sec::face-part-ii::b01, face-part-iii::b03). */
const partsIIAndIII: Bindings = {
  "1.line.9a_eligible_for_children_claimed": answered(
    (answers) => answers.eligibleForChildrenClaimed,
  ),
  "1.line.9b_asked_child_residency": fromAnswers((answers, info) =>
    childResidencyLine(info.caEitcQualifyingChildren, answers.askedChildResidency),
  ),
  "1.line.9c_explained_tiebreaker_rules": fromAnswers((answers, info) =>
    tiebreakerLine(info.caEitcQualifyingChildren, answers.explainedTiebreakerRules),
  ),
  "1.line.10_certify_answers_true": answered((answers) => answers.certifiesAnswers),
};

/* Every FTB 3596 binding; the unit tests evaluate them without the engine. */
export function form3596Bindings(): Bindings {
  return { ...headerAndLine1, ...partI, ...partsIIAndIII };
}

export function register(): void {
  defineForm<Form3596, Form3596FilingInfo>("form-3596", {
    bindings: form3596Bindings(),
    filesOnlyWithAmountOn: FTB_3514_EITC_LINE,
  });
}
