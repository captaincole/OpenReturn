/*
 * karldin — LOCKED expected values, drafted from the engine's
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
  "form-8959": {
    engineFields: {
      // Line 1 — Medicare wages and tips from Form W-2, box 5
      "form-8959.0.line.1_medicare_wages_tips": 1750000,
      // Line 4 — Add lines 1 through 3
      "form-8959.0.line.4_total_medicare_wages": 1750000,
      // Line 5 — Enter the following amount for your filing status
      "form-8959.0.line.5_filing_status_threshold_wages": 200000,
      // Line 6 — Subtract line 5 from line 4. If zero or less, enter -0-
      "form-8959.0.line.6_excess_medicare_wages": 1550000,
      // Line 7 — Additional Medicare Tax on Medicare wages. Multiply line 6 by 0.9% (0.009)
      "form-8959.0.line.7_additional_medicare_tax_wages": 13950,
      // Line 18 — Total Additional Medicare Tax. Add lines 7, 13, and 17
      "form-8959.0.line.18_total_additional_medicare_tax": 13950,
      // Line 19 — Medicare tax withheld from Form W-2, box 6
      "form-8959.0.line.19_medicare_tax_withheld": 25375,
      // Line 20 — Enter the amount from line 1
      "form-8959.0.line.20_medicare_wages_from_line1": 1750000,
      // Line 21 — Multiply line 20 by 1.45% (0.0145). Regular Medicare tax withholding on Medicare
      "form-8959.0.line.21_regular_medicare_tax_on_wages": 25375,
    },
  },
  "schedule-2": {
    engineFields: {
      // Line 11 — Additional Medicare Tax. Attach Form 8959
      "schedule-2.0.line.11_additional_medicare_tax": 13950,
      // Line 21 — Add lines 4, 7 through 16, 18, and 19. Total other taxes. Enter here and on Form
      "schedule-2.1.line.21_total_other_taxes": 13950,
    },
  },
  "schedule-a": {
    engineFields: {
      // Line 2 — Enter amount from Form 1040 or 1040-SR, line 11b
      "schedule-a.0.line.2_agi_from_1040": 1750000,
      // Line 3 — Multiply line 2 by 7.5% (0.075)
      "schedule-a.0.line.3_agi_multiplied": 131250,
      // Line 5a — State and local income taxes or general sales taxes
      "schedule-a.0.line.5a_state_local_income_or_sales_tax": 134820,
      // Line 5b — State and local real estate taxes (see instructions)
      "schedule-a.0.line.5b_real_estate_taxes": 12000,
      // Line 5d — Add lines 5a through 5c
      "schedule-a.0.line.5d_total_state_local_taxes": 146820,
      // Line 5e — Enter the smaller of line 5d or $40,000 ($20,000 if married filing separately)
      "schedule-a.0.line.5e_salt_cap": 10000,
      // Line 7 — Add lines 5e and 6
      "schedule-a.0.line.7_total_taxes": 10000,
      // Line 8a — Home mortgage interest and points reported to you on Form 1098
      "schedule-a.0.line.8a_mortgage_interest_form1098": 18000,
      // Line 8e — Add lines 8a through 8c
      "schedule-a.0.line.8e_total_mortgage_interest_points": 18000,
      // Line 10 — Add lines 8e and 9
      "schedule-a.0.line.10_total_interest": 18000,
      // Line 11 — Gifts by cash or check
      "schedule-a.0.line.11_gifts_cash_check": 30000,
      // Line 14 — Add lines 11 through 13
      "schedule-a.0.line.14_total_gifts": 30000,
      // Line 17 — Total Itemized Deductions. Add the amounts in the far right column for lines 4 t
      "schedule-a.0.line.17_total_itemized_deductions": 58000,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 1750000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 1750000,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 1750000,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 1750000,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 1750000,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 58000,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 58000,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 1692000,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 583060,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 583060,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 583060,
      // Line 23 — Other taxes, including self-employment tax, from Schedule 2, line 21
      "form-1040.line.23": 13950,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 597010,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 560000,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 560000,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 560000,
      // Line 37 — Amount you owe
      "form-1040.line.37": 37010,
    },
  },
  "schedule-ca": {
    engineFields: {
      // Part One. Income Adjustment Schedule. Section A. Income from federal Form 1040 or 1040-SR.
      "schedule-ca.0.line.1a_federal": 1750000,
      // Line 1z. Add line 1a through line 1i. Column A. Federal Amounts.
      "schedule-ca.0.line.1z_federal": 1750000,
      // Line 10. Total. Add Section A, line 1z through line 7a, and Section B, line 1 through line
      "schedule-ca.2.line.b10_federal": 1750000,
      // Line 27. Total. Subtract line 26 from line 10 in columns A, B, and C. See instructions. Co
      "schedule-ca.3.line.c27_federal": 1750000,
      // Line 2. Enter amount from federal Form 1040 or 1040-SR, line 11b.
      "schedule-ca.4.page2.medical_agi_line11b": 1750000,
      // Line 3. Multiply line 2 by 7.5% (0.075).
      "schedule-ca.4.page2.medical_agi_threshold": 131250,
      // Taxes You Paid. Line 5a. State and local income tax or general sales taxes. Column A. Fede
      "schedule-ca.4.page2.taxes_5a_federal": 134820,
      // Line 5a. Column B. Subtractions.
      "schedule-ca.4.page2.taxes_5a_subtractions": 134820,
      // Line 5b. State and local real estate taxes. Column A. Federal Amounts.
      "schedule-ca.4.page2.taxes_5b_federal": 12000,
      // Line 5d. Add line 5a through line 5c. Column A. Federal Amounts.
      "schedule-ca.4.page2.taxes_5d_federal": 146820,
      // Line 5e. Enter the smaller of line 5d or $40,000 ($20,000 if married filing separately) in
      "schedule-ca.4.page2.taxes_5e_federal": 10000,
      // Line 5e. Column B. Subtractions.
      "schedule-ca.4.page2.taxes_5e_subtractions": 134820,
      // Line 5e. Column C. Additions.
      "schedule-ca.4.page2.taxes_5e_additions": 136820,
      // Line 7. Add line 5e and line 6. Column A. Federal Amounts.
      "schedule-ca.4.page2.taxes_7_federal": 10000,
      // Line 7. Column B. Subtractions.
      "schedule-ca.4.page2.taxes_7_subtractions": 134820,
      // Line 7. Column C. Additions.
      "schedule-ca.4.page2.taxes_7_additions": 136820,
      // Interest You Paid. Line 8a. Home mortgage interest and points reported to you on federal F
      "schedule-ca.4.page2.interest_8a_federal": 18000,
      // Line 8e. Add line 8a through line 8c. Column A. Federal Amounts.
      "schedule-ca.4.page2.interest_8e_federal": 18000,
      // Line 10. Add line 8 e and line 9. Column A. Federal Amounts.
      "schedule-ca.4.page2.interest_10_federal": 18000,
      // Gifts to Charity. Line 11. Gifts by cash or check. Column A. Federal Amounts.
      "schedule-ca.5.page2.charity_11_federal": 30000,
      // Line 14. Add line 11 through line 13. Column A. Federal Amounts.
      "schedule-ca.5.page2.charity_14_federal": 30000,
      // Line 17. Add lines 4, 7, 10, 14, 15, and 16 in columns A, B, and C. Column A. Federal Amou
      "schedule-ca.5.page2.total_itemized_17_federal": 58000,
      // Line 17. Column B. Subtractions.
      "schedule-ca.5.page2.total_itemized_17_subtractions": 134820,
      // Line 17. Column C. Additions.
      "schedule-ca.5.page2.total_itemized_17_additions": 136820,
      // Line 18. Total. Combine line 17 column A less column B plus column C.
      "schedule-ca.5.page2.total_itemized_18_combined": 60000,
      // Line 23. Enter amount from federal Form 1040 or 1040-SR, line 11b .
      "schedule-ca.5.page2.job_expenses_23_agi": 1750000,
      // Line 24. Multiply line 23 by 2% (0.02). If less than zero, enter 0.
      "schedule-ca.5.page2.job_expenses_24_threshold": 35000,
      // Line 26. Total Itemized Deductions. Add line 18 and line 25.
      "schedule-ca.5.page2.total_itemized_26": 60000,
      // Line 28. Combine line 26 and line 27.
      "schedule-ca.5.page2.total_itemized_28": 60000,
      // Line 29. Is your federal adjusted gross income (Form 540, line 13) more than the amount sh
      "schedule-ca.5.page2.total_itemized_29": 12000,
      // Line 30. Enter the larger of the amount on line 29 or your standard deduction shown below:
      "schedule-ca.5.page2.total_itemized_30_standard_or_itemized": 12000,
    },
  },
  "schedule-s": {
    engineFields: {
      // Row 1 . Column (B). Double-taxed income taxable by California.
      "schedule-s.0.part1.row1_taxable_by_california_col_b": 80000,
      // Row 1 . Column (C). Double-taxed income taxable by other state.
      "schedule-s.0.part1.row1_taxable_by_other_state_col_c": 80000,
      // Line 1 . Total double-taxed income. Column (B). Double-taxed income taxable by California.
      "schedule-s.0.line.1_total_double_taxed_income_col_b": 80000,
      // Line 1 . Total double-taxed income. Column (C). Double-taxed income taxable by other state
      "schedule-s.0.line.1_total_double_taxed_income_col_c": 80000,
      // Part 2 . Line 2 . California tax liability. See instructions.
      "schedule-s.0.line.2_california_tax_liability": 194611,
      // Line 3 . Double-taxed income taxable by California. Enter the amount from Part 1, line 1,
      "schedule-s.0.line.3_double_taxed_income_california": 80000,
      // Line 4 . California adjusted gross income. See instructions.
      "schedule-s.0.line.4_california_adjusted_gross_income": 1750000,
      // Line 6 . Multiply line 2 by line 5 .
      "schedule-s.0.line.6_california_tax_on_double_taxed_income": 8894,
      // Line 7 . Income tax liability paid to other state. Enter amount.
      "schedule-s.0.line.7_tax_paid_to_other_state": 5200,
      // Line 8 . Double-taxed income taxable by other state. Enter the amount from Part 1, line 1,
      "schedule-s.0.line.8_double_taxed_income_other_state": 80000,
      // Line 9 . Adjusted gross income taxable by other state. See instructions.
      "schedule-s.0.line.9_other_state_adjusted_gross_income": 80000,
      // Line 11 . Multiply line 7 by line 10 .
      "schedule-s.0.line.11_other_state_tax_on_double_taxed_income": 5200,
      // Line 12 . Other state tax credit. Enter the smaller of line 6 or line 11 . Use Credit Code
      "schedule-s.0.line.12_other_state_tax_credit": 5200,
    },
  },
  "schedule-p": {
    engineFields: {
      // Line 3 . Personal property taxes and real property taxes. See instructions.
      "schedule-p.0.line.3_personal_real_property_taxes": 12000,
      // Line 14 . Total Adjustments and Preferences. Combine line 1 through line 13 .
      "schedule-p.0.line.14_total_adjustments_preferences": 12000,
      // Line 15 . Enter taxable income from Form 540, line 19 . See instructions.
      "schedule-p.0.line.15_taxable_income": 1738000,
      // Line 18 . If your federal adjusted gross income (A G I) is less than the amount for your f
      "schedule-p.1.line.18_itemized_deductions_limitation": 48000,
      // Line 19 . Combine line 14 through line 18 .
      "schedule-p.1.line.19_combine_lines_14_through_18": 1702000,
      // Line 21 . Alternative Minimum Taxable Income. Subtract line 20 from line 19 (if married/Re
      "schedule-p.1.line.21_alternative_minimum_taxable_income": 1702000,
      // Line 23 . Subtract line 22 from line 21 . If zero or less, enter 0 . See instructions.
      "schedule-p.1.line.23_amti_less_exemption": 1702000,
      // Line 24 . Tentative Minimum Tax. Multiply line 23 by 7.0% (.07)
      "schedule-p.1.line.24_tentative_minimum_tax": 119140,
      // Line 25 . Regular tax before credits from Form 540, line 31 .
      "schedule-p.1.line.25_regular_tax_before_credits": 194611,
      // Part 3 . Line 1 . Enter the amount from Form 540, line 35 .
      "schedule-p.1.part3.1_tax_from_form_540_line_35": 194611,
      // Line 2 . Enter the tentative minimum tax from Part 2, line 24 .
      "schedule-p.1.part3.2_tentative_minimum_tax": 119140,
      // Section A. Line 3 . Subtract line 2 from line 1 . If zero or less enter 0 and see instruct
      "schedule-p.1.part3.3_excess_tax_offset_by_credits_col_c": 75471,
      // Section B. Line 11 . If Part 3, line 3 is zero, enter the amount from line 1 . If line 3 i
      "schedule-p.2.part3.11_tax_balance_col_c": 194611,
      // Section B3 . Line 20 . Code: 187, Other state tax credit. Column A. Credit amount.
      "schedule-p.3.part3.20_other_state_tax_credit_amount_col_a": 5200,
      // Line 20. Column B*. Credit used this year. *If the taxpayer is subject to the business cre
      "schedule-p.3.part3.20_other_state_tax_credit_used_col_b": 5200,
      // Line 20 . Column C. Tax balance that may be offset by credits.
      "schedule-p.3.part3.20_other_state_tax_tax_balance_col_c": 189411,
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
      "form-540.line.12_state_wages": 1750000,
      // Line 13. Enter federal adjusted gross income (A G I) from federal Form 1040 or 1040-SR, li
      "form-540.line.13_federal_agi": 1750000,
      // Line 15. Subtract line 14 from line 13. If less than zero, enter the result in parentheses
      "form-540.line.15_ca_agi_before_additions": 1750000,
      // Line 17. California adjusted gross income. Combine line 15 and line 16.
      "form-540.line.17_ca_agi": 1750000,
      // Line 18. Enter the larger of your California itemized deductions from Schedule CA (540), P
      "form-540.line.18_deductions": 12000,
      // Line 19. Subtract line 18 from line 17. This is your taxable income. If less than zero, en
      "form-540.line.19_taxable_income": 1738000,
      // Line 31. Tax amount.
      "form-540.line.31_tax_amount": 194611,
      // Line 33. Subtract line 32 from line 31. If less than zero, enter 0.
      "form-540.line.33_tax_after_exemption_credits": 194611,
      // Line 35. Add line 33 and line 34.
      "form-540.line.35_total_tax_after_credits": 194611,
      // Line 43. Enter credit amount
      "form-540.line.43_credit_amount": 5200,
      // Line 47. Add line 40 through line 46. These are your total credits.
      "form-540.line.47_total_credits": 5200,
      // Line 48. Subtract line 47 from line 35. If less than zero, enter 0.
      "form-540.line.48_tax_after_credits": 189411,
      // Line 62. Behavioral Health Services Tax. See instructions.
      "form-540.line.62_behavioral_health_services_tax": 7380,
      // Line 64. Add line 48, line 61, line 62, and line 63. This is your total tax.
      "form-540.line.64_total_tax": 196791,
      // Payments. Line 71. California income tax withheld. See instructions.
      "form-540.line.71_ca_income_tax_withheld": 113820,
      // Line 72. 2025 California estimated tax and other payments. See instructions.
      "form-540.line.72_ca_estimated_tax_payments": 11500,
      // Line 78. Add line 71 through line 77. These are your total payments. See instructions.
      "form-540.line.78_total_payments": 125320,
      // Overpaid Tax or Tax Due. Line 93 Payments balance. If line 78 is more than line 91, subtra
      "form-540.line.93_payments_balance": 125320,
      // Line 95. Payments after Individual Shared Responsibility penalty. If line 93 is more than
      "form-540.line.95_payments_after_isr_penalty": 125320,
      // Line 100. Tax due. If line 95 is less than line 64, subtract line 95 from line 64.
      "form-540.line.100_tax_due": 71471,
      // Amount You Owe. Line 111. Amount You Owe. If you do not have an amount on line 99, add lin
      "form-540.line.111_amount_you_owe": 71471,
      // Line 113. Underpayment of estimated tax.
      "form-540.line.113_underpayment_estimated_tax": 2552,
      // Line 114. Total amount due. See instructions. Enclose, but do not staple, any payment.
      "form-540.line.114_total_amount_due": 74023,
    },
    // Line 113's FTB 5805 box
    renderedChecked: ["form-540.line.112_ftb_5805_attached"],
  },
  "form-5805": {
    engineFields: {
      // Line 3 . If “Yes,” enter the actual uneven amounts withheld on the spaces provided below.
      "form-5805.0.part1.line_3_withholding_apr_15": 21950,
      // Amount Two of Four. Date: June 15, 2025 . Enter dollar amount.
      "form-5805.0.part1.line_3_withholding_jun_15": 16220,
      // Amount Three of Four. Date: September 15, 2025. Enter dollar amount.
      "form-5805.0.part1.line_3_withholding_sep_15": 7500,
      // Amount Four of Four. Date: January 15, 2026. Enter dollar amount.
      "form-5805.0.part1.line_3_withholding_jan_15": 68150,
      // Part 2. Line 1. Current year tax. Enter your 2025 tax after credits. See instructions.
      "form-5805.1.part2.line_1": 196791,
      // Line 2 . Multiply line 1 by 90% (.90).
      "form-5805.1.part2.line_2": 177112,
      // Line 3 . Withholding taxes. Do not include any estimated tax payments on this line. See in
      "form-5805.1.part2.line_3": 113820,
      // Line 4 . Subtract line 3 from line 1 . If less than $500 (or less than $250 if married/Reg
      "form-5805.1.part2.line_4": 82971,
      // Line 5 . Enter the tax shown on your 2024 tax return. See instructions. (110% (1.10) of th
      "form-5805.1.part2.line_5": 177112,
      // Line 6 . Required annual payment. Enter the smaller of line 2 or line 5 . (If your Califor
      "form-5805.1.part2.line_6": 177112,
      // Line 13 . Penalty. Subtract line 12 from line 11 . Enter the result here and on Form 540,
      "form-5805.1.part2.line_13": 2552,
      // Part 3. Line 1. Enter your California AGI for each period. Form 540NR filers, see instruct
      "form-5805.2.part3.line_1_col_a": 320000,
      // Line 1 . Column (b). 1/1/25 to 5/31/25 .
      "form-5805.2.part3.line_1_col_b": 570000,
      // Line 1 . Column (c). 1/1/25 to 8/31/25 .
      "form-5805.2.part3.line_1_col_c": 690000,
      // Line 1 . Column (d). 1/1/25 to 12/31/25 .
      "form-5805.2.part3.line_1_col_d": 1750000,
      // Line 3 . Annualized income. Multiply line 1 by line 2 . Column (a). 1/1/25 to 3/31/25 .
      "form-5805.2.part3.line_3_col_a": 1280000,
      // Line 3 . Column (b). 1/1/25 to 5/31/25 .
      "form-5805.2.part3.line_3_col_b": 1368000,
      // Line 3 . Column (c). 1/1/25 to 8/31/25 .
      "form-5805.2.part3.line_3_col_c": 1035000,
      // Line 3 . Column (d). 1/1/25 to 12/31/25 .
      "form-5805.2.part3.line_3_col_d": 1750000,
      // Line 4 . Enter your itemized deductions for the period shown in each column. If you do not
      "form-5805.2.part3.line_4_col_a": 9500,
      // Line 4 . Column (b). 1/1/25 to 5/31/25 .
      "form-5805.2.part3.line_4_col_b": 18500,
      // Line 4 . Column (c). 1/1/25 to 8/31/25 .
      "form-5805.2.part3.line_4_col_c": 28000,
      // Line 4 . Column (d). 1/1/25 to 12/31/25 .
      "form-5805.2.part3.line_4_col_d": 60000,
      // Line 6 . Annualized itemized deductions. Multiply line 4 by line 5 . See instructions. Col
      "form-5805.2.part3.line_6_col_a": 7600,
      // Line 6 . Column (b). 1/1/25 to 5/31/25 .
      "form-5805.2.part3.line_6_col_b": 8880,
      // Line 6 . Column (c). 1/1/25 to 8/31/25 .
      "form-5805.2.part3.line_6_col_c": 8400,
      // Line 6 . Column (d). 1/1/25 to 12/31/25 .
      "form-5805.2.part3.line_6_col_d": 12000,
      // Line 7 . Enter your standard deduction from your 2025 Form 540 or Form 540NR, line 18 . En
      "form-5805.2.part3.line_7_col_a": 5706,
      // Line 7 . Column (b). 1/1/25 to 5/31/25 .
      "form-5805.2.part3.line_7_col_b": 5706,
      // Line 7 . Column (c). 1/1/25 to 8/31/25 .
      "form-5805.2.part3.line_7_col_c": 5706,
      // Line 7 . Column (d). 1/1/25 to 12/31/25 .
      "form-5805.2.part3.line_7_col_d": 5706,
      // Line 8 . Enter line 6 or line 7, whichever is larger. Column (a). 1/1/25 to 3/31/25 .
      "form-5805.2.part3.line_8_col_a": 7600,
      // Line 8 . Column (b). 1/1/25 to 5/31/25 .
      "form-5805.2.part3.line_8_col_b": 8880,
      // Line 8 . Column (c). 1/1/25 to 8/31/25 .
      "form-5805.2.part3.line_8_col_c": 8400,
      // Line 8 . Column (d). 1/1/25 to 12/31/25 .
      "form-5805.2.part3.line_8_col_d": 12000,
      // Line 9 . Subtract line 8 from line 3 . Column (a). 1/1/25 to 3/31/25 .
      "form-5805.2.part3.line_9_col_a": 1272400,
      // Line 9 . Column (b). 1/1/25 to 5/31/25 .
      "form-5805.2.part3.line_9_col_b": 1359120,
      // Line 9 . Column (c). 1/1/25 to 8/31/25 .
      "form-5805.2.part3.line_9_col_c": 1026600,
      // Line 9 . Column (d). 1/1/25 to 12/31/25 .
      "form-5805.2.part3.line_9_col_d": 1738000,
      // Line 10 . Figure the tax on the amount in each column of line 9 using the tax table or the
      "form-5805.2.part3.line_10_col_a": 137342,
      // Line 10 . Column (b). 1/1/25 to 5/31/25 .
      "form-5805.2.part3.line_10_col_b": 148008,
      // Line 10 . Column (c). 1/1/25 to 8/31/25 .
      "form-5805.2.part3.line_10_col_c": 107108,
      // Line 10 . Column (d). 1/1/25 to 12/31/25 .
      "form-5805.2.part3.line_10_col_d": 194611,
      // Line 12 . Subtract line 11 from line 10 . Form 540NR filers, complete Worksheet One on pag
      "form-5805.2.part3.line_12_col_a": 137342,
      // Line 12 . Column (b). 1/1/25 to 5/31/25 .
      "form-5805.2.part3.line_12_col_b": 148008,
      // Line 12 . Column (c). 1/1/25 to 8/31/25 .
      "form-5805.2.part3.line_12_col_c": 107108,
      // Line 12 . Column (d). 1/1/25 to 12/31/25 .
      "form-5805.2.part3.line_12_col_d": 194611,
      // Line 13 . Column (c). 1/1/25 to 8/31/25 .
      "form-5805.2.part3.line_13_col_c": 5200,
      // Line 13 . Column (d). 1/1/25 to 12/31/25 .
      "form-5805.2.part3.line_13_col_d": 5200,
      // Part 3. Line 14 a. Subtract line 13 from line 12 . If zero or less, enter 0 . Column (a).
      "form-5805.3.part3.line_14a_col_a": 137342,
      // Line 14 a. Column (b). 1/1/25 to 5/31/25 .
      "form-5805.3.part3.line_14a_col_b": 148008,
      // Line 14 a. Column (c). 1/1/25 to 8/31/25 .
      "form-5805.3.part3.line_14a_col_c": 101908,
      // Line 14 a. Column (d). 1/1/25 to 12/31/25 .
      "form-5805.3.part3.line_14a_col_d": 189411,
      // Line 14 b. Enter the alternative minimum tax and behavioral health tax. See instructions.
      "form-5805.3.part3.line_14b_col_a": 2724,
      // Line 14 b. Column (b). 1/1/25 to 5/31/25 .
      "form-5805.3.part3.line_14b_col_b": 3591,
      // Line 14 b. Column (c). 1/1/25 to 8/31/25 .
      "form-5805.3.part3.line_14b_col_c": 266,
      // Line 14 b. Column (d). 1/1/25 to 12/31/25 .
      "form-5805.3.part3.line_14b_col_d": 7380,
      // Line 14 c. Add line 14 a and line 14 b. Column (a). 1/1/25 to 3/31/25 .
      "form-5805.3.part3.line_14c_col_a": 140066,
      // Line 14 c. Column (b). 1/1/25 to 5/31/25 .
      "form-5805.3.part3.line_14c_col_b": 151599,
      // Line 14 c. Column (c). 1/1/25 to 8/31/25 .
      "form-5805.3.part3.line_14c_col_c": 102174,
      // Line 14 c. Column (d). 1/1/25 to 12/31/25 .
      "form-5805.3.part3.line_14c_col_d": 196791,
      // Line 16 . Multiply line 14c by line 15 . Column (a). 1/1/25 to 3/31/25 .
      "form-5805.3.part3.line_16_col_a": 37818,
      // Line 16 . Column (b). 1/1/25 to 5/31/25 .
      "form-5805.3.part3.line_16_col_b": 95507,
      // Line 16 . Column (c). 1/1/25 to 8/31/25 .
      "form-5805.3.part3.line_16_col_c": 64370,
      // Line 16 . Column (d). 1/1/25 to 12/31/25 .
      "form-5805.3.part3.line_16_col_d": 177112,
      // Line 17 . Enter the combined amounts shown on line 23 from all preceding columns. Column (
      "form-5805.3.part3.line_17_col_b": 37818,
      // Line 17 . Column (c). 1/1/25 to 8/31/25 .
      "form-5805.3.part3.line_17_col_c": 95507,
      // Line 17 . Column (d). 1/1/25 to 12/31/25 .
      "form-5805.3.part3.line_17_col_d": 95507,
      // Line 18 . Subtract line 17 from line 16 . If zero or less, enter 0 . Column (a). 1/1/25 to
      "form-5805.3.part3.line_18_col_a": 37818,
      // Line 18 . Column (b). 1/1/25 to 5/31/25 .
      "form-5805.3.part3.line_18_col_b": 57689,
      // Line 18 . Column (d). 1/1/25 to 12/31/25 .
      "form-5805.3.part3.line_18_col_d": 81605,
      // Line 19 . Enter 30% of the amount shown on form FTB 5805, Part Two, line 6 in columns (a &
      "form-5805.3.part3.line_19_col_a": 53134,
      // Line 19 . Column (b). 1/1/25 to 5/31/25 .
      "form-5805.3.part3.line_19_col_b": 70845,
      // Line 19 . Column (d). 1/1/25 to 12/31/25 .
      "form-5805.3.part3.line_19_col_d": 53134,
      // Line 20 . Enter the amount from line 22 from the preceding column. Column (b). 1/1/25 to 5
      "form-5805.3.part3.line_20_col_b": 15316,
      // Line 20 . Column (c). 1/1/25 to 8/31/25 .
      "form-5805.3.part3.line_20_col_c": 28472,
      // Line 20 . Column (d). 1/1/25 to 12/31/25 .
      "form-5805.3.part3.line_20_col_d": 28472,
      // Line 21 . Add line 19 and line 20 . Column (a). 1/1/25 to 3/31/25 .
      "form-5805.3.part3.line_21_col_a": 53134,
      // Line 21 . Column (b). 1/1/25 to 5/31/25 .
      "form-5805.3.part3.line_21_col_b": 86161,
      // Line 21 . Column (c). 1/1/25 to 8/31/25 .
      "form-5805.3.part3.line_21_col_c": 28472,
      // Line 21 . Column (d). 1/1/25 to 12/31/25 .
      "form-5805.3.part3.line_21_col_d": 81606,
      // Line 22 . Subtract line 18 from line 21 . If zero or less, enter 0 . Column (a). 1/1/25 to
      "form-5805.3.part3.line_22_col_a": 15316,
      // Line 22 . Column (b). 1/1/25 to 5/31/25 .
      "form-5805.3.part3.line_22_col_b": 28472,
      // Line 22 . Column (c). 1/1/25 to 8/31/25 .
      "form-5805.3.part3.line_22_col_c": 28472,
      // Line 22 . Column (d). 1/1/25 to 12/31/25 .
      "form-5805.3.part3.line_22_col_d": 1,
      // Line 23 . Enter line 18 or line 21, whichever is less, for each column. Transfer these amo
      "form-5805.3.part3.line_23_col_a": 37818,
      // Line 23 . Column (b). 1/1/25 to 5/31/25 .
      "form-5805.3.part3.line_23_col_b": 57689,
      // Line 23 . Column (d). 1/1/25 to 12/31/25 .
      "form-5805.3.part3.line_23_col_d": 81605,
      /*
       * Verified zeros (README hand check): exemption credits phased out, no credit
       * before July, no installment in column (c).
       */
      "form-5805.2.part3.line_11_col_a": 0,
      "form-5805.2.part3.line_11_col_b": 0,
      "form-5805.2.part3.line_11_col_c": 0,
      "form-5805.2.part3.line_11_col_d": 0,
      "form-5805.2.part3.line_13_col_a": 0,
      "form-5805.2.part3.line_13_col_b": 0,
      "form-5805.3.part3.line_18_col_c": 0,
      "form-5805.3.part3.line_19_col_c": 0,
      "form-5805.3.part3.line_23_col_c": 0,
    },
    renderedText: {
      "form-5805.0.header.name": "Karldin Ostervald",
      "form-5805.0.part1.line_1_explanation_1":
        "A wildfire evacuation order closed my home from June 2 to June 19, 2025, and my records burned, so my June 15",
      "form-5805.0.part1.line_1_explanation_2":
        "payment was late. I ask that $150 of the penalty be waived.",
    },
    // Part I questions 1, 2 and 3 are "Yes".
    renderedChecked: [
      "form-5805.0.part1.line_1_waiver_requested",
      "form-5805.0.part1.line_2_annualized_income_method",
      "form-5805.0.part1.line_3_uneven_withholding",
    ],
  },
};

export function karldinExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
