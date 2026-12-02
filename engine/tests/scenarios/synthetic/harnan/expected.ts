/*
 * harnan — LOCKED expected values, drafted from the engine's
 * output on 2026-12-02 (scripts/draftExpected.ts).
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
  "schedule-8812": {
    engineFields: {
      // Line 1 — Enter the amount from line 11a of your Form 1040, 1040-SR, or 1040-NR
      "schedule-8812.0.line.1_form_1040_line_11a": 18000,
      // Line 2a — Enter income from Puerto Rico that you excluded
      "schedule-8812.0.line.2a_puerto_rico_income_excluded": 24600,
      // Line 2d — Add lines 2a through 2c
      "schedule-8812.0.line.2d_total_excluded_income": 24600,
      // Line 3 — Add lines 1 and 2d
      "schedule-8812.0.line.3_modified_agi": 42600,
      // Line 4 — Number of qualifying children under age 17 with the required social security numb
      "schedule-8812.0.line.4_qualifying_children_under_17": 2,
      // Line 5 — Multiply line 4 by $2,200
      "schedule-8812.0.line.5_qualifying_children_times_2200": 4400,
      // Line 6 — Number of other dependents, including any qualifying children who are not under a
      "schedule-8812.0.line.6_other_dependents": 1,
      // Line 7 — Multiply line 6 by $500
      "schedule-8812.0.line.7_other_dependents_times_500": 500,
      // Line 8 — Add lines 5 and 7
      "schedule-8812.0.line.8_total_credit_before_limit": 4900,
      // Line 9 — Enter the amount shown below for your filing status. Married filing jointly—$400,
      "schedule-8812.0.line.9_filing_status_threshold": 400000,
      // Line 12 — Is the amount on line 8 more than the amount on line 11? Yes. Subtract line 11 f
      "schedule-8812.0.line.12_credit_after_phaseout": 4900,
      // Line 13 — Enter the amount from Credit Limit Worksheet A
      "schedule-8812.0.line.13_credit_limit_worksheet_a": 468,
      // Line 14 — Enter the smaller of line 12 or line 13. This is your child tax credit and credi
      "schedule-8812.0.line.14_child_tax_credit_and_other_dependents": 468,
      // Line 16a — Subtract line 14 from line 12. If zero, stop here; you cannot take the addition
      "schedule-8812.1.line.16a_line12_minus_line14": 4432,
      // Line 16b — Number of qualifying children under age 17 with the required social security nu
      "schedule-8812.1.line.16b_qualifying_children_count": 2,
      // Line 16b — Number of qualifying children under age 17 with the required social security nu
      "schedule-8812.1.line.16b_qualifying_children_times_1700": 3400,
      // Line 17 — Enter the smaller of line 16a or line 16b
      "schedule-8812.1.line.17_smaller_of_16a_16b": 3400,
      // Line 18a — Earned income (see instructions)
      "schedule-8812.1.line.18a_earned_income": 18000,
      // Line 19 — Is the amount on line 18a more than $2,500? Yes. Subtract $2,500 from the amount
      "schedule-8812.1.line.19_earned_income_over_2500": 15500,
      // Line 20 — Multiply the amount on line 19 by 15% (0.15) and enter the result
      "schedule-8812.1.line.20_line19_times_15_percent": 2325,
      // Line 21 — Withheld social security, Medicare, and Additional Medicare taxes from Form(s) W
      "schedule-8812.1.line.21_withheld_ss_medicare_taxes": 3213,
      // Line 23 — Add lines 21 and 22
      "schedule-8812.1.line.23_total_lines_21_22": 3213,
      // Line 25 — Subtract line 24 from line 23. If zero or less, enter -0-
      "schedule-8812.1.line.25_line23_minus_line24": 3213,
      // Line 26 — Enter the larger of line 20 or line 25. Next, enter the smaller of line 17 or li
      "schedule-8812.1.line.26_larger_of_line20_line25": 3213,
      // Line 27 — This is your additional child tax credit. Enter this amount on Form 1040, 1040-S
      "schedule-8812.1.line.27_additional_child_tax_credit": 3213,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 18000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 18000,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 18000,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 18000,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 18000,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 13310,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 13310,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 4690,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 468,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 468,
      // Line 19 — Child tax credit or credit for other dependents from Schedule 8812
      "form-1040.line.19": 468,
      // Line 21 — Add lines 19 and 20
      "form-1040.line.21": 468,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 500,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 500,
      // Line 28 — Additional child tax credit (ACTC) from Schedule 8812
      "form-1040.line.28": 3213,
      // Line 32 — Add lines 27a, 28, 29, 30, and 31. Total other payments and refundable credits
      "form-1040.line.32": 3213,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 3713,
      // Line 34 — If line 33 is more than line 24, the amount you overpaid
      "form-1040.line.34": 3713,
      // Line 35a — Amount of line 34 you want refunded to you
      "form-1040.line.35a": 3713,
    },
  },
};

export function harnanExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
