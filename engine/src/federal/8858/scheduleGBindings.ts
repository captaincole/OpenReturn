/*
 * Schedule G (other information) on pages 2 and 3, and Schedule I
 * (transferred loss amount) on page 4. An individual completes no line of
 * Schedule G from line 10 to line 13 and no line of Schedule I.
 */

import type {
  BaseErosionAnswers,
  ForeignEntityOtherInformation,
  TopUpTaxAnswers,
} from "../../facts/index.js";
import { roundDollars } from "../../money.js";
import { electedThisYear } from "./answers.js";
import type { Form8858Copy } from "./copies.js";
import {
  neverForAnIndividual,
  noBox,
  onCopy,
  yesBox,
  type Bindings,
  type LineFn,
  type Value,
} from "./copyField.js";

/* A Schedule G line, printed only when the copy completes Schedule G (scope.ts) and its answers are in. */
const answer = (
  pick: (answers: ForeignEntityOtherInformation, copy: Form8858Copy) => Value,
): LineFn =>
  onCopy((copy) => {
    const answers = copy.entity.otherInformation;
    return copy.parts.scheduleG && answers !== undefined ? pick(answers, copy) : undefined;
  });

type YesNoQuestion = (
  answers: ForeignEntityOtherInformation,
  copy: Form8858Copy,
) => boolean | undefined;

/* The Yes and No boxes of one question. */
const question = (yesField: string, noField: string, pick: YesNoQuestion): Bindings =>
  ({
    [yesField]: answer((answers, copy) => yesBox(pick(answers, copy))),
    [noField]: answer((answers, copy) => noBox(pick(answers, copy))),
  }) as Bindings;

/* "Answer only if the FDE made its election to be treated as disregarded from its owner during the tax year" (irs-8858-face-2025::sec::face-page-2::b03). */
const line3: YesNoQuestion = (answers, copy) =>
  electedThisYear(copy.entity, copy.period) ? answers.lossClaimedOnElection : undefined;

/* Lines 7 and 8: only a filer through a CFC or a CFP (irs-8858-inst-2025::sec::lines-7-and-8::b01). */
const baseErosion =
  (pick: (answers: ForeignEntityOtherInformation) => BaseErosionAnswers | undefined) =>
  (answers: ForeignEntityOtherInformation, copy: Form8858Copy) =>
    copy.parts.baseErosion ? pick(answers) : undefined;

const received = baseErosion((answers) => answers.baseErosionReceived);
const paid = baseErosion((answers) => answers.baseErosionPaid);

/* Lines 7b, 7c, 8b, 8c: "If 'Yes,' complete lines 7b and 7c" (line-7a::b01, line-8a::b01). */
const onYes = (
  pick: (
    answers: ForeignEntityOtherInformation,
    copy: Form8858Copy,
  ) => BaseErosionAnswers | undefined,
  amount: (answers: BaseErosionAnswers) => number | undefined,
): LineFn =>
  answer((answers, copy) => {
    const lines = pick(answers, copy);
    return lines?.any === true ? roundDollars(amount(lines)) : undefined;
  });

/* Line 14b: "If the FDE or FB paid or accrued any QDMTT, IIR, and/or UTPR ... check 'Yes' and provide the amount of each type" (line-14a::b01). */
const topUp = (amount: (answers: TopUpTaxAnswers) => number | undefined): LineFn =>
  answer((answers) => (answers.topUpTax.paid ? roundDollars(amount(answers.topUpTax)) : undefined));

const firstPage: Bindings = {
  ...question("1.sched_g.1_yes", "1.sched_g.1_no", (answers) => answers.ownsTrustInterest),
  ...question(
    "1.sched_g.2_yes",
    "1.sched_g.2_no",
    (answers) => answers.ownsForeignPartnershipInterest,
  ),
  ...question("1.sched_g.3_yes", "1.sched_g.3_no", line3),
  ...question("1.sched_g.4_yes", "1.sched_g.4_no", (answers) => answers.section901mTax),
  ...question("1.sched_g.5_yes", "1.sched_g.5_no", (answers) => answers.section909Tax),
};

const baseErosionLines: Bindings = {
  ...question(
    "2.sched_g.7a_yes",
    "2.sched_g.7a_no",
    (answers, copy) => received(answers, copy)?.any,
  ),
  "2.sched_g.7b_base_erosion_payments": onYes(received, (lines) => lines.payments),
  "2.sched_g.7c_base_erosion_tax_benefit": onYes(received, (lines) => lines.taxBenefit),
  ...question("2.sched_g.8a_yes", "2.sched_g.8a_no", (answers, copy) => paid(answers, copy)?.any),
  "2.sched_g.8b_base_erosion_payments": onYes(paid, (lines) => lines.payments),
  "2.sched_g.8c_base_erosion_tax_benefit": onYes(paid, (lines) => lines.taxBenefit),
} as Bindings;

/*
 * Lines 10 to 13: "Complete lines 10 through 13 only if the tax owner of the
 * FB, or the tax owner of the interest in the FDE, is a U.S. corporation
 * (other than a RIC, a REIT, or an S corporation)" (lines-10-through-13::b01);
 * a category 4 individual "is not required to complete lines 10 through 13"
 * (who-must-file::b03). The filer is an individual, so they stay blank.
 */
const DUAL_CONSOLIDATED_LOSS_FIELDS = [
  "2.sched_g.10a_yes",
  "2.sched_g.10a_no",
  "2.sched_g.10b_dual_consolidated_loss",
  "2.sched_g.11a_yes",
  "2.sched_g.11a_no",
  "2.sched_g.11b_combined_unit_dcl",
  "2.sched_g.11c_net_income_loss_attributed",
  "2.sched_g.12a_yes",
  "2.sched_g.12a_no",
  "2.sched_g.12b_yes",
  "2.sched_g.12b_no",
  "2.sched_g.12c_yes",
  "2.sched_g.12c_no",
  "2.sched_g.12d_yes",
  "2.sched_g.12d_no",
  "2.sched_g.12e_cumulative_register",
  "2.sched_g.13a_yes",
  "2.sched_g.13a_no",
  "2.sched_g.13b_total_recapture",
];

/*
 * Schedule I: "Schedule I should be completed if the FB or FDE is owned:
 * Directly by a domestic corporation, or Indirectly by a domestic corporation
 * through a tiered structure of FDEs or FBs. Schedule I should not be
 * completed if the FB or FDE is owned by a CFC"
 * (schedule-i-transferred-loss-amount::b01). The filer is an individual.
 */
const SCHEDULE_I_FIELDS = [
  "3.sched_i.1_yes",
  "3.sched_i.1_no",
  "3.sched_i.2_yes",
  "3.sched_i.2_no",
  "3.sched_i.3_yes",
  "3.sched_i.3_no",
  "3.sched_i.4_transferred_loss_amount",
];

const blankFields = (fields: string[]): Bindings =>
  Object.fromEntries(fields.map((field) => [field, neverForAnIndividual])) as Bindings;

export const scheduleGBindings: Bindings = {
  ...firstPage,
  ...question("2.sched_g.6_yes", "2.sched_g.6_no", (answers) => answers.qualifiedBusinessUnit),
  ...baseErosionLines,
  // Line 9: "Answer line 9 only if the tax owner of the FB or FDE is a CFC" (line-9::b01).
  ...question("2.sched_g.9_yes", "2.sched_g.9_no", (answers, copy) =>
    copy.parts.intracompany ? answers.intracompanyTransactions : undefined,
  ),
  ...blankFields(DUAL_CONSOLIDATED_LOSS_FIELDS),
  /*
   * DECISION (2026-11-29, by the author, 8858-2): line 14, the Top-up Tax
   * question, is answered by every filer who completes Schedule G. Texts: the
   * form above line 10, "Answer the remaining questions in Schedule G only if
   * the tax owner of the FB or the interest in the FDE is a U.S. corporation"
   * (irs-8858-face-2025::sec::face-page-3::b02), and "Complete lines 10
   * through 13 only if ... Otherwise, continue to Schedule H"
   * (irs-8858-inst-2025::sec::lines-10-through-13::b01); against line 14a's
   * own instruction, "If the FDE or FB paid or accrued any QDMTT, IIR, and/or
   * UTPR (or similar tax) during the tax year check 'Yes'" (line-14a::b01),
   * which names no filer. The engine follows line 14a, because the
   * instructions limit lines 10 through 13 by number, and line 14 asks about
   * a tax the entity pays, not about a U.S. corporation's dual consolidated loss.
   */
  ...question("2.sched_g.14a_yes", "2.sched_g.14a_no", (answers) => answers.topUpTax.paid),
  "2.sched_g.14b1_iir_tax": topUp((tax) => tax.incomeInclusionRule),
  "2.sched_g.14b2_qdmtt_tax": topUp((tax) => tax.qualifiedDomesticMinimum),
  "2.sched_g.14b3_utpr_tax": topUp((tax) => tax.utpr),
  ...blankFields(SCHEDULE_I_FIELDS),
} as Bindings;
