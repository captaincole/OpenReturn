/*
 * Schedule G, Other Information (irs-5471-inst-2025::sec::schedule-g::b01 and
 * the question sections after it). Each question prints its Yes or its No box
 * from the filer's answer; an amount prints only after a "Yes".
 */

import type { ForeignCorporationOtherInformation } from "../../facts/index.js";
import { amountAfterYes, completedCopy, noBox, yesBox, type Bindings, type Fn } from "./copy.js";

type Answers = ForeignCorporationOtherInformation;
type Question = keyof {
  [K in keyof Answers as Answers[K] extends boolean | undefined ? K : never]: true;
};

/* The answers, when the filer's categories complete Schedule G and they are stated. */
const answersOf = (info: Parameters<Fn>[1]) =>
  completedCopy(info, "scheduleG", ["schedule_g"])?.fact.otherInformation;

const fromAnswers =
  (pick: (answers: Answers) => unknown): Fn =>
  (_, info) => {
    const answers = answersOf(info);
    return answers === undefined ? undefined : (pick(answers) as never);
  };

/* The Yes and No boxes of each question, by field stem. */
const QUESTIONS: ReadonlyArray<[string, Question]> = [
  ["3.schedule_g.1_owned_foreign_partnership_interest", "ownsForeignPartnershipInterest"],
  ["3.schedule_g.2_owned_interest_in_trust", "ownsTrustInterest"],
  ["3.schedule_g.3a_owned_disregarded_entities_or_branches", "ownsDisregardedEntitiesOrBranches"],
  ["3.schedule_g.3b_qualified_business_units_different_currency", "hasQbuWithOtherCurrency"],
  ["3.schedule_g.4a_base_erosion_payment_or_benefit", "baseErosionPaymentOrBenefit"],
  ["4.schedule_g.5a_interest_royalty_267a", "section267ADisallowed"],
  ["4.schedule_g.7_cost_sharing_arrangement", "costSharingArrangement"],
  ["4.schedule_g.8_triangular_reorganization_stock", "triangularReorganizationStock"],
  ["4.schedule_g.9a_intangible_property_367d", "section367dIntangibles"],
  ["4.schedule_g.10_expatriated_foreign_subsidiary", "expatriatedForeignSubsidiary"],
  ["4.schedule_g.11_reportable_transaction", "reportableTransaction"],
  ["4.schedule_g.12_foreign_tax_disqualified_901m", "section901mDisqualifiedTax"],
  ["4.schedule_g.13_foreign_taxes_section_909", "section909Taxes"],
  ["4.schedule_g.14_instruction_questions", "line14Yes"],
  ["4.schedule_g.15_interest_expense_disallowed_163j", "section163jDisallowed"],
  ["4.schedule_g.16_interest_expense_carried_forward", "section163jCarryforward"],
  ["4.schedule_g.17a_extraordinary_reduction_245a", "extraordinaryReduction"],
  ["4.schedule_g.18a_loan_within_safe_haven", "safeHavenLoanWithinRange"],
  ["4.schedule_g.18b_loan_outside_safe_haven", "safeHavenLoanOutsideRange"],
  ["5.schedule_g.20a_top_up_tax_paid", "topUpTaxPaid"],
  ["5.schedule_g.21a_section_304_transaction", "section304Transaction"],
];

function questionBindings(): Bindings {
  const out: Record<string, Fn> = {};
  for (const [stem, question] of QUESTIONS) {
    out[`${stem}_yes`] = fromAnswers((answers) => yesBox(answers[question]));
    out[`${stem}_no`] = fromAnswers((answers) => noBox(answers[question]));
  }
  return out as Bindings;
}

/* Question 17b is asked only "If the answer to question 17a is 'Yes'" (::question-17a::b01). */
const closeTaxYear = (answers: Answers) =>
  answers.extraordinaryReduction === true ? answers.closeTaxYearElection : undefined;

export const otherInfoBindings: Bindings = {
  ...questionBindings(),
  // 3b: "If 'Yes,' ... enter the number of Forms 8964-TRA attached to Form 5471" (::question-3a::b02).
  "3.schedule_g.3b_number_forms_8964_tra_attached": fromAnswers((answers) =>
    amountAfterYes(answers.hasQbuWithOtherCurrency, answers.forms8964TraAttached),
  ),
  // 4b and 4c: completed after a "Yes" to 4a (::question-3a::b02).
  "3.schedule_g.4b_total_base_erosion_payments": fromAnswers((answers) =>
    amountAfterYes(answers.baseErosionPaymentOrBenefit, answers.baseErosionPayments),
  ),
  "3.schedule_g.4c_total_base_erosion_tax_benefits": fromAnswers((answers) =>
    amountAfterYes(answers.baseErosionPaymentOrBenefit, answers.baseErosionTaxBenefits),
  ),
  // 5b (::question-3a::b03).
  "4.schedule_g.5b_disallowed_deductions_267a": fromAnswers((answers) =>
    amountAfterYes(answers.section267ADisallowed, answers.section267ADisallowedAmount),
  ),
  /*
   * 6a: "If no deduction is being claimed, check the 'No' box on line 6a and go
   * to line 7" (::question-6::b02). The section 250 deduction for FDII is a
   * domestic corporation's, so an individual filer claims none; 6b to 6d stay blank.
   */
  "4.schedule_g.6a_fdii_deduction_claimed_yes": () => undefined,
  "4.schedule_g.6a_fdii_deduction_claimed_no": fromAnswers(() => true),
  "4.schedule_g.6b_fddei_general_property_receipts": () => undefined,
  "4.schedule_g.6c_fddei_intangible_property_receipts": () => undefined,
  "4.schedule_g.6d_fddei_services_receipts": () => undefined,
  // 9b, in functional currency (::question-9a::b01).
  "4.schedule_g.9b_earnings_profits_reduction_367d": fromAnswers((answers) =>
    amountAfterYes(answers.section367dIntangibles, answers.section367dEarningsReduction),
  ),
  // 14: the codes in capital letters, a space between each (::question-14::b01).
  "4.schedule_g.14_instruction_questions_codes": fromAnswers((answers) =>
    answers.line14Yes === true && (answers.line14Codes ?? []).length > 0
      ? (answers.line14Codes ?? []).map((code) => code.toUpperCase()).join(" ")
      : undefined,
  ),
  "4.schedule_g.15_interest_expense_disallowed_163j_amount": fromAnswers((answers) =>
    amountAfterYes(answers.section163jDisallowed, answers.section163jDisallowedAmount),
  ),
  // 16: "enter the amount from the prior-year Form 8990, line 31" (::question-16::b01).
  "4.schedule_g.16_interest_expense_carried_forward_amount": fromAnswers((answers) =>
    amountAfterYes(answers.section163jCarryforward, answers.section163jCarryforwardAmount),
  ),
  "4.schedule_g.17b_close_tax_year_election_yes": fromAnswers((answers) =>
    yesBox(closeTaxYear(answers)),
  ),
  "4.schedule_g.17b_close_tax_year_election_no": fromAnswers((answers) =>
    noBox(closeTaxYear(answers)),
  ),
  // 19a and 19b: "Complete lines 19a and 19b only if the filer is a domestic corporation" (::question-18a::b01).
  "4.schedule_g.19a_covered_debt_instrument_yes": () => undefined,
  "4.schedule_g.19a_covered_debt_instrument_no": () => undefined,
  "5.schedule_g.19b_1_transaction_amount": () => undefined,
  "5.schedule_g.19b_2_related_party_indebtedness": () => undefined,
  // 20b (::question-19a::b03, b04).
  "5.schedule_g.20b_1_income_inclusion_rule_tax": fromAnswers((answers) =>
    amountAfterYes(answers.topUpTaxPaid, answers.topUpTax?.incomeInclusionRule),
  ),
  "5.schedule_g.20b_2_qdmtt_tax": fromAnswers((answers) =>
    amountAfterYes(answers.topUpTaxPaid, answers.topUpTax?.qualifiedDomesticMinimum),
  ),
  "5.schedule_g.20b_3_utpr_tax": fromAnswers((answers) =>
    amountAfterYes(answers.topUpTaxPaid, answers.topUpTax?.undertaxedProfitsRule),
  ),
  // 21b, in functional currency, "an increase as a positive number and a decrease as a negative number" (::question-19a::b04).
  "5.schedule_g.21b_1_change_previously_taxed_ep": fromAnswers((answers) =>
    amountAfterYes(answers.section304Transaction, answers.section304PtepChange),
  ),
  "5.schedule_g.21b_2_change_other_ep": fromAnswers((answers) =>
    amountAfterYes(answers.section304Transaction, answers.section304OtherEarningsChange),
  ),
};
