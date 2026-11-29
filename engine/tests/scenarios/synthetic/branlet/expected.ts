/*
 * branlet — LOCKED expected values, drafted from the engine's
 * output on 2026-11-29 (scripts/draftExpected.ts).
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
  "form-8992-schedule-a": {
    engineFields: {
      // Row 1, column (c) — Tested Income
      "form-8992-schedule-a.0.line.row_1_col_c": 150000,
      // Row 1, column (e) — Pro Rata Share of Tested Income
      "form-8992-schedule-a.0.line.row_1_col_e": 150000,
      // Row 1, column (g) — Pro Rata Share of Qualified Business Asset Investment (QBAI)
      "form-8992-schedule-a.0.line.row_1_col_g": 400000,
      // Row 1, column (j) — Pro Rata Share of Tested Interest Expense
      "form-8992-schedule-a.0.line.row_1_col_j": 6000,
      // Row 1, column (l) — GILTI Allocated to Tested Income CFCs (Multiply Form 8992, Part II, Li
      "form-8992-schedule-a.0.line.row_1_col_l": 116000,
      // Line 1, column (c) — Totals: Tested Income
      "form-8992-schedule-a.0.line.total_col_c": 150000,
      // Line 1, column (e) — Totals: Pro Rata Share of Tested Income
      "form-8992-schedule-a.0.line.total_col_e": 150000,
      // Line 1, column (g) — Totals: Pro Rata Share of Qualified Business Asset Investment (QBAI)
      "form-8992-schedule-a.0.line.total_col_g": 400000,
      // Line 1, column (j) — Totals: Pro Rata Share of Tested Interest Expense
      "form-8992-schedule-a.0.line.total_col_j": 6000,
      // Line 1, column (l) — Totals: GILTI Allocated to Tested Income CFCs (Multiply Form 8992, Pa
      "form-8992-schedule-a.0.line.total_col_l": 116000,
    },
  },
  "form-8992": {
    engineFields: {
      // Part I, Line 1 — Sum of Pro Rata Share of Net Tested Income
      "form-8992.0.part1.1_sum_net_tested_income": 150000,
      // Part I, Line 3 — Net CFC Tested Income. Combine lines 1 and 2. If zero or less, stop here
      "form-8992.0.part1.3_net_cfc_tested_income": 150000,
      // Part II, Line 1 — Net CFC Tested Income. Enter amount from Part I, line 3
      "form-8992.0.part2.1_net_cfc_tested_income": 150000,
      // Part II, Line 2 — Deemed Tangible Income Return (DTIR)
      "form-8992.0.part2.2_deemed_tangible_income_return": 40000,
      // Part II, Line 3a — Sum of Pro Rata Share of Tested Interest Expense
      "form-8992.0.part2.3a_sum_tested_interest_expense": 6000,
      // Part II, Line 3c — Specified Interest Expense
      "form-8992.0.part2.3c_specified_interest_expense": 6000,
      // Part II, Line 4 — Net DTIR. Subtract line 3c from line 2. If zero or less, enter -0-
      "form-8992.0.part2.4_net_dtir": 34000,
      // Part II, Line 5 — GILTI. Subtract line 4 from line 1. If zero or less, enter -0-
      "form-8992.0.part2.5_gilti": 116000,
    },
  },
  "schedule-1": {
    engineFields: {
      // Line 8o — Section 951A(a) inclusion (see instructions)
      "schedule-1.0.line.8o": 116000,
      // Line 9 — Total other income. Add lines 8a through 8z
      "schedule-1.0.line.9": 116000,
      // Line 10 — Combine lines 1 through 7 and 9. This is your additional income
      "schedule-1.0.line.10": 116000,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 120000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 120000,
      // Line 8 — Additional income from Schedule 1, line 10
      "form-1040.line.8": 116000,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 236000,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 236000,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 236000,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 15750,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 220250,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 47543,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 47543,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 47543,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 47543,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 18000,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 18000,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 18000,
      // Line 37 — Amount you owe
      "form-1040.line.37": 29543,
    },
  },
  "schedule-ca": {
    engineFields: {
      // Part One. Income Adjustment Schedule. Section A. Income from federal Form 1040 or 1040-SR.
      "schedule-ca.0.line.1a_federal": 120000,
      // Line 1z. Add line 1a through line 1i. Column A. Federal Amounts.
      "schedule-ca.0.line.1z_federal": 120000,
      // Line 8o. IRC Section 951A(a) inclusion. Column A. Federal Amounts.
      "schedule-ca.1.line.b8o_federal": 116000,
      // Line 8o. Column B. Subtractions.
      "schedule-ca.1.line.b8o_subtractions": 116000,
      // Line 9 a. Total other income. Add line 8a through line 8z. Column A. Federal Amounts.
      "schedule-ca.2.line.b9a_federal": 116000,
      // Line 9 a. Column B. Subtractions.
      "schedule-ca.2.line.b9a_subtractions": 116000,
      // Line 10. Total. Add Section A, line 1z through line 7a, and Section B, line 1 through line
      "schedule-ca.2.line.b10_federal": 236000,
      // Line 10. Column B. Subtractions.
      "schedule-ca.2.line.b10_subtractions": 116000,
      // Line 27. Total. Subtract line 26 from line 10 in columns A, B, and C. See instructions. Co
      "schedule-ca.3.line.c27_federal": 236000,
      // Line 27. Column B. Subtractions.
      "schedule-ca.3.line.c27_subtractions": 116000,
      // Line 30. Enter the larger of the amount on line 29 or your standard deduction shown below:
      "schedule-ca.5.page2.total_itemized_30_standard_or_itemized": 5706,
    },
  },
  "form-540": {
    engineFields: {
      // Exemptions. For line 7, line 8, line 9, and line 10: Multiply the number you enter in the
      "form-540.line.7_personal_exemption_count": 1,
      // Multiply the number you put in the line 7 box by $153. Enter this number into this field.
      "form-540.line.7_personal_exemption_amount": 153,
      // Line 11. Exemption amount: Add line 7 through line 10. Transfer this amount to line 32. Wh
      "form-540.line.11_total_exemption_amount": 153,
      // Taxable Income. Line 12. State wages from your federal Form or Forms W-2, box 16 .
      "form-540.line.12_state_wages": 120000,
      // Line 13. Enter federal adjusted gross income (A G I) from federal Form 1040 or 1040-SR, li
      "form-540.line.13_federal_agi": 236000,
      // Line 14. California adjustments – subtractions. Enter the amount from Schedule CA (540), P
      "form-540.line.14_ca_adjustments_subtractions": 116000,
      // Line 15. Subtract line 14 from line 13. If less than zero, enter the result in parentheses
      "form-540.line.15_ca_agi_before_additions": 120000,
      // Line 17. California adjusted gross income. Combine line 15 and line 16.
      "form-540.line.17_ca_agi": 120000,
      // Line 18. Enter the larger of your California itemized deductions from Schedule CA (540), P
      "form-540.line.18_deductions": 5706,
      // Line 19. Subtract line 18 from line 17. This is your taxable income. If less than zero, en
      "form-540.line.19_taxable_income": 114294,
      // Line 31. Tax amount.
      "form-540.line.31_tax_amount": 7068,
      // Line 32. Exemption credits. Enter the amount from line 11. If your federal adjusted gross
      "form-540.line.32_exemption_credits": 153,
      // Line 33. Subtract line 32 from line 31. If less than zero, enter 0.
      "form-540.line.33_tax_after_exemption_credits": 6915,
      // Line 35. Add line 33 and line 34.
      "form-540.line.35_total_tax_after_credits": 6915,
      // Line 48. Subtract line 47 from line 35. If less than zero, enter 0.
      "form-540.line.48_tax_after_credits": 6915,
      // Line 64. Add line 48, line 61, line 62, and line 63. This is your total tax.
      "form-540.line.64_total_tax": 6915,
      // Payments. Line 71. California income tax withheld. See instructions.
      "form-540.line.71_ca_income_tax_withheld": 7200,
      // Line 78. Add line 71 through line 77. These are your total payments. See instructions.
      "form-540.line.78_total_payments": 7200,
      // Overpaid Tax or Tax Due. Line 93 Payments balance. If line 78 is more than line 91, subtra
      "form-540.line.93_payments_balance": 7200,
      // Line 95. Payments after Individual Shared Responsibility penalty. If line 93 is more than
      "form-540.line.95_payments_after_isr_penalty": 7200,
      // Line 97. Overpaid tax. If line 95 is more than line 64, subtract line 64 from line 95.
      "form-540.line.97_overpaid_tax": 285,
      // Line 99. Overpaid tax available this year. Subtract line 98 from line 97.
      "form-540.line.99_overpaid_tax_available": 285,
      // Refund and Direct Deposit. Line 115. Refund or no amount due. Subtract the sum of line 110
      "form-540.line.115_refund_or_no_amount_due": 285,
    },
  },
};

export function branletExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
