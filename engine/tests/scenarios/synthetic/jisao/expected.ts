/*
 * jisao — LOCKED expected values, drafted from the engine's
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
  "schedule-b": {
    engineFields: {
      // Line 1 — Amount (row 1)
      "schedule-b.0.line.1_amount_1": 1250,
      // Line 1 — Amount (row 2)
      "schedule-b.0.line.1_amount_2": 1800,
      // Line 2 — Add the amounts on line 1
      "schedule-b.0.line.2_total_interest": 3050,
      // Line 4 — Subtract line 3 from line 2. Enter the result here and on Form 1040 or 1040-SR, l
      "schedule-b.0.line.4_taxable_interest": 3050,
    },
  },
  "schedule-1": {
    engineFields: {
      // Line 8b — Gambling
      "schedule-1.0.line.8b": 2000,
      // Line 9 — Total other income. Add lines 8a through 8z
      "schedule-1.0.line.9": 2000,
      // Line 10 — Combine lines 1 through 7 and 9. This is your additional income
      "schedule-1.0.line.10": 2000,
    },
  },
  "form-8889": {
    engineFields: {
      // Line 3 — Annual HSA contribution limit
      "form-8889.0.line.3_annual_hsa_contribution_limit": 4300,
      // Line 5 — Subtract line 4 from line 3
      "form-8889.0.line.5_subtract_line4_from_line3": 4300,
      // Line 6 — Amount from line 5 (adjusted for separate HSAs with family coverage)
      "form-8889.0.line.6_adjusted_limit_separate_hsa": 4300,
      // Line 8 — Add lines 6 and 7
      "form-8889.0.line.8_add_lines_6_and_7": 4300,
      // Line 9 — Employer contributions made to your HSAs for 2025
      "form-8889.0.line.9_employer_contributions": 1500,
      // Line 11 — Add lines 9 and 10
      "form-8889.0.line.11_add_lines_9_and_10": 1500,
      // Line 12 — Subtract line 11 from line 8. If zero or less, enter -0-
      "form-8889.0.line.12_subtract_line11_from_line8": 2800,
      // Line 14a — Total distributions you received in 2025 from all HSAs
      "form-8889.0.line.14a_total_distributions": 2400,
      // Line 14c — Subtract line 14b from line 14a
      "form-8889.0.line.14c_subtract_14b_from_14a": 2400,
      // Line 15 — Qualified medical expenses paid using HSA distributions
      "form-8889.0.line.15_qualified_medical_expenses": 2400,
    },
  },
  "schedule-a": {
    engineFields: {
      // Line 1 — Medical and dental expenses (see instructions)
      "schedule-a.0.line.1_medical_dental_expenses": 14000,
      // Line 2 — Enter amount from Form 1040 or 1040-SR, line 11b
      "schedule-a.0.line.2_agi_from_1040": 173050,
      // Line 3 — Multiply line 2 by 7.5% (0.075)
      "schedule-a.0.line.3_agi_multiplied": 12979,
      // Line 4 — Subtract line 3 from line 1. If line 3 is more than line 1, enter -0-
      "schedule-a.0.line.4_net_medical_dental": 1021,
      // Line 5a — State and local income taxes or general sales taxes
      "schedule-a.0.line.5a_state_local_income_or_sales_tax": 13816,
      // Line 5b — State and local real estate taxes (see instructions)
      "schedule-a.0.line.5b_real_estate_taxes": 8400,
      // Line 5d — Add lines 5a through 5c
      "schedule-a.0.line.5d_total_state_local_taxes": 22216,
      // Line 5e — Enter the smaller of line 5d or $40,000 ($20,000 if married filing separately)
      "schedule-a.0.line.5e_salt_cap": 22216,
      // Line 6 — Other taxes. List type and amount (amount field)
      "schedule-a.0.line.6_other_taxes_amount": 350,
      // Line 7 — Add lines 5e and 6
      "schedule-a.0.line.7_total_taxes": 22566,
      // Line 8a — Home mortgage interest and points reported to you on Form 1098
      "schedule-a.0.line.8a_mortgage_interest_form1098": 16200,
      // Line 8e — Add lines 8a through 8c
      "schedule-a.0.line.8e_total_mortgage_interest_points": 16200,
      // Line 10 — Add lines 8e and 9
      "schedule-a.0.line.10_total_interest": 16200,
      // Line 11 — Gifts by cash or check
      "schedule-a.0.line.11_gifts_cash_check": 3500,
      // Line 13 — Carryover from prior year
      "schedule-a.0.line.13_gifts_carryover": 1000,
      // Line 14 — Add lines 11 through 13
      "schedule-a.0.line.14_total_gifts": 4500,
      // Line 16 — Other itemized deductions. List type and amount (amount field)
      "schedule-a.0.line.16_other_itemized_deductions_amount": 800,
      // Line 17 — Total Itemized Deductions. Add the amounts in the far right column for lines 4 t
      "schedule-a.0.line.17_total_itemized_deductions": 45087,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 168000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 168000,
      // Line 2a — Tax-exempt interest
      "form-1040.line.2a": 900,
      // Line 2b — Taxable interest
      "form-1040.line.2b": 3050,
      // Line 8 — Additional income from Schedule 1, line 10
      "form-1040.line.8": 2000,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 173050,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 173050,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 173050,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 45087,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 45087,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 127963,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 23558,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 23558,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 23558,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 23558,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 29800,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 29800,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 29800,
      // Line 34 — If line 33 is more than line 24, the amount you overpaid
      "form-1040.line.34": 6242,
      // Line 35a — Amount of line 34 you want refunded to you
      "form-1040.line.35a": 6242,
    },
  },
  "schedule-ca": {
    engineFields: {
      // Part One. Income Adjustment Schedule. Section A. Income from federal Form 1040 or 1040-SR.
      "schedule-ca.0.line.1a_federal": 168000,
      // Line 1h. Column C. Additions: the employer HSA contribution (W-2 box 12 code W).
      "schedule-ca.0.line.1h_additions": 1500,
      // Line 1z. Add line 1a through line 1i. Column A. Federal Amounts.
      "schedule-ca.0.line.1z_federal": 168000,
      // Line 1z. Column C. Additions.
      "schedule-ca.0.line.1z_additions": 1500,
      // Line 2. Taxable interest. Line 2 a.
      "schedule-ca.0.line.2a_federal": 900,
      // Line 2. Taxable interest. Line 2b. Column A. Federal Amounts.
      "schedule-ca.0.line.2b_federal": 3050,
      // Line 2b. Column B. Subtractions.
      "schedule-ca.0.line.2b_subtractions": 1800,
      // Line 2b. Column C. Additions.
      "schedule-ca.0.line.2b_additions": 600,
      // Line 2a. Column C. Additions.
      "schedule-ca.0.line.b2a_additions": 12000,
      // Line 8b. Gambling. Column A. Federal Amounts.
      "schedule-ca.1.line.b8b_federal": 2000,
      // Line 8b. Gambling. Column B. Subtractions.
      "schedule-ca.1.line.b8b_subtractions": 1500,
      // Line 9 a. Total other income. Add line 8a through line 8z. Column A. Federal Amounts.
      "schedule-ca.2.line.b9a_federal": 2000,
      // Line 9 a. Column B. Subtractions.
      "schedule-ca.2.line.b9a_subtractions": 1500,
      // Line 10. Total. Add Section A, line 1z through line 7a, and Section B, line 1 through line
      "schedule-ca.2.line.b10_federal": 173050,
      // Line 10. Column B. Subtractions.
      "schedule-ca.2.line.b10_subtractions": 3300,
      // Line 10. Column C. Additions.
      "schedule-ca.2.line.b10_additions": 14100,
      // Line 27. Total. Subtract line 26 from line 10 in columns A, B, and C. See instructions. Co
      "schedule-ca.3.line.c27_federal": 173050,
      // Line 27. Column B. Subtractions.
      "schedule-ca.3.line.c27_subtractions": 3300,
      // Line 27. Column C. Additions.
      "schedule-ca.3.line.c27_additions": 14100,
      // Medical and Dental Expenses. Line 1. Medical and dental expenses
      "schedule-ca.4.page2.medical_dental_expenses": 14000,
      // Line 2. Enter amount from federal Form 1040 or 1040-SR, line 11b.
      "schedule-ca.4.page2.medical_agi_line11b": 173050,
      // Line 3. Multiply line 2 by 7.5% (0.075).
      "schedule-ca.4.page2.medical_agi_threshold": 12979,
      // Line 4. Subtract line 3 from line 1. If line 3 is more than line 1, enter 0. Column A. Fed
      "schedule-ca.4.page2.medical_line4_federal": 1021,
      // Line 4. Column C. Additions.
      "schedule-ca.4.page2.medical_line4_additions": 2400,
      // Taxes You Paid. Line 5a. State and local income tax or general sales taxes. Column A. Fede
      "schedule-ca.4.page2.taxes_5a_federal": 13816,
      // Line 5a. Column B. Subtractions.
      "schedule-ca.4.page2.taxes_5a_subtractions": 13816,
      // Line 5b. State and local real estate taxes. Column A. Federal Amounts.
      "schedule-ca.4.page2.taxes_5b_federal": 8400,
      // Line 5d. Add line 5a through line 5c. Column A. Federal Amounts.
      "schedule-ca.4.page2.taxes_5d_federal": 22216,
      // Line 5e. Enter the smaller of line 5d or $40,000 ($20,000 if married filing separately) in
      "schedule-ca.4.page2.taxes_5e_federal": 22216,
      // Line 5e. Column B. Subtractions.
      "schedule-ca.4.page2.taxes_5e_subtractions": 13816,
      // Line 6. Other taxes. Enter amount. Column A. Federal Amounts.
      "schedule-ca.4.page2.taxes_6_federal": 350,
      // Line 6. Column B. Subtractions.
      "schedule-ca.4.page2.taxes_6_subtractions": 350,
      // Line 6. Column C. Additions.
      "schedule-ca.4.page2.taxes_6_additions": 1100,
      // Line 7. Add line 5e and line 6. Column A. Federal Amounts.
      "schedule-ca.4.page2.taxes_7_federal": 22566,
      // Line 7. Column B. Subtractions.
      "schedule-ca.4.page2.taxes_7_subtractions": 14166,
      // Line 7. Column C. Additions.
      "schedule-ca.4.page2.taxes_7_additions": 1100,
      // Interest You Paid. Line 8a. Home mortgage interest and points reported to you on federal F
      "schedule-ca.4.page2.interest_8a_federal": 16200,
      // Line 8e. Add line 8a through line 8c. Column A. Federal Amounts.
      "schedule-ca.4.page2.interest_8e_federal": 16200,
      // Line 10. Add line 8 e and line 9. Column A. Federal Amounts.
      "schedule-ca.4.page2.interest_10_federal": 16200,
      // Gifts to Charity. Line 11. Gifts by cash or check. Column A. Federal Amounts.
      "schedule-ca.5.page2.charity_11_federal": 3500,
      // Line 13. Carryover from prior year. Column A. Federal Amounts.
      "schedule-ca.5.page2.charity_13_federal": 1000,
      // Line 13. Column C. Additions.
      "schedule-ca.5.page2.charity_13_additions": 400,
      // Line 14. Add line 11 through line 13. Column A. Federal Amounts.
      "schedule-ca.5.page2.charity_14_federal": 4500,
      // Line 14. Column C. Additions.
      "schedule-ca.5.page2.charity_14_additions": 400,
      // Other Itemized Deductions. Line 16. Other—from list in federal instructions. Column A. Fed
      "schedule-ca.5.page2.other_deductions_16_federal": 800,
      // Line 16. Column B. Subtractions.
      "schedule-ca.5.page2.other_deductions_16_subtractions": 300,
      // Line 17. Add lines 4, 7, 10, 14, 15, and 16 in columns A, B, and C. Column A. Federal Amou
      "schedule-ca.5.page2.total_itemized_17_federal": 45087,
      // Line 17. Column B. Subtractions.
      "schedule-ca.5.page2.total_itemized_17_subtractions": 14466,
      // Line 17. Column C. Additions.
      "schedule-ca.5.page2.total_itemized_17_additions": 3900,
      // Line 18. Total. Combine line 17 column A less column B plus column C.
      "schedule-ca.5.page2.total_itemized_18_combined": 34521,
      // Job Expenses and Certain Miscellaneous Deductions. Line 19. Unreimbursed employee expenses
      "schedule-ca.5.page2.job_expenses_19": 2600,
      // Line 20. Tax preparation fees.
      "schedule-ca.5.page2.job_expenses_20": 450,
      // Line 21. Other expenses: investment, safe deposit box, etcetera. Enter amount.
      "schedule-ca.5.page2.job_expenses_21_amount": 1200,
      // Line 22. Add line 19 through line 21.
      "schedule-ca.5.page2.job_expenses_22_total": 4250,
      // Line 23. Enter amount from federal Form 1040 or 1040-SR, line 11b .
      "schedule-ca.5.page2.job_expenses_23_agi": 173050,
      // Line 24. Multiply line 23 by 2% (0.02). If less than zero, enter 0.
      "schedule-ca.5.page2.job_expenses_24_threshold": 3461,
      // Line 25. Subtract line 24 from line 22. If line 24 is more than line 22, enter 0.
      "schedule-ca.5.page2.job_expenses_25_net": 789,
      // Line 26. Total Itemized Deductions. Add line 18 and line 25.
      "schedule-ca.5.page2.total_itemized_26": 35310,
      // Line 27. Other adjustments. See instructions. Enter amount.
      "schedule-ca.5.page2.other_adjustments_27_amount": 380,
      // Line 28. Combine line 26 and line 27.
      "schedule-ca.5.page2.total_itemized_28": 35690,
      // Line 29. Is your federal adjusted gross income (Form 540, line 13) more than the amount sh
      "schedule-ca.5.page2.total_itemized_29": 35690,
      // Line 30. Enter the larger of the amount on line 29 or your standard deduction shown below:
      "schedule-ca.5.page2.total_itemized_30_standard_or_itemized": 35690,
    },
  },
  "schedule-p": {
    engineFields: {
      // Line 2 . Medical and dental expenses. Enter the smaller of federal Schedule A (Form 1040),
      "schedule-p.0.line.2_medical_dental_expenses": 1021,
      // Line 3 . Personal property taxes and real property taxes. See instructions.
      "schedule-p.0.line.3_personal_real_property_taxes": 9500,
      // Line 5 . Miscellaneous itemized deductions. See instructions.
      "schedule-p.0.line.5_miscellaneous_itemized_deductions": 789,
      // Line 14 . Total Adjustments and Preferences. Combine line 1 through line 13 .
      "schedule-p.0.line.14_total_adjustments_preferences": 11310,
      // Line 15 . Enter taxable income from Form 540, line 19 . See instructions.
      "schedule-p.0.line.15_taxable_income": 148160,
      // Line 19 . Combine line 14 through line 18 .
      "schedule-p.1.line.19_combine_lines_14_through_18": 159470,
      // Line 21 . Alternative Minimum Taxable Income. Subtract line 20 from line 19 (if married/Re
      "schedule-p.1.line.21_alternative_minimum_taxable_income": 159470,
      // Part 2 . Line 22 . Exemption Amount. (If this schedule is for a certain child under age 24
      "schedule-p.1.line.22_exemption_amount": 92749,
      // Line 23 . Subtract line 22 from line 21 . If zero or less, enter 0 . See instructions.
      "schedule-p.1.line.23_amti_less_exemption": 66721,
      // Line 24 . Tentative Minimum Tax. Multiply line 23 by 7.0% (.07)
      "schedule-p.1.line.24_tentative_minimum_tax": 4670,
      // Line 25 . Regular tax before credits from Form 540, line 31 .
      "schedule-p.1.line.25_regular_tax_before_credits": 10218,
      // Part 3 . Line 1 . Enter the amount from Form 540, line 35 .
      "schedule-p.1.part3.1_tax_from_form_540_line_35": 10065,
      // Line 2 . Enter the tentative minimum tax from Part 2, line 24 .
      "schedule-p.1.part3.2_tentative_minimum_tax": 4670,
      // Section A. Line 3 . Subtract line 2 from line 1 . If zero or less enter 0 and see instruct
      "schedule-p.1.part3.3_excess_tax_offset_by_credits_col_c": 5395,
      // Section B. Line 11 . If Part 3, line 3 is zero, enter the amount from line 1 . If line 3 i
      "schedule-p.2.part3.11_tax_balance_col_c": 10065,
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
      "form-540.line.12_state_wages": 168000,
      // Line 13. Enter federal adjusted gross income (A G I) from federal Form 1040 or 1040-SR, li
      "form-540.line.13_federal_agi": 173050,
      // Line 14. California adjustments – subtractions. Enter the amount from Schedule CA (540), P
      "form-540.line.14_ca_adjustments_subtractions": 3300,
      // Line 15. Subtract line 14 from line 13. If less than zero, enter the result in parentheses
      "form-540.line.15_ca_agi_before_additions": 169750,
      // Line 16. California adjustments – additions. Enter the amount from Schedule CA (540), Part
      "form-540.line.16_ca_adjustments_additions": 14100,
      // Line 17. California adjusted gross income. Combine line 15 and line 16.
      "form-540.line.17_ca_agi": 183850,
      // Line 18. Enter the larger of your California itemized deductions from Schedule CA (540), P
      "form-540.line.18_deductions": 35690,
      // Line 19. Subtract line 18 from line 17. This is your taxable income. If less than zero, en
      "form-540.line.19_taxable_income": 148160,
      // Line 31. Tax amount.
      "form-540.line.31_tax_amount": 10218,
      // Line 32. Exemption credits. Enter the amount from line 11. If your federal adjusted gross
      "form-540.line.32_exemption_credits": 153,
      // Line 33. Subtract line 32 from line 31. If less than zero, enter 0.
      "form-540.line.33_tax_after_exemption_credits": 10065,
      // Line 35. Add line 33 and line 34.
      "form-540.line.35_total_tax_after_credits": 10065,
      // Line 48. Subtract line 47 from line 35. If less than zero, enter 0.
      "form-540.line.48_tax_after_credits": 10065,
      // Line 64. Add line 48, line 61, line 62, and line 63. This is your total tax.
      "form-540.line.64_total_tax": 10065,
      // Payments. Line 71. California income tax withheld. See instructions.
      "form-540.line.71_ca_income_tax_withheld": 11800,
      // Line 78. Add line 71 through line 77. These are your total payments. See instructions.
      "form-540.line.78_total_payments": 11800,
      // Overpaid Tax or Tax Due. Line 93 Payments balance. If line 78 is more than line 91, subtra
      "form-540.line.93_payments_balance": 11800,
      // Line 95. Payments after Individual Shared Responsibility penalty. If line 93 is more than
      "form-540.line.95_payments_after_isr_penalty": 11800,
      // Line 97. Overpaid tax. If line 95 is more than line 64, subtract line 64 from line 95.
      "form-540.line.97_overpaid_tax": 1735,
      // Line 99. Overpaid tax available this year. Subtract line 98 from line 97.
      "form-540.line.99_overpaid_tax_available": 1735,
      // Refund and Direct Deposit. Line 115. Refund or no amount due. Subtract the sum of line 110
      "form-540.line.115_refund_or_no_amount_due": 1735,
    },
  },
};

export function jisaoExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
