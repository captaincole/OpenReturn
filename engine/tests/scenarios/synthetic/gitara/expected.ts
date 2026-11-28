/*
 * gitara — LOCKED expected values, drafted from the engine's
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
      "form-8959.0.line.1_medicare_wages_tips": 420000,
      // Line 4 — Add lines 1 through 3
      "form-8959.0.line.4_total_medicare_wages": 420000,
      // Line 5 — Enter the following amount for your filing status
      "form-8959.0.line.5_filing_status_threshold_wages": 200000,
      // Line 6 — Subtract line 5 from line 4. If zero or less, enter -0-
      "form-8959.0.line.6_excess_medicare_wages": 220000,
      // Line 7 — Additional Medicare Tax on Medicare wages. Multiply line 6 by 0.9% (0.009)
      "form-8959.0.line.7_additional_medicare_tax_wages": 1980,
      // Line 18 — Total Additional Medicare Tax. Add lines 7, 13, and 17
      "form-8959.0.line.18_total_additional_medicare_tax": 1980,
      // Line 19 — Medicare tax withheld from Form W-2, box 6
      "form-8959.0.line.19_medicare_tax_withheld": 6090,
      // Line 20 — Enter the amount from line 1
      "form-8959.0.line.20_medicare_wages_from_line1": 420000,
      // Line 21 — Multiply line 20 by 1.45% (0.0145). Regular Medicare tax withholding on Medicare
      "form-8959.0.line.21_regular_medicare_tax_on_wages": 6090,
    },
  },
  "schedule-2": {
    engineFields: {
      // Line 11 — Additional Medicare Tax. Attach Form 8959
      "schedule-2.0.line.11_additional_medicare_tax": 1980,
      // Line 21 — Add lines 4, 7 through 16, 18, and 19. Total other taxes. Enter here and on Form
      "schedule-2.1.line.21_total_other_taxes": 1980,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 420000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 420000,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 420000,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 420000,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 420000,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 15750,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 404250,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 111035,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 111035,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 111035,
      // Line 23 — Other taxes, including self-employment tax, from Schedule 2, line 21
      "form-1040.line.23": 1980,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 113015,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 92000,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 92000,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 92000,
      // Line 37 — Amount you owe
      "form-1040.line.37": 21015,
    },
  },
  "schedule-ca": {
    engineFields: {
      // Part One. Income Adjustment Schedule. Section A. Income from federal Form 1040 or 1040-SR.
      "schedule-ca.0.line.1a_federal": 420000,
      // Line 1z. Add line 1a through line 1i. Column A. Federal Amounts.
      "schedule-ca.0.line.1z_federal": 420000,
      // Line 10. Total. Add Section A, line 1z through line 7a, and Section B, line 1 through line
      "schedule-ca.2.line.b10_federal": 420000,
      // Line 27. Total. Subtract line 26 from line 10 in columns A, B, and C. See instructions. Co
      "schedule-ca.3.line.c27_federal": 420000,
      // Line 30. Enter the larger of the amount on line 29 or your standard deduction shown below:
      "schedule-ca.5.page2.total_itemized_30_standard_or_itemized": 5706,
    },
  },
  "form-3521": {
    engineFields: {
      // Line 2. Current year credit. See instructions.
      "form-3521.0.line.2_current_year_credit": 48749,
      // Line 3. S corporation shareholder, (d) Total amount of affiliated corporation or pass-thro
      "form-3521.0.line.3_s_corporation_credit_amount_col_d": 2400,
      // Line 3. Beneficiary, (d) Total amount of affiliated corporation or pass-through credit(s).
      "form-3521.0.line.3_beneficiary_credit_amount_col_d": 1151,
      // Line 3. Partner or L L C member, (d) Total amount of affiliated corporation or pass-throug
      "form-3521.0.line.3_partner_credit_amount_col_d": 5300,
      // Line 3. Total pass-through low-income housing credit. Add the amounts in column (d).
      "form-3521.0.line.3_total_pass_through_credit": 8851,
      // Line 4. Current year low-income housing credit. Add line 2 and line 3.
      "form-3521.0.line.4_current_year_housing_credit": 57600,
      // Line 5. Enter the amount of low-income housing credit on line 4 that is from passive activ
      "form-3521.0.line.5_credit_from_passive_activities": 56449,
      // Line 6. Subtract line 5 from line 4.
      "form-3521.0.line.6_line_4_minus_line_5": 1151,
      // Line 7. Enter the allowable low-income housing credit from passive activities. See instruc
      "form-3521.0.line.7_allowable_passive_credit": 56449,
      // Line 8. Low-income housing credit carryover from prior year.
      "form-3521.0.line.8_credit_carryover_prior_year": 4000,
      // Line 9. Add line 6 through line 8.
      "form-3521.0.line.9_add_lines_6_through_8": 61600,
      // Line 11. Total available low-income housing credit. Subtract line 10 from line 9.
      "form-3521.0.line.11_total_available_credit": 61600,
      // Part II, Line 12a. Credit claimed. Enter the amount of the credit claimed on the current y
      "form-3521.1.line.12a_credit_claimed": 33596,
      // Line 13. Credit carryover available for future years. Add line 12a and line 12b, subtract
      "form-3521.1.line.13_credit_carryover_future_years": 28004,
      // Line 16. Eligible basis of building. See General Information C, (a) Building 1.
      "form-3521.1.line.16_eligible_basis_col_a": 450000,
      // Line 16. Eligible basis of building. See General Information C, (b) Building 2.
      "form-3521.1.line.16_eligible_basis_col_b": 600000,
      // Line 16. Eligible basis of building. See General Information C, (c) Total.
      "form-3521.1.line.16_eligible_basis_col_c": 1050000,
      // Line 18. Qualified basis of low-income building. Multiply line 16 by line 17, (a) Building
      "form-3521.1.line.18_qualified_basis_col_a": 374985,
      // Line 18. Qualified basis of low-income building. Multiply line 16 by line 17, (b) Building
      "form-3521.1.line.18_qualified_basis_col_b": 540000,
      // Line 20. Multiply line 18 by line 19. See Specific Line Instructions for Part I, line 2, (
      "form-3521.1.line.20_qualified_basis_times_percentage_col_a": 33749,
      // Line 20. Multiply line 18 by line 19. See Specific Line Instructions for Part I, line 2, (
      "form-3521.1.line.20_qualified_basis_times_percentage_col_b": 16200,
      // Line 20. Multiply line 18 by line 19. See Specific Line Instructions for Part I, line 2, (
      "form-3521.1.line.20_qualified_basis_times_percentage_col_c": 49949,
      // Zeros checked by hand: an individual allocates and assigns nothing (lines 10 and 12b).
      "form-3521.0.line.10_total_credit_allocated": 0,
      "form-3521.1.line.12b_total_credit_assigned": 0,
    },
  },
  "form-3801-cr": {
    engineFields: {
      // Line 3a. Credits from federal Worksheet 3, column (a).
      "form-3801-cr.0.line.3a_housing_post_1989_credits": 56449,
      // Line 3c. Add line 3a and line 3b.
      "form-3801-cr.0.line.3c_housing_post_1989_total": 56449,
      // Line 5. Add line 1c, line 2c, line 3c, and line 4c.
      "form-3801-cr.0.line.5_total_passive_credits": 56449,
      // Line 7. Subtract line 6 from line 5. If line 6 is more than or equal to line 5, enter 0. S
      "form-3801-cr.0.line.7_credits_over_passive_tax": 56449,
      // Part III, Line 17. Passive Activity Credits Allowed. Add line 6 and line 16. See instructi
      "form-3801-cr.1.line.17_passive_activity_credits_allowed": 56449,
    },
  },
  "form-3592": {
    engineFields: {
      // Line 2. Pass-through College Access Tax Credit from Schedule K-1 (100S, 541, 565, or 568).
      "form-3592.0.line.2_pass_through_credit_k1": 1000,
      // Line 3. Total current year credit. Add line 1a and line 2.
      "form-3592.0.line.3_total_current_year_credit": 1000,
      // Line 5. Total available College Access Tax Credit. Add line 3 and line 4.
      "form-3592.0.line.5_total_available_credit": 1000,
      // Line 6a. Credit claimed. Enter the amount of the credit claimed on the current year tax re
      "form-3592.0.line.6a_credit_claimed": 1000,
    },
  },
  "form-3503": {
    engineFields: {
      // Line 3. Pass-through Natural Heritage Preservation Credit(s) from Schedule K-1 (100S, 541,
      "form-3503.0.line.3_pass_through_credit_k1": 800,
      // Line 4. Total current year Natural Heritage Preservation Credit. Add line 2 and line 3.
      "form-3503.0.line.4_total_current_year_credit": 800,
      // Line 6. Total available Natural Heritage Preservation Credit. Add line 4 and line 5.
      "form-3503.0.line.6_total_available_credit": 800,
      // Line 7a. Credit claimed. Enter the amount of the credit claimed on the current year tax re
      "form-3503.0.line.7a_credit_claimed": 800,
    },
  },
  "schedule-p": {
    engineFields: {
      // Part 1 . Line 1 . If you itemized deductions, go to line 2 . If you did not itemize deduct
      "schedule-p.0.line.1_standard_deduction": 5706,
      // Line 14 . Total Adjustments and Preferences. Combine line 1 through line 13 .
      "schedule-p.0.line.14_total_adjustments_preferences": 5706,
      // Line 15 . Enter taxable income from Form 540, line 19 . See instructions.
      "schedule-p.0.line.15_taxable_income": 414294,
      // Line 19 . Combine line 14 through line 18 .
      "schedule-p.1.line.19_combine_lines_14_through_18": 420000,
      // Line 21 . Alternative Minimum Taxable Income. Subtract line 20 from line 19 (if married/Re
      "schedule-p.1.line.21_alternative_minimum_taxable_income": 420000,
      // Part 2 . Line 22 . Exemption Amount. (If this schedule is for a certain child under age 24
      "schedule-p.1.line.22_exemption_amount": 74701,
      // Line 23 . Subtract line 22 from line 21 . If zero or less, enter 0 . See instructions.
      "schedule-p.1.line.23_amti_less_exemption": 345299,
      // Line 24 . Tentative Minimum Tax. Multiply line 23 by 7.0% (.07)
      "schedule-p.1.line.24_tentative_minimum_tax": 24171,
      // Line 25 . Regular tax before credits from Form 540, line 31 .
      "schedule-p.1.line.25_regular_tax_before_credits": 35396,
      // Part 3 . Line 1 . Enter the amount from Form 540, line 35 .
      "schedule-p.1.part3.1_tax_from_form_540_line_35": 35396,
      // Line 2 . Enter the tentative minimum tax from Part 2, line 24 .
      "schedule-p.1.part3.2_tentative_minimum_tax": 24171,
      // Section A. Line 3 . Subtract line 2 from line 1 . If zero or less enter 0 and see instruct
      "schedule-p.1.part3.3_excess_tax_offset_by_credits_col_c": 11225,
      // Section B. Line 11 . If Part 3, line 3 is zero, enter the amount from line 1 . If line 3 i
      "schedule-p.2.part3.11_tax_balance_col_c": 35396,
      // Line 16 . Column A. Credit amount.
      "schedule-p.3.part3.16_credit_amount_col_a": 1000,
      // Line 16 . Column B*. Credit used this year. *If the taxpayer is subject to the business cr
      "schedule-p.3.part3.16_credit_used_col_b": 1000,
      // Line 16 . Column C. Tax balance that may be offset by credits.
      "schedule-p.3.part3.16_tax_balance_col_c": 34396,
      // Line 17 . Column A. Credit amount.
      "schedule-p.3.part3.17_credit_amount_col_a": 800,
      // Line 17 . Column B*. Credit used this year. *If the taxpayer is subject to the business cr
      "schedule-p.3.part3.17_credit_used_col_b": 800,
      // Line 17 . Column C. Tax balance that may be offset by credits.
      "schedule-p.3.part3.17_tax_balance_col_c": 33596,
      // Line 18 . Column A. Credit amount.
      "schedule-p.3.part3.18_credit_amount_col_a": 61600,
      // Line 18 . Column B*. Credit used this year. *If the taxpayer is subject to the business cr
      "schedule-p.3.part3.18_credit_used_col_b": 33596,
      // Line 18 . Column D. Credit carryover.
      "schedule-p.3.part3.18_credit_carryover_col_d": 28004,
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
      "form-540.line.12_state_wages": 420000,
      // Line 13. Enter federal adjusted gross income (A G I) from federal Form 1040 or 1040-SR, li
      "form-540.line.13_federal_agi": 420000,
      // Line 15. Subtract line 14 from line 13. If less than zero, enter the result in parentheses
      "form-540.line.15_ca_agi_before_additions": 420000,
      // Line 17. California adjusted gross income. Combine line 15 and line 16.
      "form-540.line.17_ca_agi": 420000,
      // Line 18. Enter the larger of your California itemized deductions from Schedule CA (540), P
      "form-540.line.18_deductions": 5706,
      // Line 19. Subtract line 18 from line 17. This is your taxable income. If less than zero, en
      "form-540.line.19_taxable_income": 414294,
      // Line 31. Tax amount.
      "form-540.line.31_tax_amount": 35396,
      // Line 33. Subtract line 32 from line 31. If less than zero, enter 0.
      "form-540.line.33_tax_after_exemption_credits": 35396,
      // Line 35. Add line 33 and line 34.
      "form-540.line.35_total_tax_after_credits": 35396,
      // Line 45. To claim more than two credits, see instructions. Attach Schedule P (540).
      "form-540.line.45_schedule_p_credits": 35396,
      // Line 47. Add line 40 through line 46. These are your total credits.
      "form-540.line.47_total_credits": 35396,
      // Payments. Line 71. California income tax withheld. See instructions.
      "form-540.line.71_ca_income_tax_withheld": 36000,
      // Line 78. Add line 71 through line 77. These are your total payments. See instructions.
      "form-540.line.78_total_payments": 36000,
      // Overpaid Tax or Tax Due. Line 93 Payments balance. If line 78 is more than line 91, subtra
      "form-540.line.93_payments_balance": 36000,
      // Line 95. Payments after Individual Shared Responsibility penalty. If line 93 is more than
      "form-540.line.95_payments_after_isr_penalty": 36000,
      // Line 97. Overpaid tax. If line 95 is more than line 64, subtract line 64 from line 95.
      "form-540.line.97_overpaid_tax": 36000,
      // Line 99. Overpaid tax available this year. Subtract line 98 from line 97.
      "form-540.line.99_overpaid_tax_available": 36000,
      // Refund and Direct Deposit. Line 115. Refund or no amount due. Subtract the sum of line 110
      "form-540.line.115_refund_or_no_amount_due": 36000,
    },
  },
};

export function gitaraExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
