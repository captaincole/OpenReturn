/*
 * zarine — LOCKED expected values, drafted from the engine's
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
  "schedule-1": {
    engineFields: {
      // Line 8z — Other income amount
      "schedule-1.0.line.8z": 16000,
      // Line 9 — Total other income. Add lines 8a through 8z
      "schedule-1.0.line.9": 16000,
      // Line 10 — Combine lines 1 through 7 and 9. This is your additional income
      "schedule-1.0.line.10": 16000,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 55750,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 55750,
      // Line 8 — Additional income from Schedule 1, line 10
      "form-1040.line.8": 16000,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 71750,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 71750,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 71750,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 15750,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 56000,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 7240,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 7240,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 7240,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 7240,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 4820,
      // Line 25b — Federal income tax withheld from Form(s) 1099
      "form-1040.line.25b": 1600,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 6420,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 6420,
      // Line 37 — Amount you owe
      "form-1040.line.37": 820,
    },
  },
  "schedule-ca": {
    engineFields: {
      // Part One. Income Adjustment Schedule. Section A. Income from federal Form 1040 or 1040-SR.
      "schedule-ca.0.line.1a_federal": 55750,
      // Line 1a. Column B. Subtractions. See instructions.
      "schedule-ca.0.line.1a_subtractions": 51400,
      // Line 1z. Add line 1a through line 1i. Column A. Federal Amounts.
      "schedule-ca.0.line.1z_federal": 55750,
      // Line 1z. Column B. Subtractions.
      "schedule-ca.0.line.1z_subtractions": 51400,
      // Line 8 z. Other income. Enter amount. Column A. Federal Amounts.
      "schedule-ca.1.line.b8z_federal": 16000,
      // Line 8z. Column B. Subtractions.
      "schedule-ca.1.line.b8z_subtractions": 16000,
      // Line 9 a. Total other income. Add line 8a through line 8z. Column A. Federal Amounts.
      "schedule-ca.2.line.b9a_federal": 16000,
      // Line 9 a. Column B. Subtractions.
      "schedule-ca.2.line.b9a_subtractions": 16000,
      // Line 10. Total. Add Section A, line 1z through line 7a, and Section B, line 1 through line
      "schedule-ca.2.line.b10_federal": 71750,
      // Line 10. Column B. Subtractions.
      "schedule-ca.2.line.b10_subtractions": 67400,
      // Line 27. Total. Subtract line 26 from line 10 in columns A, B, and C. See instructions. Co
      "schedule-ca.3.line.c27_federal": 71750,
      // Line 27. Column B. Subtractions.
      "schedule-ca.3.line.c27_subtractions": 67400,
      // Line 30. Enter the larger of the amount on line 29 or your standard deduction shown below:
      "schedule-ca.5.page2.total_itemized_30_standard_or_itemized": 5706,
    },
  },
  "form-3504": {
    engineFields: {
      // Line 4. (d) Amount qualifying as exempt income (1).
      "form-3504.0.line.4_row1_exempt_amount_col_d": 41800,
      // Line 4. (d) Amount qualifying as exempt income (2).
      "form-3504.0.line.4_row2_exempt_amount_col_d": 9600,
      // Line 4. (d) Amount qualifying as exempt income (3).
      "form-3504.0.line.4_row3_exempt_amount_col_d": 16000,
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
      "form-540.line.12_state_wages": 4350,
      // Line 13. Enter federal adjusted gross income (A G I) from federal Form 1040 or 1040-SR, li
      "form-540.line.13_federal_agi": 71750,
      // Line 14. California adjustments – subtractions. Enter the amount from Schedule CA (540), P
      "form-540.line.14_ca_adjustments_subtractions": 67400,
      // Line 15. Subtract line 14 from line 13. If less than zero, enter the result in parentheses
      "form-540.line.15_ca_agi_before_additions": 4350,
      // Line 17. California adjusted gross income. Combine line 15 and line 16.
      "form-540.line.17_ca_agi": 4350,
      // Line 18. Enter the larger of your California itemized deductions from Schedule CA (540), P
      "form-540.line.18_deductions": 5706,
      // Line 32. Exemption credits. Enter the amount from line 11. If your federal adjusted gross
      "form-540.line.32_exemption_credits": 153,
      // Payments. Line 71. California income tax withheld. See instructions.
      "form-540.line.71_ca_income_tax_withheld": 48,
      // Line 78. Add line 71 through line 77. These are your total payments. See instructions.
      "form-540.line.78_total_payments": 48,
      // Overpaid Tax or Tax Due. Line 93 Payments balance. If line 78 is more than line 91, subtra
      "form-540.line.93_payments_balance": 48,
      // Line 95. Payments after Individual Shared Responsibility penalty. If line 93 is more than
      "form-540.line.95_payments_after_isr_penalty": 48,
      // Line 97. Overpaid tax. If line 95 is more than line 64, subtract line 64 from line 95.
      "form-540.line.97_overpaid_tax": 48,
      // Line 99. Overpaid tax available this year. Subtract line 98 from line 97.
      "form-540.line.99_overpaid_tax_available": 48,
      // Refund and Direct Deposit. Line 115. Refund or no amount due. Subtract the sum of line 110
      "form-540.line.115_refund_or_no_amount_due": 48,
    },
  },
};

export function zarineExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
