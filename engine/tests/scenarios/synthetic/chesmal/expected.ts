/*
 * chesmal — LOCKED expected values, drafted from the engine's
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
  "schedule-eic": {
    engineFields: {
      // Line 6 — Number of months child lived with you in the United States during 2025, Child 1
      "schedule-eic.0.line.6_months_lived_in_us_child_1": 12,
    },
  },
  "schedule-8812": {
    engineFields: {
      // Line 1 — Enter the amount from line 11a of your Form 1040, 1040-SR, or 1040-NR
      "schedule-8812.0.line.1_form_1040_line_11a": 21500,
      // Line 3 — Add lines 1 and 2d
      "schedule-8812.0.line.3_modified_agi": 21500,
      // Line 4 — Number of qualifying children under age 17 with the required social security numb
      "schedule-8812.0.line.4_qualifying_children_under_17": 1,
      // Line 5 — Multiply line 4 by $2,200
      "schedule-8812.0.line.5_qualifying_children_times_2200": 2200,
      // Line 8 — Add lines 5 and 7
      "schedule-8812.0.line.8_total_credit_before_limit": 2200,
      // Line 9 — Enter the amount shown below for your filing status. Married filing jointly—$400,
      "schedule-8812.0.line.9_filing_status_threshold": 400000,
      // Line 12 — Is the amount on line 8 more than the amount on line 11? Yes. Subtract line 11 f
      "schedule-8812.0.line.12_credit_after_phaseout": 2200,
      // Line 16a — Subtract line 14 from line 12. If zero, stop here; you cannot take the addition
      "schedule-8812.1.line.16a_line12_minus_line14": 2200,
      // Line 16b — Number of qualifying children under age 17 with the required social security nu
      "schedule-8812.1.line.16b_qualifying_children_count": 1,
      // Line 16b — Number of qualifying children under age 17 with the required social security nu
      "schedule-8812.1.line.16b_qualifying_children_times_1700": 1700,
      // Line 17 — Enter the smaller of line 16a or line 16b
      "schedule-8812.1.line.17_smaller_of_16a_16b": 1700,
      // Line 18a — Earned income (see instructions)
      "schedule-8812.1.line.18a_earned_income": 21500,
      // Line 19 — Is the amount on line 18a more than $2,500? Yes. Subtract $2,500 from the amount
      "schedule-8812.1.line.19_earned_income_over_2500": 19000,
      // Line 20 — Multiply the amount on line 19 by 15% (0.15) and enter the result
      "schedule-8812.1.line.20_line19_times_15_percent": 2850,
      // Line 27 — This is your additional child tax credit. Enter this amount on Form 1040, 1040-S
      "schedule-8812.1.line.27_additional_child_tax_credit": 1700,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 21500,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 21500,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 21500,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 21500,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 21500,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 31500,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 31500,
      // Line 27a — Earned income credit (EIC)
      "form-1040.line.27a": 4328,
      // Line 28 — Additional child tax credit (ACTC) from Schedule 8812
      "form-1040.line.28": 1700,
      // Line 32 — Add lines 27a, 28, 29, 30, and 31. Total other payments and refundable credits
      "form-1040.line.32": 6028,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 6028,
      // Line 34 — If line 33 is more than line 24, the amount you overpaid
      "form-1040.line.34": 6028,
      // Line 35a — Amount of line 34 you want refunded to you
      "form-1040.line.35a": 6028,
    },
  },
  "form-3514": {
    engineFields: {
      // Line 2 . Federal Adjusted Gross Income (A G I) (federal Form 1040 or 1040-SR, line 11b).
      "form-3514.0.line.2_federal_agi": 21500,
      // Line 3 . Federal Earned Income Credit (federal Form 1040 or 1040-SR, line 27a).
      "form-3514.0.line.3_federal_eic": 4328,
      // Line 11 . Child 1 . Number of days child lived with you in California during 2025 . Do not
      "form-3514.0.line.11_days_lived_in_ca_child_1": 365,
      // Part 4 . California Earned Income Line 13 . Wages, salaries, tips, and other employee comp
      "form-3514.1.line.13_ca_wages": 21500,
      // Line 16 . Subtract line 14 and line 15 from line 13 .
      "form-3514.1.line.16_wages_less_lines_14_15": 21500,
      // Line 19 . California earned income. Add line 16, line 17, and line 18 .
      "form-3514.1.line.19_ca_earned_income": 21500,
      // Part 5 . California Earned Income Tax Credit Line 20 . California Earned Income Tax Credit
      "form-3514.1.line.20_ca_eitc": 344,
      // Part 7 . Young Child Tax Credit Line 23 . California earned income. Enter the amount from
      "form-3514.2.line.23_ca_earned_income": 21500,
      // Line 28 . Young Child Tax Credit. This amount should also be entered on Form 540, line 76,
      "form-3514.2.line.28_yctc": 1189,
      // Line 34 . California earned income. Enter the amount from form FTB 3514, line 19 .
      "form-3514.3.line.34_ca_earned_income": 21500,
      // Line 35 . Available Foster Youth Tax Credit. Enter dollar amount.
      "form-3514.3.line.35_available_fytc": 1189,
      // Line 39 . Foster Youth Tax Credit. This amount should also be entered on Form 540, line 77
      "form-3514.3.line.39_fytc": 1189,
    },
  },
  "form-540-2ez": {
    engineFields: {
      // Line 8 . Dependents: (Do not include yourself or your spouse or Registered Domestic Partne
      "form-540-2ez.1.line.8_dependent_exemption_count": 1,
      // Taxable Income and Credits. Line 9 . Total wages (federal Form W-2, box 16) . See instruct
      "form-540-2ez.1.line.9_total_wages": 21500,
      // Line 16 . Add line 9, line 10, line 11, line 12, and line 13.
      "form-540-2ez.1.line.16_total_income": 21500,
      // Line 17 . The joint 2EZ Table, 0 to 37,862: 0 (verified zero, added by hand).
      "form-540-2ez.1.line.17_tax_from_2ez_table": 0,
      // Line 19 . Nonrefundable renter’s credit. See instructions.
      "form-540-2ez.1.line.19_renters_credit": 120,
      // Line 20 . Credits. Add line 18 and line 19.
      "form-540-2ez.1.line.20_total_credits": 120,
      // Line 21 . 0 less 120, "If zero or less, enter -0-" (verified zero, added by hand).
      "form-540-2ez.1.line.21_tax_after_credits": 0,
      // Line 22 . Total tax withheld (federal Form W-2, box 17 or federal Form 1099-R, box 14).
      "form-540-2ez.1.line.22_total_tax_withheld": 45,
      // Line 23 a. Earned Income Tax Credit (EITC). See instructions.
      "form-540-2ez.1.line.23a_eitc": 344,
      // Line 23 b. Young Child Tax Credit (YCTC). See instructions.
      "form-540-2ez.1.line.23b_young_child_tax_credit": 1189,
      // Line 23 c. Foster Youth Tax Credit (FYTC). See instructions.
      "form-540-2ez.1.line.23c_foster_youth_tax_credit": 1189,
      // Line 25 . Total payments. Add line 22, line 23a, line 23b, and line 23c.
      "form-540-2ez.1.line.25_total_payments": 2767,
      // Line 26 . Use tax: "Do not leave blank"; no use tax owed (verified zero, added by hand).
      "form-540-2ez.1.line.26_use_tax": 0,
      // Overpaid Tax or Tax Due. Line 28 . Payments balance. If line 25 is more than line 26, subt
      "form-540-2ez.2.line.28_payments_balance": 2767,
      // Line 30 . Payments after Individual Shared Responsibility Penalty. If line 28 is more than
      "form-540-2ez.2.line.30_payments_after_isr_penalty": 2767,
      // Line 32 . Overpaid tax. If line 30 is more than line 21, subtract line 21 from line 30.
      "form-540-2ez.2.line.32_overpaid_tax": 2767,
      // Direct Deposit (Refund Only). Line 36 . REFUND OR NO AMOUNT DUE. Subtract line 34 from lin
      "form-540-2ez.3.line.36_refund_or_no_amount_due": 2767,
    },
  },
};

export function chesmalExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
