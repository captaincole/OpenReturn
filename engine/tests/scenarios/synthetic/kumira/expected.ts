/*
 * kumira — LOCKED expected values, drafted from the engine's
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
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 150000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 150000,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 150000,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 150000,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 150000,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 15750,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 134250,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 25067,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 25067,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 25067,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 25067,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 24000,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 24000,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 24000,
      // Line 37 — Amount you owe
      "form-1040.line.37": 1067,
    },
  },
  "schedule-ca": {
    engineFields: {
      // Part One. Income Adjustment Schedule. Section A. Income from federal Form 1040 or 1040-SR.
      "schedule-ca.0.line.1a_federal": 150000,
      // Line 1z. Add line 1a through line 1i. Column A. Federal Amounts.
      "schedule-ca.0.line.1z_federal": 150000,
      // Line 10. Total. Add Section A, line 1z through line 7a, and Section B, line 1 through line
      "schedule-ca.2.line.b10_federal": 150000,
      // Line 27. Total. Subtract line 26 from line 10 in columns A, B, and C. See instructions. Co
      "schedule-ca.3.line.c27_federal": 150000,
      // Line 30. Enter the larger of the amount on line 29 or your standard deduction shown below:
      "schedule-ca.5.page2.total_itemized_30_standard_or_itemized": 5706,
    },
  },
  "form-3835": {
    engineFields: {
      // Part I, Line 1. Enter the tax credit amount allocated from the California Tax Credit Alloc
      "form-3835.0.line.1_ctcac_allocated_credit": 22000,
      // MANUAL EDIT: the lines of 0.
      "form-3835.0.line.3_credit_carryover_prior_year": 0,
      "form-3835.0.line.5b_total_credit_assigned": 0,
      "form-3835.0.line.5c_credit_elected_refundable": 0,
      // Line 4. Total available credit. Add lines 1 through line 3.
      "form-3835.0.line.4_total_available_credit": 22000,
      // Line 5a. Credit Claimed. Enter the amount of the credit claimed on the current year tax re
      "form-3835.0.line.5a_credit_claimed": 9705,
      // Line 6. Credit carryover available for future years. Add line 5a, 5b, and 5c subtract the
      "form-3835.0.line.6_credit_carryover_future_years": 12295,
    },
    // MANUAL EDIT: the header from the allocation.
    renderedText: {
      "form-3835.0.header.generating_taxpayer_name": "Kumira Halvorsen",
      "form-3835.0.header.allocation_confirmation_number": "SHRTC-25-0418",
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
      "form-540.line.12_state_wages": 150000,
      // Line 13. Enter federal adjusted gross income (A G I) from federal Form 1040 or 1040-SR, li
      "form-540.line.13_federal_agi": 150000,
      // Line 15. Subtract line 14 from line 13. If less than zero, enter the result in parentheses
      "form-540.line.15_ca_agi_before_additions": 150000,
      // Line 17. California adjusted gross income. Combine line 15 and line 16.
      "form-540.line.17_ca_agi": 150000,
      // Line 18. Enter the larger of your California itemized deductions from Schedule CA (540), P
      "form-540.line.18_deductions": 5706,
      // Line 19. Subtract line 18 from line 17. This is your taxable income. If less than zero, en
      "form-540.line.19_taxable_income": 144294,
      // Line 31. Tax amount.
      "form-540.line.31_tax_amount": 9858,
      // Line 32. Exemption credits. Enter the amount from line 11. If your federal adjusted gross
      "form-540.line.32_exemption_credits": 153,
      // Line 33. Subtract line 32 from line 31. If less than zero, enter 0.
      "form-540.line.33_tax_after_exemption_credits": 9705,
      // Line 35. Add line 33 and line 34.
      "form-540.line.35_total_tax_after_credits": 9705,
      // Line 43. Enter credit amount
      "form-540.line.43_credit_amount": 9705,
      // MANUAL EDIT: line 48, tax after credits.
      "form-540.line.48_tax_after_credits": 0,
      // Line 47. Add line 40 through line 46. These are your total credits.
      "form-540.line.47_total_credits": 9705,
      // Payments. Line 71. California income tax withheld. See instructions.
      "form-540.line.71_ca_income_tax_withheld": 9000,
      // Line 78. Add line 71 through line 77. These are your total payments. See instructions.
      "form-540.line.78_total_payments": 9000,
      // Overpaid Tax or Tax Due. Line 93 Payments balance. If line 78 is more than line 91, subtra
      "form-540.line.93_payments_balance": 9000,
      // Line 95. Payments after Individual Shared Responsibility penalty. If line 93 is more than
      "form-540.line.95_payments_after_isr_penalty": 9000,
      // Line 97. Overpaid tax. If line 95 is more than line 64, subtract line 64 from line 95.
      "form-540.line.97_overpaid_tax": 9000,
      // Line 99. Overpaid tax available this year. Subtract line 98 from line 97.
      "form-540.line.99_overpaid_tax_available": 9000,
      // Refund and Direct Deposit. Line 115. Refund or no amount due. Subtract the sum of line 110
      "form-540.line.115_refund_or_no_amount_due": 9000,
    },
    // MANUAL EDIT: line 43's credit name and code (FTB 3835, code 243).
    renderedText: {
      "form-540.line.43_credit_name": "State Historic Rehabilitation",
      "form-540.line.43_credit_code": "243",
    },
  },
};

export function kumiraExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
