/*
 * maigan — LOCKED expected values, drafted from the engine's
 * output on 2026-11-28 (scripts/draftExpected.ts).
 *
 * UNVERIFIED: no CPA return or filed-return check stands behind these
 * values. They are engine output, checked by hand, so a failure means
 * "the engine changed", not "the engine is wrong".
 *
 * Edit by hand. Change a value only after you verify it against the form
 * instructions or a filed return (scripts/compareFiled).
 */

import type { ExpectedResults } from "../../../types.js";

const EXPECTED: Record<string, Partial<ExpectedResults>> = {
  /* Form 8867 holds no amounts: the text and the checked boxes, checked by hand (README.md). */
  "form-8867": {
    renderedText: {
      // "For tax year 20__": the last two digits.
      "form-8867.0.header.tax_year": "25",
      "form-8867.0.header.taxpayer_name": "Maigan Harrowmere",
      "form-8867.0.header.taxpayer_tin": "400-00-8867",
      "form-8867.0.header.preparer_name": "Joren Aldwick",
      "form-8867.0.header.preparer_tin": "P00088671",
      // Line 5's list, one document after another.
      "form-8867.0.line.5_documents_relied_on":
        "Form 1098-T for Rhea Harrowmere; School records for Tavi Harrowmere; Bookstore receipt for Rhea's course books",
    },
    renderedChecked: [
      // Part I: every benefit the return claims.
      "form-8867.0.line.credit_claimed_eic",
      "form-8867.0.line.credit_claimed_ctc_actc_odc",
      "form-8867.0.line.credit_claimed_aotc",
      "form-8867.0.line.credit_claimed_hoh",
      "form-8867.0.line.1_info_from_taxpayer_yes",
      "form-8867.0.line.2_completed_credit_worksheets_yes",
      "form-8867.0.line.3_knowledge_requirement_yes",
      "form-8867.0.line.4_info_appeared_incorrect_yes",
      "form-8867.0.line.4a_made_reasonable_inquiries_yes",
      "form-8867.0.line.4b_documented_inquiries_yes",
      "form-8867.0.line.5_record_retention_requirement_yes",
      "form-8867.0.line.6_asked_for_substantiation_yes",
      "form-8867.0.line.7_credits_previously_disallowed_yes",
      // Line 7a: Form 8862 is attached for the EIC.
      "form-8867.0.line.7a_completed_form_8862_yes",
      // Line 8: no Schedule C.
      "form-8867.0.line.8_schedule_c_questions_na",
      "form-8867.1.line.9a_eic_eligibility_determined_yes",
      "form-8867.1.line.9b_asked_child_residency_yes",
      "form-8867.1.line.9c_explained_eic_tiebreaker_yes",
      "form-8867.1.line.10_qualifying_person_dependent_yes",
      // Line 11: Tavi is a child for the child tax credit.
      "form-8867.1.line.11_explained_ctc_residency_rule_yes",
      // Line 12: no child of parents who live apart.
      "form-8867.1.line.12_explained_divorced_parents_rules_na",
      "form-8867.1.line.13_aotc_substantiation_provided_yes",
      "form-8867.1.line.14_hoh_eligibility_determined_yes",
      "form-8867.1.line.15_certify_answers_true_yes",
    ],
  },
  "form-8862": {
    engineFields: {
      // Line 7 — Enter the number of days each child lived with you in the United States during th
      "form-8862.0.line.7_days_lived_in_us_child_1": 365,
      // Line 7 — Enter the number of days each child lived with you in the United States during th
      "form-8862.0.line.7_days_lived_in_us_child_2": 365,
    },
  },
  "schedule-eic": {
    engineFields: {
      // Line 6 — Number of months child lived with you in the United States during 2025, Child 1
      "schedule-eic.0.line.6_months_lived_in_us_child_1": 12,
      // Line 6 — Number of months child lived with you in the United States during 2025, Child 2
      "schedule-eic.0.line.6_months_lived_in_us_child_2": 12,
    },
  },
  "schedule-8812": {
    engineFields: {
      // Line 1 — Enter the amount from line 11a of your Form 1040, 1040-SR, or 1040-NR
      "schedule-8812.0.line.1_form_1040_line_11a": 34000,
      // Line 3 — Add lines 1 and 2d
      "schedule-8812.0.line.3_modified_agi": 34000,
      // Line 4 — Number of qualifying children under age 17 with the required social security numb
      "schedule-8812.0.line.4_qualifying_children_under_17": 1,
      // Line 5 — Multiply line 4 by $2,200
      "schedule-8812.0.line.5_qualifying_children_times_2200": 2200,
      // Line 6 — Number of other dependents, including any qualifying children who are not under a
      "schedule-8812.0.line.6_other_dependents": 1,
      // Line 7 — Multiply line 6 by $500
      "schedule-8812.0.line.7_other_dependents_times_500": 500,
      // Line 8 — Add lines 5 and 7
      "schedule-8812.0.line.8_total_credit_before_limit": 2700,
      // Line 9 — Enter the amount shown below for your filing status. Married filing jointly—$400,
      "schedule-8812.0.line.9_filing_status_threshold": 200000,
      // Line 12 — Is the amount on line 8 more than the amount on line 11? Yes. Subtract line 11 f
      "schedule-8812.0.line.12_credit_after_phaseout": 2700,
      // Line 16a — Subtract line 14 from line 12. If zero, stop here; you cannot take the addition
      "schedule-8812.1.line.16a_line12_minus_line14": 2700,
      // Line 16b — Number of qualifying children under age 17 with the required social security nu
      "schedule-8812.1.line.16b_qualifying_children_count": 1,
      // Line 16b — Number of qualifying children under age 17 with the required social security nu
      "schedule-8812.1.line.16b_qualifying_children_times_1700": 1700,
      // Line 17 — Enter the smaller of line 16a or line 16b
      "schedule-8812.1.line.17_smaller_of_16a_16b": 1700,
      // Line 18a — Earned income (see instructions)
      "schedule-8812.1.line.18a_earned_income": 34000,
      // Line 19 — Is the amount on line 18a more than $2,500? Yes. Subtract $2,500 from the amount
      "schedule-8812.1.line.19_earned_income_over_2500": 31500,
      // Line 20 — Multiply the amount on line 19 by 15% (0.15) and enter the result
      "schedule-8812.1.line.20_line19_times_15_percent": 4725,
      // Line 27 — This is your additional child tax credit. Enter this amount on Form 1040, 1040-S
      "schedule-8812.1.line.27_additional_child_tax_credit": 1700,
    },
  },
  "form-8863": {
    engineFields: {
      // Line 1 — After completing Part III for each student, enter the total of all amounts from a
      "form-8863.0.line.1_total_part3_line_30": 2500,
      // Line 2 — Enter $180,000 if married filing jointly; or $90,000 if single, head of household
      "form-8863.0.line.2_filing_status_limit": 90000,
      // Line 3 — Enter the amount from Form 1040 or 1040-SR, line 11b
      "form-8863.0.line.3_modified_agi": 34000,
      // Line 4 — Subtract line 3 from line 2. If zero or less, stop; you can't take any education
      "form-8863.0.line.4_limit_minus_agi": 56000,
      // Line 5 — Enter $20,000 if married filing jointly; or $10,000 if single, head of household,
      "form-8863.0.line.5_phaseout_range": 10000,
      // Line 7 — Multiply line 1 by line 6
      "form-8863.0.line.7_tentative_american_opportunity_credit": 2500,
      // Line 8 — Refundable American opportunity credit. Multiply line 7 by 40% (0.40)
      "form-8863.0.line.8_refundable_american_opportunity_credit": 1000,
      // Line 9 — Subtract line 8 from line 7
      "form-8863.0.line.9_nonrefundable_american_opportunity_credit": 1500,
      // Line 19 — Nonrefundable education credits. Enter the amount from line 7 of the Credit Limi
      "form-8863.0.line.19_nonrefundable_education_credits": 1038,
      // Line 27 — American Opportunity Credit: Adjusted qualified education expenses. Don't enter
      "form-8863.1.line.27_aoc_adjusted_qualified_expenses": 4000,
      // Line 28 — Subtract $2,000 from line 27. If zero or less, enter -0-
      "form-8863.1.line.28_subtract_2000_from_line27": 2000,
      // Line 29 — Multiply line 28 by 25% (0.25)
      "form-8863.1.line.29_multiply_line28_by_25_percent": 500,
      // Line 30 — If line 28 is zero, enter the amount from line 27. Otherwise, add $2,000 to the
      "form-8863.1.line.30_aoc_tentative_credit_student": 2500,
    },
  },
  "schedule-3": {
    engineFields: {
      // Line 3 — Education credits from Form 8863, line 19
      "schedule-3.0.line.3": 1038,
      // Line 8 — Add lines 1 through 4, 5a, 5b, and 7. Enter here and on Form 1040, line 20
      "schedule-3.0.line.8": 1038,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 34000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 34000,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 34000,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 34000,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 34000,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 23625,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 23625,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 10375,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 1038,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 1038,
      // Line 20 — Amount from Schedule 3, line 8
      "form-1040.line.20": 1038,
      // Line 21 — Add lines 19 and 20
      "form-1040.line.21": 1038,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 900,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 900,
      // Line 27a — Earned income credit (EIC)
      "form-1040.line.27a": 4904,
      // Line 28 — Additional child tax credit (ACTC) from Schedule 8812
      "form-1040.line.28": 1700,
      // Line 29 — American opportunity credit from Form 8863, line 8
      "form-1040.line.29": 1000,
      // Line 32 — Add lines 27a, 28, 29, 30, and 31. Total other payments and refundable credits
      "form-1040.line.32": 7604,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 8504,
      // Line 34 — If line 33 is more than line 24, the amount you overpaid
      "form-1040.line.34": 8504,
      // Line 35a — Amount of line 34 you want refunded to you
      "form-1040.line.35a": 8504,
    },
  },
};

export function maiganExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
