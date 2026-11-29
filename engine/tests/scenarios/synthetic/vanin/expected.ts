/*
 * vanin — LOCKED expected values, drafted from the engine's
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
  "schedule-c": {
    engineFields: {
      // Line 1 — Gross receipts or sales
      "schedule-c.0.line.1": 1300000,
      // Line 3 — Subtract line 2 from line 1
      "schedule-c.0.line.3": 1300000,
      // Line 5 — Gross profit. Subtract line 4 from line 3
      "schedule-c.0.line.5": 1300000,
      // Line 7 — Gross income. Add lines 5 and 6
      "schedule-c.0.line.7": 1300000,
      // Line 20b — Rent or lease: Other business property
      "schedule-c.0.line.20b": 96000,
      // Line 22 — Supplies (not included in Part III)
      "schedule-c.0.line.22": 280000,
      // Line 23 — Taxes and licenses
      "schedule-c.0.line.23": 60000,
      // Line 15 — Insurance (other than health)
      "schedule-c.0.line.15": 30000,
      // Line 25 — Utilities
      "schedule-c.0.line.25": 40000,
      // Line 26 — Wages (less employment credits)
      "schedule-c.0.line.26": 620000,
      // Line 28 — Total expenses before expenses for business use of home. Add lines 8 through 27b
      "schedule-c.0.line.28": 1126000,
      // Line 29 — Tentative profit or (loss). Subtract line 28 from line 7
      "schedule-c.0.line.29": 174000,
      // Line 31 — Net profit or (loss). Subtract line 30 from line 29
      "schedule-c.0.line.31": 174000,
    },
  },
  "schedule-se": {
    engineFields: {
      // Line 2 — Net profit or (loss) from Schedule C, line 31; and Schedule K-1 (Form 1065), box
      "schedule-se.0.line.2": 174000,
      // Line 3 — Combine lines 1a, 1b, and 2
      "schedule-se.0.line.3": 174000,
      // Line 4a — If line 3 is more than zero, multiply line 3 by 92.35% (0.9235). Otherwise, ente
      "schedule-se.0.line.4a": 160689,
      // Line 4c — Combine lines 4a and 4b. If less than $400, stop; you don't owe self-employment
      "schedule-se.0.line.4c": 160689,
      // Line 6 — Add lines 4c and 5b
      "schedule-se.0.line.6": 160689,
      // Line 9 — Subtract line 8d from line 7. If zero or less, enter -0-
      "schedule-se.0.line.9": 176100,
      // Line 10 — Multiply the smaller of line 6 or line 9 by 12.4% (0.124)
      "schedule-se.0.line.10": 19925,
      // Line 11 — Multiply line 6 by 2.9% (0.029)
      "schedule-se.0.line.11": 4660,
      // Line 12 — Self-employment tax. Add lines 10 and 11
      "schedule-se.0.line.12": 24585,
      // Line 13 — Deduction for one-half of self-employment tax. Multiply line 12 by 50% (0.50)
      "schedule-se.0.line.13": 12293,
    },
  },
  "schedule-1": {
    engineFields: {
      // Line 3 — Business income or (loss). Attach Schedule C
      "schedule-1.0.line.3": 174000,
      // Line 10 — Combine lines 1 through 7 and 9. This is your additional income
      "schedule-1.0.line.10": 174000,
      // Line 15 — Deductible part of self-employment tax (attach Schedule SE)
      "schedule-1.1.line.15": 12293,
      // Line 26 — Adjustments to income. Add lines 11 through 23 and 25
      "schedule-1.1.line.26": 12293,
    },
  },
  "schedule-2": {
    engineFields: {
      // Line 4 — Self-employment tax. Attach Schedule SE
      "schedule-2.0.line.4_self_employment_tax": 24585,
      // Line 21 — Add lines 4, 7 through 16, 18, and 19. Total other taxes. Enter here and on Form
      "schedule-2.1.line.21_total_other_taxes": 24585,
    },
  },
  "form-8995": {
    engineFields: {
      // Line 1i — (c) Qualified business income or (loss)
      "form-8995.0.line.1i_c": 161707,
      // Line 2 — Total qualified business income or (loss). Combine lines 1i through 1v, column (c
      "form-8995.0.line.2": 161707,
      // Line 4 — Total qualified business income. Combine lines 2 and 3. If zero or less, enter -0
      "form-8995.0.line.4": 161707,
      // Line 5 — Qualified business income component. Multiply line 4 by 20% (0.20)
      "form-8995.0.line.5": 32341,
      // Line 10 — Qualified business income deduction before the income limitation. Add lines 5 an
      "form-8995.0.line.10": 32341,
      // Line 11 — Taxable income before qualified business income deduction
      "form-8995.0.line.11": 145957,
      // Line 13 — Subtract line 12 from line 11. If zero or less, enter -0-
      "form-8995.0.line.13": 145957,
      // Line 14 — Income limitation. Multiply line 13 by 20% (0.20)
      "form-8995.0.line.14": 29191,
      // Line 15 — Qualified business income deduction. Enter the smaller of line 10 or line 14
      "form-8995.0.line.15": 29191,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 8 — Additional income from Schedule 1, line 10
      "form-1040.line.8": 174000,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 174000,
      // Line 10 — Adjustments to income from Schedule 1, line 26
      "form-1040.line.10": 12293,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 161707,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 161707,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 13a — Qualified business income deduction from Form 8995 or Form 8995-A
      "form-1040.line.13a": 29191,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 44941,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 116766,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 20871,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 20871,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 20871,
      // Line 23 — Other taxes, including self-employment tax, from Schedule 2, line 21
      "form-1040.line.23": 24585,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 45456,
      // Line 26 — 2025 estimated tax payments and amount applied from 2024 return
      "form-1040.line.26": 48000,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 48000,
      // Line 34 — If line 33 is more than line 24, the amount you overpaid
      "form-1040.line.34": 2544,
      // Line 35a — Amount of line 34 you want refunded to you
      "form-1040.line.35a": 2544,
    },
  },
  "schedule-ca": {
    engineFields: {
      // Line 3 . Business income or (loss). See instructions. Column A. Federal Amounts.
      "schedule-ca.0.line.b3_federal": 174000,
      // Line 3 . Column C. Additions.
      "schedule-ca.0.line.b3_additions": 30000,
      // Line 5. Column C. Additions.
      "schedule-ca.0.line.b5_additions": 1251,
      // Line 10. Total. Add Section A, line 1z through line 7a, and Section B, line 1 through line
      "schedule-ca.2.line.b10_federal": 174000,
      // Line 10. Column C. Additions.
      "schedule-ca.2.line.b10_additions": 31251,
      // Line 15. Deductible part of self-employment tax. See instructions. Column A. Federal Amoun
      "schedule-ca.2.line.c15_federal": 12293,
      // Line 26. Add line 11 through line 23 and line 25 in columns A, B, and C. See instructions.
      "schedule-ca.3.line.c26_federal": 12293,
      // Line 27. Total. Subtract line 26 from line 10 in columns A, B, and C. See instructions. Co
      "schedule-ca.3.line.c27_federal": 161707,
      // Line 27. Column C. Additions.
      "schedule-ca.3.line.c27_additions": 31251,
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
      "schedule-p.0.line.15_taxable_income": 187252,
      // Line 19 . Combine line 14 through line 18 .
      "schedule-p.1.line.19_combine_lines_14_through_18": 192958,
      // Line 21 . Alternative Minimum Taxable Income. Subtract line 20 from line 19 (if married/Re
      "schedule-p.1.line.21_alternative_minimum_taxable_income": 192958,
      // Part 2 . Line 22 . Exemption Amount. (If this schedule is for a certain child under age 24
      "schedule-p.1.line.22_exemption_amount": 92749,
      // Line 23 . Subtract line 22 from line 21 . If zero or less, enter 0 . See instructions.
      "schedule-p.1.line.23_amti_less_exemption": 100209,
      // Line 24 . Tentative Minimum Tax. Multiply line 23 by 7.0% (.07)
      "schedule-p.1.line.24_tentative_minimum_tax": 7015,
      // Line 25 . Regular tax before credits from Form 540, line 31 .
      "schedule-p.1.line.25_regular_tax_before_credits": 13853,
      // Part 3 . Line 1 . Enter the amount from Form 540, line 35 .
      "schedule-p.1.part3.1_tax_from_form_540_line_35": 13700,
      // Line 2 . Enter the tentative minimum tax from Part 2, line 24 .
      "schedule-p.1.part3.2_tentative_minimum_tax": 7015,
      // Section A. Line 3 . Subtract line 2 from line 1 . If zero or less enter 0 and see instruct
      "schedule-p.1.part3.3_excess_tax_offset_by_credits_col_c": 6685,
      // Line 6 . Column A. Credit amount.
      "schedule-p.2.part3.6_credit_amount_col_a": 33251,
      // Line 6 . Column B*. Credit used this year. *If the taxpayer is subject to the business cre
      "schedule-p.2.part3.6_credit_used_col_b": 6685,
      // Line 6 . Column D. Credit carryover.
      "schedule-p.2.part3.6_credit_carryover_col_d": 26566,
      // Section B. Line 11 . If Part 3, line 3 is zero, enter the amount from line 1 . If line 3 i
      "schedule-p.2.part3.11_tax_balance_col_c": 7015,
    },
  },
  "form-3831": {
    engineFields: {
      // Part I, Line 1. Enter the credit amount from Worksheet 1. This credit amount is limited to
      "form-3831.0.line.1_credit_from_worksheet_1": 30000,
      // Line 2. Pass-through credit from Schedule K-1 (100S, 541, 565 or 568). See instructions.
      "form-3831.0.line.2_pass_through_credit_k1": 1251,
      // Line 3. Credit carryover from prior year(s). See Instructions.
      "form-3831.0.line.3_credit_carryover_prior_year": 2000,
      // Line 4. Total available credit. Add line 1 through line 3.
      "form-3831.0.line.4_total_available_credit": 33251,
      // Line 5a. Credit claimed. Enter the amount of the credit claimed on the current year tax re
      "form-3831.0.line.5a_credit_claimed": 6685,
      // Line 6. Credit carryover available for future years. Add lines 5a, 5b, and 5c, subtract th
      "form-3831.0.line.6_credit_carryover_future_years": 26566,
      // Line 1. (b) Actual Hours Worked (in the taxable year) (1).
      "form-3831.2.worksheet1.1_row1_hours_worked_col_b": 2150,
      // Line 1. (c) Amount of Credit (See chart above to determine the amount) (1).
      "form-3831.2.worksheet1.1_row1_credit_amount_col_c": 10000,
      // Line 1. (b) Actual Hours Worked (in the taxable year) (2).
      "form-3831.2.worksheet1.1_row2_hours_worked_col_b": 2000,
      // Line 1. (c) Amount of Credit (See chart above to determine the amount) (2).
      "form-3831.2.worksheet1.1_row2_credit_amount_col_c": 10000,
      // Line 1. (b) Actual Hours Worked (in the taxable year) (3).
      "form-3831.2.worksheet1.1_row3_hours_worked_col_b": 1620,
      // Line 1. (c) Amount of Credit (See chart above to determine the amount) (3).
      "form-3831.2.worksheet1.1_row3_credit_amount_col_c": 7500,
      // Line 1. (b) Actual Hours Worked (in the taxable year) (4).
      "form-3831.2.worksheet1.1_row4_hours_worked_col_b": 1240,
      // Line 1. (c) Amount of Credit (See chart above to determine the amount) (4).
      "form-3831.2.worksheet1.1_row4_credit_amount_col_c": 5000,
      // Line 1. (b) Actual Hours Worked (in the taxable year) (5).
      "form-3831.2.worksheet1.1_row5_hours_worked_col_b": 760,
      // Line 1. (c) Amount of Credit (See chart above to determine the amount) (5).
      "form-3831.2.worksheet1.1_row5_credit_amount_col_c": 2500,
      // Line 1. (b) Actual Hours Worked (in the taxable year) (6).
      "form-3831.2.worksheet1.1_row6_hours_worked_col_b": 430,
      // Line 2. Total H H T C. Add the amounts in column (c). Enter the smaller of the sum or $30,
      "form-3831.2.worksheet1.2_total_hhtc": 30000,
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
      // Line 13. Enter federal adjusted gross income (A G I) from federal Form 1040 or 1040-SR, li
      "form-540.line.13_federal_agi": 161707,
      // Line 15. Subtract line 14 from line 13. If less than zero, enter the result in parentheses
      "form-540.line.15_ca_agi_before_additions": 161707,
      // Line 16. California adjustments – additions. Enter the amount from Schedule CA (540), Part
      "form-540.line.16_ca_adjustments_additions": 31251,
      // Line 17. California adjusted gross income. Combine line 15 and line 16.
      "form-540.line.17_ca_agi": 192958,
      // Line 18. Enter the larger of your California itemized deductions from Schedule CA (540), P
      "form-540.line.18_deductions": 5706,
      // Line 19. Subtract line 18 from line 17. This is your taxable income. If less than zero, en
      "form-540.line.19_taxable_income": 187252,
      // Line 31. Tax amount.
      "form-540.line.31_tax_amount": 13853,
      // Line 32. Exemption credits. Enter the amount from line 11. If your federal adjusted gross
      "form-540.line.32_exemption_credits": 153,
      // Line 33. Subtract line 32 from line 31. If less than zero, enter 0.
      "form-540.line.33_tax_after_exemption_credits": 13700,
      // Line 35. Add line 33 and line 34.
      "form-540.line.35_total_tax_after_credits": 13700,
      // Line 43. Enter credit amount
      "form-540.line.43_credit_amount": 6685,
      // Line 47. Add line 40 through line 46. These are your total credits.
      "form-540.line.47_total_credits": 6685,
      // Line 48. Subtract line 47 from line 35. If less than zero, enter 0.
      "form-540.line.48_tax_after_credits": 7015,
      // Line 64. Add line 48, line 61, line 62, and line 63. This is your total tax.
      "form-540.line.64_total_tax": 7015,
      // Line 72. 2025 California estimated tax and other payments. See instructions.
      "form-540.line.72_ca_estimated_tax_payments": 9000,
      // Line 78. Add line 71 through line 77. These are your total payments. See instructions.
      "form-540.line.78_total_payments": 9000,
      // Overpaid Tax or Tax Due. Line 93 Payments balance. If line 78 is more than line 91, subtra
      "form-540.line.93_payments_balance": 9000,
      // Line 95. Payments after Individual Shared Responsibility penalty. If line 93 is more than
      "form-540.line.95_payments_after_isr_penalty": 9000,
      // Line 97. Overpaid tax. If line 95 is more than line 64, subtract line 64 from line 95.
      "form-540.line.97_overpaid_tax": 1985,
      // Line 99. Overpaid tax available this year. Subtract line 98 from line 97.
      "form-540.line.99_overpaid_tax_available": 1985,
      // Refund and Direct Deposit. Line 115. Refund or no amount due. Subtract the sum of line 110
      "form-540.line.115_refund_or_no_amount_due": 1985,
    },
  },
};

export function vaninExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
