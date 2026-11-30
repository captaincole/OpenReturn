/*
 * zaida — LOCKED expected values, drafted from the engine's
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
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 72000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 72000,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 72000,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 72000,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 72000,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 15750,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 56250,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 7295,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 7295,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 7295,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 7295,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 7800,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 7800,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 7800,
      // Line 34 — If line 33 is more than line 24, the amount you overpaid
      "form-1040.line.34": 505,
      // Line 35a — Amount of line 34 you want refunded to you
      "form-1040.line.35a": 505,
    },
  },
  "schedule-ca": {
    engineFields: {
      // Part One. Income Adjustment Schedule. Section A. Income from federal Form 1040 or 1040-SR.
      "schedule-ca.0.line.1a_federal": 72000,
      // Line 1z. Add line 1a through line 1i. Column A. Federal Amounts.
      "schedule-ca.0.line.1z_federal": 72000,
      // Line 10. Total. Add Section A, line 1z through line 7a, and Section B, line 1 through line
      "schedule-ca.2.line.b10_federal": 72000,
      // Line 27. Total. Subtract line 26 from line 10 in columns A, B, and C. See instructions. Co
      "schedule-ca.3.line.c27_federal": 72000,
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
      "form-540.line.12_state_wages": 72000,
      // Line 13. Enter federal adjusted gross income (A G I) from federal Form 1040 or 1040-SR, li
      "form-540.line.13_federal_agi": 72000,
      // Line 15. Subtract line 14 from line 13. If less than zero, enter the result in parentheses
      "form-540.line.15_ca_agi_before_additions": 72000,
      // Line 17. California adjusted gross income. Combine line 15 and line 16.
      "form-540.line.17_ca_agi": 72000,
      // Line 18. Enter the larger of your California itemized deductions from Schedule CA (540), P
      "form-540.line.18_deductions": 5706,
      // Line 19. Subtract line 18 from line 17. This is your taxable income. If less than zero, en
      "form-540.line.19_taxable_income": 66294,
      // Line 31. Tax amount.
      "form-540.line.31_tax_amount": 2688,
      // Line 32. Exemption credits. Enter the amount from line 11. If your federal adjusted gross
      "form-540.line.32_exemption_credits": 153,
      // Line 33. Subtract line 32 from line 31. If less than zero, enter 0.
      "form-540.line.33_tax_after_exemption_credits": 2535,
      // Line 35. Add line 33 and line 34.
      "form-540.line.35_total_tax_after_credits": 2535,
      // Line 48. Subtract line 47 from line 35. If less than zero, enter 0.
      "form-540.line.48_tax_after_credits": 2535,
      // Line 64. Add line 48, line 61, line 62, and line 63. This is your total tax.
      "form-540.line.64_total_tax": 2535,
      // Payments. Line 71. California income tax withheld. See instructions.
      "form-540.line.71_ca_income_tax_withheld": 3900,
      // Line 78. Add line 71 through line 77. These are your total payments. See instructions.
      "form-540.line.78_total_payments": 3900,
      // Overpaid Tax or Tax Due. Line 93 Payments balance. If line 78 is more than line 91, subtra
      "form-540.line.93_payments_balance": 3900,
      // Line 95. Payments after Individual Shared Responsibility penalty. If line 93 is more than
      "form-540.line.95_payments_after_isr_penalty": 3900,
      // Line 97. Overpaid tax. If line 95 is more than line 64, subtract line 64 from line 95.
      "form-540.line.97_overpaid_tax": 1365,
      // Line 99. Overpaid tax available this year. Subtract line 98 from line 97.
      "form-540.line.99_overpaid_tax_available": 1365,
      // Refund and Direct Deposit. Line 115. Refund or no amount due. Subtract the sum of line 110
      "form-540.line.115_refund_or_no_amount_due": 1365,
    },
  },
  "schedule-x": {
    engineFields: {
      // Line 2 . Overpaid tax, if any, as shown on original tax return or as previously adjusted b
      "schedule-x.0.part1.2_overpaid_tax_original_return": 625,
      // Line 3 . Add line 1 and line 2 .
      "schedule-x.0.part1.3_add_lines_1_and_2": 625,
      // Line 4 . Enter the refund, as shown on the amended tax return. See instructions.
      "schedule-x.0.part1.4_refund_amended_return": 1365,
      // Line 5 . Tax paid with original tax return plus additional tax paid after it was filed. Do
      "schedule-x.0.part1.5_tax_paid_original_return": 60,
      // Line 6 . Add line 4 and line 5 .
      "schedule-x.0.part1.6_add_lines_4_and_5": 1425,
      // Line 9 . Refund subtotal. If line 6 is more than line 3, subtract line 3 from line 6 .
      "schedule-x.0.part1.9_refund_subtotal": 800,
      // Line 10 . Amount of line 9 you want applied to your 2026 estimated tax. See instructions.
      "schedule-x.0.part1.10_applied_to_2026_estimated_tax": 200,
      // Line 11 . REFUND. See instructions.
      "schedule-x.0.part1.11_refund": 600,
    },
    renderedText: {
      "schedule-x.0.header.name": "Zaida Fenmarsh",
      "schedule-x.0.header.ssn_or_itin": "400-00-0581",
      "schedule-x.0.part2.2_explanation_of_changes":
        "Form 540 line 71, California income tax withheld: the original return entered $3,100. " +
        "The Form W-2 from Delta River Regional Library shows $3,900 in box 17. " +
        "Corrected line 71 to $3,900. A copy of the Form W-2 is attached.",
    },
    renderedBlank: [
      "schedule-x.0.part1.1_amount_owed_amended_return",
      "schedule-x.0.part1.7_amount_you_owe",
      "schedule-x.0.part1.8a_penalties",
      "schedule-x.0.part1.8b_interest",
      "schedule-x.0.part1.8c_total_penalties_interest",
    ],
    renderedChecked: ["schedule-x.0.part2.1g_error_on_original_return"],
  },
};

export function zaidaExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
