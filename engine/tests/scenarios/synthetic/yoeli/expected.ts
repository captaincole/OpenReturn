/*
 * yoeli — LOCKED expected values, drafted from the engine's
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
  "form-8959": {
    engineFields: {
      // Line 1 — Medicare wages and tips from Form W-2, box 5
      "form-8959.0.line.1_medicare_wages_tips": 120000000,
      // Line 4 — Add lines 1 through 3
      "form-8959.0.line.4_total_medicare_wages": 120000000,
      // Line 5 — Enter the following amount for your filing status
      "form-8959.0.line.5_filing_status_threshold_wages": 200000,
      // Line 6 — Subtract line 5 from line 4. If zero or less, enter -0-
      "form-8959.0.line.6_excess_medicare_wages": 119800000,
      // Line 7 — Additional Medicare Tax on Medicare wages. Multiply line 6 by 0.9% (0.009)
      "form-8959.0.line.7_additional_medicare_tax_wages": 1078200,
      // Line 18 — Total Additional Medicare Tax. Add lines 7, 13, and 17
      "form-8959.0.line.18_total_additional_medicare_tax": 1078200,
      // Line 19 — Medicare tax withheld from Form W-2, box 6
      "form-8959.0.line.19_medicare_tax_withheld": 2818200,
      // Line 20 — Enter the amount from line 1
      "form-8959.0.line.20_medicare_wages_from_line1": 120000000,
      // Line 21 — Multiply line 20 by 1.45% (0.0145). Regular Medicare tax withholding on Medicare
      "form-8959.0.line.21_regular_medicare_tax_on_wages": 1740000,
      // Line 22 — Subtract line 21 from line 19. If zero or less, enter -0-. Additional Medicare T
      "form-8959.0.line.22_additional_medicare_tax_withholding_wages": 1078200,
      // Line 24 — Total Additional Medicare Tax withholding. Add lines 22 and 23
      "form-8959.0.line.24_total_additional_medicare_tax_withholding": 1078200,
    },
  },
  "schedule-2": {
    engineFields: {
      // Line 11 — Additional Medicare Tax. Attach Form 8959
      "schedule-2.0.line.11_additional_medicare_tax": 1078200,
      // Line 21 — Add lines 4, 7 through 16, 18, and 19. Total other taxes. Enter here and on Form
      "schedule-2.1.line.21_total_other_taxes": 1078200,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 120000000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 120000000,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 120000000,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 120000000,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 120000000,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 15750,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 119984250,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 44351193,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 44351193,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 44351193,
      // Line 23 — Other taxes, including self-employment tax, from Schedule 2, line 21
      "form-1040.line.23": 1078200,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 45429393,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 44500000,
      // Line 25c — Federal income tax withheld from other forms (see instructions)
      "form-1040.line.25c": 1078200,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 45578200,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 45578200,
      // Line 34 — If line 33 is more than line 24, the amount you overpaid
      "form-1040.line.34": 148807,
      // Line 35a — Amount of line 34 you want refunded to you
      "form-1040.line.35a": 148807,
    },
  },
  "schedule-ca": {
    engineFields: {
      // Part One. Income Adjustment Schedule. Section A. Income from federal Form 1040 or 1040-SR.
      "schedule-ca.0.line.1a_federal": 120000000,
      // Line 1z. Add line 1a through line 1i. Column A. Federal Amounts.
      "schedule-ca.0.line.1z_federal": 120000000,
      // Line 10. Total. Add Section A, line 1z through line 7a, and Section B, line 1 through line
      "schedule-ca.2.line.b10_federal": 120000000,
      // Line 27. Total. Subtract line 26 from line 10 in columns A, B, and C. See instructions. Co
      "schedule-ca.3.line.c27_federal": 120000000,
      // Line 30. Enter the larger of the amount on line 29 or your standard deduction shown below:
      "schedule-ca.5.page2.total_itemized_30_standard_or_itemized": 5706,
    },
  },
  "schedule-p": {
    engineFields: {
      // Part 1 . Line 1 . If you itemized deductions, go to line 2 . If you did not itemize deduct
      "schedule-p.0.line.1_standard_deduction": 5706,
      // Line 14 . Total Adjustments and Preferences. Combine line 1 through line 13 .
      "schedule-p.0.line.14_total_adjustments_preferences": 5706,
      // Line 15 . Enter taxable income from Form 540, line 19 . See instructions.
      "schedule-p.0.line.15_taxable_income": 119994294,
      // Line 19 . Combine line 14 through line 18 .
      "schedule-p.1.line.19_combine_lines_14_through_18": 120000000,
      // Line 21 . Alternative Minimum Taxable Income. Subtract line 20 from line 19 (if married/Re
      "schedule-p.1.line.21_alternative_minimum_taxable_income": 120000000,
      // Line 23 . Subtract line 22 from line 21 . If zero or less, enter 0 . See instructions.
      "schedule-p.1.line.23_amti_less_exemption": 120000000,
      // Line 24 . Tentative Minimum Tax. Multiply line 23 by 7.0% (.07)
      "schedule-p.1.line.24_tentative_minimum_tax": 8400000,
      // Line 25 . Regular tax before credits from Form 540, line 31 .
      "schedule-p.1.line.25_regular_tax_before_credits": 14740135,
      // Part 3 . Line 1 . Enter the amount from Form 540, line 35 .
      "schedule-p.1.part3.1_tax_from_form_540_line_35": 14740135,
      // Line 2 . Enter the tentative minimum tax from Part 2, line 24 .
      "schedule-p.1.part3.2_tentative_minimum_tax": 8400000,
      // Section A. Line 3 . Subtract line 2 from line 1 . If zero or less enter 0 and see instruct
      "schedule-p.1.part3.3_excess_tax_offset_by_credits_col_c": 6340135,
      // Section A1. Line 4 . Code: 162 . Prison inmate labor credit (FTB 3507). Column A. Credit a
      "schedule-p.1.part3.4_prison_inmate_labor_credit_col_a": 8000000,
      // Line 4 . Column B*. Credit used this year. *If the taxpayer is subject to the business cre
      "schedule-p.1.part3.4_prison_inmate_labor_credit_col_b": 5000000,
      // Line 4 . Column C. Tax balance that may be offset by credits.
      "schedule-p.1.part3.4_prison_inmate_labor_credit_col_c": 1340135,
      // Section B. Line 11 . If Part 3, line 3 is zero, enter the amount from line 1 . If line 3 i
      "schedule-p.2.part3.11_tax_balance_col_c": 9740135,
    },
  },
  "form-3507": {
    engineFields: {
      // Line 3. Pass-through Prison Inmate Labor Credit(s) from Schedule K-1 (100S, 541, 565, or 5
      "form-3507.0.line.3_pass_through_credit_k1": 7500000,
      // Line 4. Credit carryover from 2024. See instructions.
      "form-3507.0.line.4_credit_carryover_prior_year": 500000,
      // Line 5. Total available Prison Inmate Labor Credit. Add line 2, line 3, and line 4.
      "form-3507.0.line.5_total_available_credit": 8000000,
      // Line 6a. Credit claimed. Enter the amount of the credit claimed on the current year tax re
      "form-3507.0.line.6a_credit_claimed": 5000000,
      // Line 6c. Credit amount to be elected as refundable in future years. See instructions.
      "form-3507.0.line.6c_credit_elected_refundable": 1340135,
    },
  },
  "form-3870": {
    engineFields: {
      // Line 1a. (c) Credit amount to be elected as a refundable credit.
      "form-3870.0.line.1a_refundable_credit_amount_col_c": 1340135,
      // Line 2. Election for refundable credit amount. Enter the total of line 1, column (c) See i
      "form-3870.0.line.2_election_refundable_credit_amount": 1340135,
      // Line 3. Annual refundable credit amount. Multiply line 2 by 20% (.20) See instructions.
      "form-3870.0.line.3_annual_refundable_credit_amount": 268027,
    },
    renderedText: {
      "form-3870.0.header.name_on_return": "Yoeli Marrowdene",
      "form-3870.0.line.1a_credit_name_col_a": "Prison Inmate Labor",
      "form-3870.0.line.1a_credit_code_col_b": "162",
    },
    renderedChecked: ["form-3870.0.header.id_number_type"],
    renderedBlank: [
      "form-3870.0.header.sos_file_number",
      "form-3870.0.line.1b_credit_name_col_a",
      "form-3870.0.line.1b_refundable_credit_amount_col_c",
    ],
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
      "form-540.line.12_state_wages": 120000000,
      // Line 13. Enter federal adjusted gross income (A G I) from federal Form 1040 or 1040-SR, li
      "form-540.line.13_federal_agi": 120000000,
      // Line 15. Subtract line 14 from line 13. If less than zero, enter the result in parentheses
      "form-540.line.15_ca_agi_before_additions": 120000000,
      // Line 17. California adjusted gross income. Combine line 15 and line 16.
      "form-540.line.17_ca_agi": 120000000,
      // Line 18. Enter the larger of your California itemized deductions from Schedule CA (540), P
      "form-540.line.18_deductions": 5706,
      // Line 19. Subtract line 18 from line 17. This is your taxable income. If less than zero, en
      "form-540.line.19_taxable_income": 119994294,
      // Line 31. Tax amount.
      "form-540.line.31_tax_amount": 14740135,
      // Line 33. Subtract line 32 from line 31. If less than zero, enter 0.
      "form-540.line.33_tax_after_exemption_credits": 14740135,
      // Line 35. Add line 33 and line 34.
      "form-540.line.35_total_tax_after_credits": 14740135,
      // Line 43. Enter credit amount
      "form-540.line.43_credit_amount": 5000000,
      // Line 47. Add line 40 through line 46. These are your total credits.
      "form-540.line.47_total_credits": 5000000,
      // Line 48. Subtract line 47 from line 35. If less than zero, enter 0.
      "form-540.line.48_tax_after_credits": 9740135,
      // Line 62. Behavioral Health Services Tax. See instructions.
      "form-540.line.62_behavioral_health_services_tax": 1189943,
      // Line 64. Add line 48, line 61, line 62, and line 63. This is your total tax.
      "form-540.line.64_total_tax": 10930078,
      // Payments. Line 71. California income tax withheld. See instructions.
      "form-540.line.71_ca_income_tax_withheld": 14500000,
      // Line 78. Add line 71 through line 77. These are your total payments. See instructions.
      "form-540.line.78_total_payments": 14500000,
      // Overpaid Tax or Tax Due. Line 93 Payments balance. If line 78 is more than line 91, subtra
      "form-540.line.93_payments_balance": 14500000,
      // Line 95. Payments after Individual Shared Responsibility penalty. If line 93 is more than
      "form-540.line.95_payments_after_isr_penalty": 14500000,
      // Line 97. Overpaid tax. If line 95 is more than line 64, subtract line 64 from line 95.
      "form-540.line.97_overpaid_tax": 3569922,
      // Line 99. Overpaid tax available this year. Subtract line 98 from line 97.
      "form-540.line.99_overpaid_tax_available": 3569922,
      // Refund and Direct Deposit. Line 115. Refund or no amount due. Subtract the sum of line 110
      "form-540.line.115_refund_or_no_amount_due": 3569922,
    },
  },
};

export function yoeliExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
