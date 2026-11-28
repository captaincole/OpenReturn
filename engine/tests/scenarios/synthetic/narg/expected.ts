/*
 * narg — LOCKED expected values, drafted from the engine's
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
      "form-8959.0.line.1_medicare_wages_tips": 280000,
      // Line 4 — Add lines 1 through 3
      "form-8959.0.line.4_total_medicare_wages": 280000,
      // Line 5 — Enter the following amount for your filing status
      "form-8959.0.line.5_filing_status_threshold_wages": 200000,
      // Line 6 — Subtract line 5 from line 4. If zero or less, enter -0-
      "form-8959.0.line.6_excess_medicare_wages": 80000,
      // Line 7 — Additional Medicare Tax on Medicare wages. Multiply line 6 by 0.9% (0.009)
      "form-8959.0.line.7_additional_medicare_tax_wages": 720,
      // Line 18 — Total Additional Medicare Tax. Add lines 7, 13, and 17
      "form-8959.0.line.18_total_additional_medicare_tax": 720,
      // Line 19 — Medicare tax withheld from Form W-2, box 6
      "form-8959.0.line.19_medicare_tax_withheld": 4960,
      // Line 20 — Enter the amount from line 1
      "form-8959.0.line.20_medicare_wages_from_line1": 280000,
      // Line 21 — Multiply line 20 by 1.45% (0.0145). Regular Medicare tax withholding on Medicare
      "form-8959.0.line.21_regular_medicare_tax_on_wages": 4060,
      // Line 22 — Subtract line 21 from line 19. If zero or less, enter -0-. Additional Medicare T
      "form-8959.0.line.22_additional_medicare_tax_withholding_wages": 900,
      // Line 24 — Total Additional Medicare Tax withholding. Add lines 22 and 23
      "form-8959.0.line.24_total_additional_medicare_tax_withholding": 900,
    },
  },
  "schedule-2": {
    engineFields: {
      // Line 11 — Additional Medicare Tax. Attach Form 8959
      "schedule-2.0.line.11_additional_medicare_tax": 720,
      // Line 21 — Add lines 4, 7 through 16, 18, and 19. Total other taxes. Enter here and on Form
      "schedule-2.1.line.21_total_other_taxes": 720,
    },
  },
  "schedule-a": {
    engineFields: {
      // Line 2 — Enter amount from Form 1040 or 1040-SR, line 11b
      "schedule-a.0.line.2_agi_from_1040": 280000,
      // Line 3 — Multiply line 2 by 7.5% (0.075)
      "schedule-a.0.line.3_agi_multiplied": 21000,
      // Line 5a — State and local income taxes or general sales taxes
      "schedule-a.0.line.5a_state_local_income_or_sales_tax": 25760,
      // Line 5b — State and local real estate taxes (see instructions)
      "schedule-a.0.line.5b_real_estate_taxes": 7000,
      // Line 5d — Add lines 5a through 5c
      "schedule-a.0.line.5d_total_state_local_taxes": 32760,
      // Line 5e — Enter the smaller of line 5d or $40,000 ($20,000 if married filing separately)
      "schedule-a.0.line.5e_salt_cap": 32760,
      // Line 7 — Add lines 5e and 6
      "schedule-a.0.line.7_total_taxes": 32760,
      // Line 8a — Home mortgage interest and points reported to you on Form 1098
      "schedule-a.0.line.8a_mortgage_interest_form1098": 16000,
      // Line 8e — Add lines 8a through 8c
      "schedule-a.0.line.8e_total_mortgage_interest_points": 16000,
      // Line 10 — Add lines 8e and 9
      "schedule-a.0.line.10_total_interest": 16000,
      // Line 11 — Gifts by cash or check
      "schedule-a.0.line.11_gifts_cash_check": 13000,
      // Line 14 — Add lines 11 through 13
      "schedule-a.0.line.14_total_gifts": 13000,
      // Line 17 — Total Itemized Deductions. Add the amounts in the far right column for lines 4 t
      "schedule-a.0.line.17_total_itemized_deductions": 61760,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 280000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 280000,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 280000,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 280000,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 280000,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 61760,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 61760,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 218240,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 46900,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 46900,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 46900,
      // Line 23 — Other taxes, including self-employment tax, from Schedule 2, line 21
      "form-1040.line.23": 720,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 47620,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 56000,
      // Line 25c — Federal income tax withheld from other forms (see instructions)
      "form-1040.line.25c": 900,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 56900,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 56900,
      // Line 34 — If line 33 is more than line 24, the amount you overpaid
      "form-1040.line.34": 9280,
      // Line 35a — Amount of line 34 you want refunded to you
      "form-1040.line.35a": 9280,
    },
  },
  "schedule-ca": {
    engineFields: {
      // Part One. Income Adjustment Schedule. Section A. Income from federal Form 1040 or 1040-SR.
      "schedule-ca.0.line.1a_federal": 280000,
      // Line 1z. Add line 1a through line 1i. Column A. Federal Amounts.
      "schedule-ca.0.line.1z_federal": 280000,
      // Line 10. Total. Add Section A, line 1z through line 7a, and Section B, line 1 through line
      "schedule-ca.2.line.b10_federal": 280000,
      // Line 27. Total. Subtract line 26 from line 10 in columns A, B, and C. See instructions. Co
      "schedule-ca.3.line.c27_federal": 280000,
      // Line 2. Enter amount from federal Form 1040 or 1040-SR, line 11b.
      "schedule-ca.4.page2.medical_agi_line11b": 280000,
      // Line 3. Multiply line 2 by 7.5% (0.075).
      "schedule-ca.4.page2.medical_agi_threshold": 21000,
      // Taxes You Paid. Line 5a. State and local income tax or general sales taxes. Column A. Fede
      "schedule-ca.4.page2.taxes_5a_federal": 25760,
      // Line 5a. Column B. Subtractions.
      "schedule-ca.4.page2.taxes_5a_subtractions": 25760,
      // Line 5b. State and local real estate taxes. Column A. Federal Amounts.
      "schedule-ca.4.page2.taxes_5b_federal": 7000,
      // Line 5d. Add line 5a through line 5c. Column A. Federal Amounts.
      "schedule-ca.4.page2.taxes_5d_federal": 32760,
      // Line 5e. Enter the smaller of line 5d or $40,000 ($20,000 if married filing separately) in
      "schedule-ca.4.page2.taxes_5e_federal": 32760,
      // Line 5e. Column B. Subtractions.
      "schedule-ca.4.page2.taxes_5e_subtractions": 25760,
      // Line 7. Add line 5e and line 6. Column A. Federal Amounts.
      "schedule-ca.4.page2.taxes_7_federal": 32760,
      // Line 7. Column B. Subtractions.
      "schedule-ca.4.page2.taxes_7_subtractions": 25760,
      // Interest You Paid. Line 8a. Home mortgage interest and points reported to you on federal F
      "schedule-ca.4.page2.interest_8a_federal": 16000,
      // Line 8e. Add line 8a through line 8c. Column A. Federal Amounts.
      "schedule-ca.4.page2.interest_8e_federal": 16000,
      // Line 10. Add line 8 e and line 9. Column A. Federal Amounts.
      "schedule-ca.4.page2.interest_10_federal": 16000,
      // Gifts to Charity. Line 11. Gifts by cash or check. Column A. Federal Amounts.
      "schedule-ca.5.page2.charity_11_federal": 13000,
      // Line 11. Column B. Subtractions.
      "schedule-ca.5.page2.charity_11_subtractions": 10000,
      // Line 14. Add line 11 through line 13. Column A. Federal Amounts.
      "schedule-ca.5.page2.charity_14_federal": 13000,
      // Line 14. Column B. Subtractions.
      "schedule-ca.5.page2.charity_14_subtractions": 10000,
      // Line 17. Add lines 4, 7, 10, 14, 15, and 16 in columns A, B, and C. Column A. Federal Amou
      "schedule-ca.5.page2.total_itemized_17_federal": 61760,
      // Line 17. Column B. Subtractions.
      "schedule-ca.5.page2.total_itemized_17_subtractions": 35760,
      // Line 18. Total. Combine line 17 column A less column B plus column C.
      "schedule-ca.5.page2.total_itemized_18_combined": 26000,
      // Line 23. Enter amount from federal Form 1040 or 1040-SR, line 11b .
      "schedule-ca.5.page2.job_expenses_23_agi": 280000,
      // Line 24. Multiply line 23 by 2% (0.02). If less than zero, enter 0.
      "schedule-ca.5.page2.job_expenses_24_threshold": 5600,
      // Line 26. Total Itemized Deductions. Add line 18 and line 25.
      "schedule-ca.5.page2.total_itemized_26": 26000,
      // Line 28. Combine line 26 and line 27.
      "schedule-ca.5.page2.total_itemized_28": 26000,
      // Line 29. Is your federal adjusted gross income (Form 540, line 13) more than the amount sh
      "schedule-ca.5.page2.total_itemized_29": 24332,
      // Line 30. Enter the larger of the amount on line 29 or your standard deduction shown below:
      "schedule-ca.5.page2.total_itemized_30_standard_or_itemized": 24332,
    },
  },
  "schedule-p": {
    engineFields: {
      // Line 3 . Personal property taxes and real property taxes. See instructions.
      "schedule-p.0.line.3_personal_real_property_taxes": 7000,
      // Line 14 . Total Adjustments and Preferences. Combine line 1 through line 13 .
      "schedule-p.0.line.14_total_adjustments_preferences": 7000,
      // Line 15 . Enter taxable income from Form 540, line 19 . See instructions.
      "schedule-p.0.line.15_taxable_income": 255668,
      // Line 18 . If your federal adjusted gross income (A G I) is less than the amount for your f
      "schedule-p.1.line.18_itemized_deductions_limitation": 1668,
      // Line 19 . Combine line 14 through line 18 .
      "schedule-p.1.line.19_combine_lines_14_through_18": 261000,
      // Line 21 . Alternative Minimum Taxable Income. Subtract line 20 from line 19 (if married/Re
      "schedule-p.1.line.21_alternative_minimum_taxable_income": 261000,
      // Part 2 . Line 22 . Exemption Amount. (If this schedule is for a certain child under age 24
      "schedule-p.1.line.22_exemption_amount": 92749,
      // Line 23 . Subtract line 22 from line 21 . If zero or less, enter 0 . See instructions.
      "schedule-p.1.line.23_amti_less_exemption": 168251,
      // Line 24 . Tentative Minimum Tax. Multiply line 23 by 7.0% (.07)
      "schedule-p.1.line.24_tentative_minimum_tax": 11778,
      // Line 25 . Regular tax before credits from Form 540, line 31 .
      "schedule-p.1.line.25_regular_tax_before_credits": 20216,
      // Part 3 . Line 1 . Enter the amount from Form 540, line 35 .
      "schedule-p.1.part3.1_tax_from_form_540_line_35": 20135,
      // Line 2 . Enter the tentative minimum tax from Part 2, line 24 .
      "schedule-p.1.part3.2_tentative_minimum_tax": 11778,
      // Section A. Line 3 . Subtract line 2 from line 1 . If zero or less enter 0 and see instruct
      "schedule-p.1.part3.3_excess_tax_offset_by_credits_col_c": 8357,
      // Section B. Line 11 . If Part 3, line 3 is zero, enter the amount from line 1 . If line 3 i
      "schedule-p.2.part3.11_tax_balance_col_c": 20135,
      // Line 16 . Column A. Credit amount.
      "schedule-p.3.part3.16_credit_amount_col_a": 14000,
      // Line 16 . Column B*. Credit used this year. *If the taxpayer is subject to the business cr
      "schedule-p.3.part3.16_credit_used_col_b": 14000,
      // Line 16 . Column C. Tax balance that may be offset by credits.
      "schedule-p.3.part3.16_tax_balance_col_c": 6135,
      // Section B3 . Line 20 . Code: 187, Other state tax credit. Column A. Credit amount.
      "schedule-p.3.part3.20_other_state_tax_credit_amount_col_a": 657,
      // Line 20. Column B*. Credit used this year. *If the taxpayer is subject to the business cre
      "schedule-p.3.part3.20_other_state_tax_credit_used_col_b": 657,
      // Line 20 . Column C. Tax balance that may be offset by credits.
      "schedule-p.3.part3.20_other_state_tax_tax_balance_col_c": 5478,
      // Section B4 . Line 21 . Code: 242 Pass-through entity elective tax credit. Column A. Credit
      "schedule-p.3.part3.21_pte_elective_tax_credit_amount_col_a": 3000,
      // Line 21 . Column B*. Credit used this year. *If the taxpayer is subject to the business cr
      "schedule-p.3.part3.21_pte_elective_tax_credit_used_col_b": 3000,
      // Line 21 . Column C. Tax balance that may be offset by credits.
      "schedule-p.3.part3.21_pte_elective_tax_tax_balance_col_c": 2478,
    },
  },
  "form-3592": {
    engineFields: {
      // Line 1a. Credit amount issued by California Educational Facilities Authority (C E F A). Se
      "form-3592.0.line.1a_credit_issued_by_cefa": 10000,
      // Line 2. Pass-through College Access Tax Credit from Schedule K-1 (100S, 541, 565, or 568).
      "form-3592.0.line.2_pass_through_credit_k1": 1500,
      // Line 3. Total current year credit. Add line 1a and line 2.
      "form-3592.0.line.3_total_current_year_credit": 11500,
      // Line 4. Credit carryover from prior year(s).
      "form-3592.0.line.4_credit_carryover_prior_year": 2500,
      // Line 5. Total available College Access Tax Credit. Add line 3 and line 4.
      "form-3592.0.line.5_total_available_credit": 14000,
      // Line 6a. Credit claimed. Enter the amount of the credit claimed on the current year tax re
      "form-3592.0.line.6a_credit_claimed": 14000,
      // Verified zeros: not a corporation (6b), under the $5,000,000 limit (6c), the tax took it all (7).
      "form-3592.0.line.6b_total_credit_assigned": 0,
      "form-3592.0.line.6c_credit_elected_refundable": 0,
      "form-3592.0.line.7_credit_carryover_future_years": 0,
    },
    renderedText: {
      "form-3592.0.line.1b_credit_certificate_number": "CATC-25-04417",
      "form-3592.0.header.credit_owner_name": "same",
    },
  },
  "schedule-s": {
    engineFields: {
      // Row 1 . Column (B). Double-taxed income taxable by California.
      "schedule-s.0.part1.row1_taxable_by_california_col_b": 30000,
      // Row 1 . Column (C). Double-taxed income taxable by other state.
      "schedule-s.0.part1.row1_taxable_by_other_state_col_c": 30000,
      // Line 1 . Total double-taxed income. Column (B). Double-taxed income taxable by California.
      "schedule-s.0.line.1_total_double_taxed_income_col_b": 30000,
      // Line 1 . Total double-taxed income. Column (C). Double-taxed income taxable by other state
      "schedule-s.0.line.1_total_double_taxed_income_col_c": 30000,
      // Part 2 . Line 2 . California tax liability. See instructions.
      "schedule-s.0.line.2_california_tax_liability": 6135,
      // Line 3 . Double-taxed income taxable by California. Enter the amount from Part 1, line 1,
      "schedule-s.0.line.3_double_taxed_income_california": 30000,
      // Line 4 . California adjusted gross income. See instructions.
      "schedule-s.0.line.4_california_adjusted_gross_income": 280000,
      // Line 6 . Multiply line 2 by line 5 .
      "schedule-s.0.line.6_california_tax_on_double_taxed_income": 657,
      // Line 7 . Income tax liability paid to other state. Enter amount.
      "schedule-s.0.line.7_tax_paid_to_other_state": 1320,
      // Line 8 . Double-taxed income taxable by other state. Enter the amount from Part 1, line 1,
      "schedule-s.0.line.8_double_taxed_income_other_state": 30000,
      // Line 9 . Adjusted gross income taxable by other state. See instructions.
      "schedule-s.0.line.9_other_state_adjusted_gross_income": 30000,
      // Line 11 . Multiply line 7 by line 10 .
      "schedule-s.0.line.11_other_state_tax_on_double_taxed_income": 1320,
      // Line 12 . Other state tax credit. Enter the smaller of line 6 or line 11 . Use Credit Code
      "schedule-s.0.line.12_other_state_tax_credit": 657,
    },
  },
  "form-3804-cr": {
    engineFields: {
      // Line 1a. (c) P T E elective tax credit(s).
      "form-3804-cr.0.part1.1a_electing_pte_col_c": 3000,
      // Line 2. Total P T E elective tax credit amount. Add the amounts in column (c) and enter to
      "form-3804-cr.0.part1.2_total_pte_elective_tax_credit": 3000,
      // Part II, Line 1. Total credit from electing qualified P T E s. See instructions.
      "form-3804-cr.0.part2.1_total_credit_from_ptes": 3000,
      // Line 3. Total available credit. Add line 1 and line 2.
      "form-3804-cr.0.part2.3_total_available_credit": 3000,
      // Line 4. Enter the amount of the credit claimed on the current year tax return. See instruc
      "form-3804-cr.0.part2.4_credit_claimed_current_year": 3000,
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
      "form-540.line.12_state_wages": 280000,
      // Line 13. Enter federal adjusted gross income (A G I) from federal Form 1040 or 1040-SR, li
      "form-540.line.13_federal_agi": 280000,
      // Line 15. Subtract line 14 from line 13. If less than zero, enter the result in parentheses
      "form-540.line.15_ca_agi_before_additions": 280000,
      // Line 17. California adjusted gross income. Combine line 15 and line 16.
      "form-540.line.17_ca_agi": 280000,
      // Line 18. Enter the larger of your California itemized deductions from Schedule CA (540), P
      "form-540.line.18_deductions": 24332,
      // Line 19. Subtract line 18 from line 17. This is your taxable income. If less than zero, en
      "form-540.line.19_taxable_income": 255668,
      // Line 31. Tax amount.
      "form-540.line.31_tax_amount": 20216,
      // Line 32. Exemption credits. Enter the amount from line 11. If your federal adjusted gross
      "form-540.line.32_exemption_credits": 81,
      // Line 33. Subtract line 32 from line 31. If less than zero, enter 0.
      "form-540.line.33_tax_after_exemption_credits": 20135,
      // Line 35. Add line 33 and line 34.
      "form-540.line.35_total_tax_after_credits": 20135,
      // Line 45. To claim more than two credits, see instructions. Attach Schedule P (540).
      "form-540.line.45_schedule_p_credits": 17657,
      // Line 47. Add line 40 through line 46. These are your total credits.
      "form-540.line.47_total_credits": 17657,
      // Line 48. Subtract line 47 from line 35. If less than zero, enter 0.
      "form-540.line.48_tax_after_credits": 2478,
      // Line 64. Add line 48, line 61, line 62, and line 63. This is your total tax.
      "form-540.line.64_total_tax": 2478,
      // Payments. Line 71. California income tax withheld. See instructions.
      "form-540.line.71_ca_income_tax_withheld": 22400,
      // Line 78. Add line 71 through line 77. These are your total payments. See instructions.
      "form-540.line.78_total_payments": 22400,
      // Overpaid Tax or Tax Due. Line 93 Payments balance. If line 78 is more than line 91, subtra
      "form-540.line.93_payments_balance": 22400,
      // Line 95. Payments after Individual Shared Responsibility penalty. If line 93 is more than
      "form-540.line.95_payments_after_isr_penalty": 22400,
      // Line 97. Overpaid tax. If line 95 is more than line 64, subtract line 64 from line 95.
      "form-540.line.97_overpaid_tax": 19922,
      // Line 99. Overpaid tax available this year. Subtract line 98 from line 97.
      "form-540.line.99_overpaid_tax_available": 19922,
      // Refund and Direct Deposit. Line 115. Refund or no amount due. Subtract the sum of line 110
      "form-540.line.115_refund_or_no_amount_due": 19922,
    },
  },
};

export function nargExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
