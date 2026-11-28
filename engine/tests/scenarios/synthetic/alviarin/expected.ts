/*
 * alviarin — LOCKED expected values, drafted from the engine's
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
  "form-8959": {
    engineFields: {
      // Line 1 — Medicare wages and tips from Form W-2, box 5
      "form-8959.0.line.1_medicare_wages_tips": 410000,
      // Line 4 — Add lines 1 through 3
      "form-8959.0.line.4_total_medicare_wages": 410000,
      // Line 5 — Enter the following amount for your filing status
      "form-8959.0.line.5_filing_status_threshold_wages": 200000,
      // Line 6 — Subtract line 5 from line 4. If zero or less, enter -0-
      "form-8959.0.line.6_excess_medicare_wages": 210000,
      // Line 7 — Additional Medicare Tax on Medicare wages. Multiply line 6 by 0.9% (0.009)
      "form-8959.0.line.7_additional_medicare_tax_wages": 1890,
      // Line 18 — Total Additional Medicare Tax. Add lines 7, 13, and 17
      "form-8959.0.line.18_total_additional_medicare_tax": 1890,
      // Line 19 — Medicare tax withheld from Form W-2, box 6
      "form-8959.0.line.19_medicare_tax_withheld": 5945,
      // Line 20 — Enter the amount from line 1
      "form-8959.0.line.20_medicare_wages_from_line1": 410000,
      // Line 21 — Multiply line 20 by 1.45% (0.0145). Regular Medicare tax withholding on Medicare
      "form-8959.0.line.21_regular_medicare_tax_on_wages": 5945,
    },
  },
  "schedule-2": {
    engineFields: {
      // Line 11 — Additional Medicare Tax. Attach Form 8959
      "schedule-2.0.line.11_additional_medicare_tax": 1890,
      // Line 21 — Add lines 4, 7 through 16, 18, and 19. Total other taxes. Enter here and on Form
      "schedule-2.1.line.21_total_other_taxes": 1890,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 410000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 410000,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 410000,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 410000,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 410000,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 15750,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 394250,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 107535,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 107535,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 107535,
      // Line 23 — Other taxes, including self-employment tax, from Schedule 2, line 21
      "form-1040.line.23": 1890,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 109425,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 92000,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 92000,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 92000,
      // Line 37 — Amount you owe
      "form-1040.line.37": 17425,
    },
  },
  "schedule-ca": {
    engineFields: {
      // Part One. Income Adjustment Schedule. Section A. Income from federal Form 1040 or 1040-SR.
      "schedule-ca.0.line.1a_federal": 410000,
      // Line 1z. Add line 1a through line 1i. Column A. Federal Amounts.
      "schedule-ca.0.line.1z_federal": 410000,
      // Line 10. Total. Add Section A, line 1z through line 7a, and Section B, line 1 through line
      "schedule-ca.2.line.b10_federal": 410000,
      // Line 27. Total. Subtract line 26 from line 10 in columns A, B, and C. See instructions. Co
      "schedule-ca.3.line.c27_federal": 410000,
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
      "schedule-p.0.line.15_taxable_income": 404294,
      // Line 19 . Combine line 14 through line 18 .
      "schedule-p.1.line.19_combine_lines_14_through_18": 410000,
      // Line 21 . Alternative Minimum Taxable Income. Subtract line 20 from line 19 (if married/Re
      "schedule-p.1.line.21_alternative_minimum_taxable_income": 410000,
      // Part 2 . Line 22 . Exemption Amount. (If this schedule is for a certain child under age 24
      "schedule-p.1.line.22_exemption_amount": 77201,
      // Line 23 . Subtract line 22 from line 21 . If zero or less, enter 0 . See instructions.
      "schedule-p.1.line.23_amti_less_exemption": 332799,
      // Line 24 . Tentative Minimum Tax. Multiply line 23 by 7.0% (.07)
      "schedule-p.1.line.24_tentative_minimum_tax": 23296,
      // Line 25 . Regular tax before credits from Form 540, line 31 .
      "schedule-p.1.line.25_regular_tax_before_credits": 34366,
      // Part 3 . Line 1 . Enter the amount from Form 540, line 35 .
      "schedule-p.1.part3.1_tax_from_form_540_line_35": 34366,
      // Line 2 . Enter the tentative minimum tax from Part 2, line 24 .
      "schedule-p.1.part3.2_tentative_minimum_tax": 23296,
      // Section A. Line 3 . Subtract line 2 from line 1 . If zero or less enter 0 and see instruct
      "schedule-p.1.part3.3_excess_tax_offset_by_credits_col_c": 11070,
      // Line 6 . Column A. Credit amount.
      "schedule-p.2.part3.6_credit_amount_col_a": 3200,
      // Line 6 . Column B*. Credit used this year. *If the taxpayer is subject to the business cre
      "schedule-p.2.part3.6_credit_used_col_b": 3200,
      // Line 6 . Column C. Tax balance that may be offset by credits.
      "schedule-p.2.part3.6_tax_balance_col_c": 7870,
      // Line 7 . Column A. Credit amount.
      "schedule-p.2.part3.7_credit_amount_col_a": 4500,
      // Line 7 . Column B*. Credit used this year. *If the taxpayer is subject to the business cre
      "schedule-p.2.part3.7_credit_used_col_b": 4500,
      // Line 7 . Column C. Tax balance that may be offset by credits.
      "schedule-p.2.part3.7_tax_balance_col_c": 3370,
      // Line 8 . Column A. Credit amount.
      "schedule-p.2.part3.8_credit_amount_col_a": 6000,
      // Line 8 . Column B*. Credit used this year. *If the taxpayer is subject to the business cre
      "schedule-p.2.part3.8_credit_used_col_b": 3370,
      // Line 8 . Column D. Credit carryover.
      "schedule-p.2.part3.8_credit_carryover_col_d": 2630,
      // Section B. Line 11 . If Part 3, line 3 is zero, enter the amount from line 1 . If line 3 i
      "schedule-p.2.part3.11_tax_balance_col_c": 23296,
      // Line 16 . Column A. Credit amount.
      "schedule-p.3.part3.16_credit_amount_col_a": 15000,
      // Line 16 . Column B*. Credit used this year. *If the taxpayer is subject to the business cr
      "schedule-p.3.part3.16_credit_used_col_b": 15000,
      // Line 16 . Column C. Tax balance that may be offset by credits.
      "schedule-p.3.part3.16_tax_balance_col_c": 8296,
      // Line 17 . Column A. Credit amount.
      "schedule-p.3.part3.17_credit_amount_col_a": 12000,
      // Line 17 . Column B*. Credit used this year. *If the taxpayer is subject to the business cr
      "schedule-p.3.part3.17_credit_used_col_b": 8296,
      // Line 17 . Column D. Credit carryover.
      "schedule-p.3.part3.17_credit_carryover_col_d": 3704,
    },
  },
  "form-3540": {
    engineFields: {
      // Line 1a. (c) Credit carryover available from prior years.
      "form-3540.0.line.1a_carryover_from_prior_years_col_c": 3200,
      // Line 1b. (c) Credit carryover available from prior years.
      "form-3540.0.line.1b_carryover_from_prior_years_col_c": 4500,
      // Line 1c. (c) Credit carryover available from prior years.
      "form-3540.0.line.1c_carryover_from_prior_years_col_c": 6000,
      // Line 1d. (c) Credit carryover available from prior years.
      "form-3540.0.line.1d_carryover_from_prior_years_col_c": 15000,
      // Line 1e. (c) Credit carryover available from prior years.
      "form-3540.0.line.1e_carryover_from_prior_years_col_c": 12000,
      // Line 1a. (d) Credit carryover used this year.
      "form-3540.0.line.1a_carryover_used_this_year_col_d": 3200,
      // Line 1b. (d) Credit carryover used this year.
      "form-3540.0.line.1b_carryover_used_this_year_col_d": 4500,
      // Line 1c. (d) Credit carryover used this year.
      "form-3540.0.line.1c_carryover_used_this_year_col_d": 3370,
      // Line 1c. (g) Credit carryover to future years.
      "form-3540.0.line.1c_carryover_to_future_years_col_g": 2630,
      // Line 1d. (d) Credit carryover used this year.
      "form-3540.0.line.1d_carryover_used_this_year_col_d": 15000,
      // Line 1e. (d) Credit carryover used this year.
      "form-3540.0.line.1e_carryover_used_this_year_col_d": 8296,
      // Line 1e. (g) Credit carryover to future years.
      "form-3540.0.line.1e_carryover_to_future_years_col_g": 3704,
      // Part II, Line 2a. Code 207 Farmworker Housing Credit (F W H C), (a)Total credit claimed fo
      "form-3540.0.line.2a_fwhc_total_claimed_col_a": 45000,
      // Line 2a. Code 207 Farmworker Housing Credit (F W H C), (c) Credit recapture amount column
      "form-3540.0.line.2a_fwhc_recapture_amount_col_c": 13500,
      // Line 2b. Code 218 Environmental Tax Credit, (a) Total credit claimed for all years.
      "form-3540.0.line.2b_environmental_total_claimed_col_a": 20000,
      // Line 2b. Code 218 Environmental Tax Credit, (c) Credit recapture amount column (a) multipl
      "form-3540.0.line.2b_environmental_recapture_amount_col_c": 8000,
    },
    // Part I in the order of use (3540/repealedCredits.ts); Part II's four-place proration.
    renderedText: {
      "form-3540.0.line.1a_credit_code_col_a": "240",
      "form-3540.0.line.1b_credit_code_col_a": "203",
      "form-3540.0.line.1c_credit_code_col_a": "189",
      "form-3540.0.line.1d_credit_code_col_a": "196",
      "form-3540.0.line.1e_credit_code_col_a": "185",
      "form-3540.0.line.2a_fwhc_proration_percentage_col_b": "0.3000",
      "form-3540.0.line.2b_environmental_proration_percentage_col_b": "0.4000",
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
      "form-540.line.12_state_wages": 410000,
      // Line 13. Enter federal adjusted gross income (A G I) from federal Form 1040 or 1040-SR, li
      "form-540.line.13_federal_agi": 410000,
      // Line 15. Subtract line 14 from line 13. If less than zero, enter the result in parentheses
      "form-540.line.15_ca_agi_before_additions": 410000,
      // Line 17. California adjusted gross income. Combine line 15 and line 16.
      "form-540.line.17_ca_agi": 410000,
      // Line 18. Enter the larger of your California itemized deductions from Schedule CA (540), P
      "form-540.line.18_deductions": 5706,
      // Line 19. Subtract line 18 from line 17. This is your taxable income. If less than zero, en
      "form-540.line.19_taxable_income": 404294,
      // Line 31. Tax amount.
      "form-540.line.31_tax_amount": 34366,
      // Line 33. Subtract line 32 from line 31. If less than zero, enter 0.
      "form-540.line.33_tax_after_exemption_credits": 34366,
      // Line 35. Add line 33 and line 34.
      "form-540.line.35_total_tax_after_credits": 34366,
      // Line 45. To claim more than two credits, see instructions. Attach Schedule P (540).
      "form-540.line.45_schedule_p_credits": 34366,
      // Line 47. Add line 40 through line 46. These are your total credits.
      "form-540.line.47_total_credits": 34366,
      // Line 63. Other taxes and credit recapture. See instructions.
      "form-540.line.63_other_taxes_credit_recapture": 21500,
      // Line 64. Add line 48, line 61, line 62, and line 63. This is your total tax.
      "form-540.line.64_total_tax": 21500,
      // Payments. Line 71. California income tax withheld. See instructions.
      "form-540.line.71_ca_income_tax_withheld": 33000,
      // Line 78. Add line 71 through line 77. These are your total payments. See instructions.
      "form-540.line.78_total_payments": 33000,
      // Overpaid Tax or Tax Due. Line 93 Payments balance. If line 78 is more than line 91, subtra
      "form-540.line.93_payments_balance": 33000,
      // Line 95. Payments after Individual Shared Responsibility penalty. If line 93 is more than
      "form-540.line.95_payments_after_isr_penalty": 33000,
      // Line 97. Overpaid tax. If line 95 is more than line 64, subtract line 64 from line 95.
      "form-540.line.97_overpaid_tax": 11500,
      // Line 99. Overpaid tax available this year. Subtract line 98 from line 97.
      "form-540.line.99_overpaid_tax_available": 11500,
      // Refund and Direct Deposit. Line 115. Refund or no amount due. Subtract the sum of line 110
      "form-540.line.115_refund_or_no_amount_due": 11500,
    },
    // Five other credits: line 45 holds the total, so lines 43 and 44 stay blank.
    renderedBlank: ["form-540.line.43_credit_amount", "form-540.line.44_credit_amount"],
  },
};

export function alviarinExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
