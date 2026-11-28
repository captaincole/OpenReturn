/*
 * padan — LOCKED expected values, drafted from the engine's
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
  "schedule-c": {
    engineFields: {
      // Line 1 — Gross receipts or sales
      "schedule-c.0.line.1": 260000,
      // Line 3 — Subtract line 2 from line 1
      "schedule-c.0.line.3": 260000,
      // Line 5 — Gross profit. Subtract line 4 from line 3
      "schedule-c.0.line.5": 260000,
      // Line 7 — Gross income. Add lines 5 and 6
      "schedule-c.0.line.7": 260000,
      // Line 9 — Car and truck expenses
      "schedule-c.0.line.9": 31000,
      // Line 20b — Rent or lease: Other business property
      "schedule-c.0.line.20b": 18000,
      // Line 22 — Supplies (not included in Part III)
      "schedule-c.0.line.22": 6000,
      // Line 23 — Taxes and licenses
      "schedule-c.0.line.23": 4000,
      // Line 15 — Insurance (other than health)
      "schedule-c.0.line.15": 7000,
      // Line 25 — Utilities
      "schedule-c.0.line.25": 5000,
      // Line 26 — Wages (less employment credits)
      "schedule-c.0.line.26": 52000,
      // Line 28 — Total expenses before expenses for business use of home. Add lines 8 through 27b
      "schedule-c.0.line.28": 123000,
      // Line 29 — Tentative profit or (loss). Subtract line 28 from line 7
      "schedule-c.0.line.29": 137000,
      // Line 31 — Net profit or (loss). Subtract line 30 from line 29
      "schedule-c.0.line.31": 137000,
    },
  },
  "schedule-se": {
    engineFields: {
      // Line 2 — Net profit or (loss) from Schedule C, line 31; and Schedule K-1 (Form 1065), box
      "schedule-se.0.line.2": 137000,
      // Line 3 — Combine lines 1a, 1b, and 2
      "schedule-se.0.line.3": 137000,
      // Line 4a — If line 3 is more than zero, multiply line 3 by 92.35% (0.9235). Otherwise, ente
      "schedule-se.0.line.4a": 126520,
      // Line 4c — Combine lines 4a and 4b. If less than $400, stop; you don't owe self-employment
      "schedule-se.0.line.4c": 126520,
      // Line 6 — Add lines 4c and 5b
      "schedule-se.0.line.6": 126520,
      // Line 9 — Subtract line 8d from line 7. If zero or less, enter -0-
      "schedule-se.0.line.9": 176100,
      // Line 10 — Multiply the smaller of line 6 or line 9 by 12.4% (0.124)
      "schedule-se.0.line.10": 15688,
      // Line 11 — Multiply line 6 by 2.9% (0.029)
      "schedule-se.0.line.11": 3669,
      // Line 12 — Self-employment tax. Add lines 10 and 11
      "schedule-se.0.line.12": 19357,
      // Line 13 — Deduction for one-half of self-employment tax. Multiply line 12 by 50% (0.50)
      "schedule-se.0.line.13": 9679,
    },
  },
  "schedule-1": {
    engineFields: {
      // Line 3 — Business income or (loss). Attach Schedule C
      "schedule-1.0.line.3": 137000,
      // Line 10 — Combine lines 1 through 7 and 9. This is your additional income
      "schedule-1.0.line.10": 137000,
      // Line 15 — Deductible part of self-employment tax (attach Schedule SE)
      "schedule-1.1.line.15": 9679,
      // Line 26 — Adjustments to income. Add lines 11 through 23 and 25
      "schedule-1.1.line.26": 9679,
    },
  },
  "schedule-2": {
    engineFields: {
      // Line 4 — Self-employment tax. Attach Schedule SE
      "schedule-2.0.line.4_self_employment_tax": 19357,
      // Line 21 — Add lines 4, 7 through 16, 18, and 19. Total other taxes. Enter here and on Form
      "schedule-2.1.line.21_total_other_taxes": 19357,
    },
  },
  "form-8995": {
    engineFields: {
      // Line 1i — (c) Qualified business income or (loss)
      "form-8995.0.line.1i_c": 127321,
      // Line 2 — Total qualified business income or (loss). Combine lines 1i through 1v, column (c
      "form-8995.0.line.2": 127321,
      // Line 4 — Total qualified business income. Combine lines 2 and 3. If zero or less, enter -0
      "form-8995.0.line.4": 127321,
      // Line 5 — Qualified business income component. Multiply line 4 by 20% (0.20)
      "form-8995.0.line.5": 25464,
      // Line 10 — Qualified business income deduction before the income limitation. Add lines 5 an
      "form-8995.0.line.10": 25464,
      // Line 11 — Taxable income before qualified business income deduction
      "form-8995.0.line.11": 111571,
      // Line 13 — Subtract line 12 from line 11. If zero or less, enter -0-
      "form-8995.0.line.13": 111571,
      // Line 14 — Income limitation. Multiply line 13 by 20% (0.20)
      "form-8995.0.line.14": 22314,
      // Line 15 — Qualified business income deduction. Enter the smaller of line 10 or line 14
      "form-8995.0.line.15": 22314,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 8 — Additional income from Schedule 1, line 10
      "form-1040.line.8": 137000,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 137000,
      // Line 10 — Adjustments to income from Schedule 1, line 26
      "form-1040.line.10": 9679,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 127321,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 127321,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 13a — Qualified business income deduction from Form 8995 or Form 8995-A
      "form-1040.line.13a": 22314,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 38064,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 89257,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 14555,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 14555,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 14555,
      // Line 23 — Other taxes, including self-employment tax, from Schedule 2, line 21
      "form-1040.line.23": 19357,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 33912,
      // Line 26 — 2025 estimated tax payments and amount applied from 2024 return
      "form-1040.line.26": 28000,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 28000,
      // Line 37 — Amount you owe
      "form-1040.line.37": 5912,
    },
  },
  "schedule-ca": {
    engineFields: {
      // Line 3 . Business income or (loss). See instructions. Column A. Federal Amounts.
      "schedule-ca.0.line.b3_federal": 137000,
      // Line 3 . Column C. Additions.
      "schedule-ca.0.line.b3_additions": 7400,
      // Line 5. Column C. Additions.
      "schedule-ca.0.line.b5_additions": 1150,
      // Line 10. Total. Add Section A, line 1z through line 7a, and Section B, line 1 through line
      "schedule-ca.2.line.b10_federal": 137000,
      // Line 10. Column C. Additions.
      "schedule-ca.2.line.b10_additions": 8550,
      // Line 15. Deductible part of self-employment tax. See instructions. Column A. Federal Amoun
      "schedule-ca.2.line.c15_federal": 9679,
      // Line 26. Add line 11 through line 23 and line 25 in columns A, B, and C. See instructions.
      "schedule-ca.3.line.c26_federal": 9679,
      // Line 27. Total. Subtract line 26 from line 10 in columns A, B, and C. See instructions. Co
      "schedule-ca.3.line.c27_federal": 127321,
      // Line 27. Column C. Additions.
      "schedule-ca.3.line.c27_additions": 8550,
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
      "schedule-p.0.line.15_taxable_income": 130165,
      // Line 19 . Combine line 14 through line 18 .
      "schedule-p.1.line.19_combine_lines_14_through_18": 135871,
      // Line 21 . Alternative Minimum Taxable Income. Subtract line 20 from line 19 (if married/Re
      "schedule-p.1.line.21_alternative_minimum_taxable_income": 135871,
      // Part 2 . Line 22 . Exemption Amount. (If this schedule is for a certain child under age 24
      "schedule-p.1.line.22_exemption_amount": 92749,
      // Line 23 . Subtract line 22 from line 21 . If zero or less, enter 0 . See instructions.
      "schedule-p.1.line.23_amti_less_exemption": 43122,
      // Line 24 . Tentative Minimum Tax. Multiply line 23 by 7.0% (.07)
      "schedule-p.1.line.24_tentative_minimum_tax": 3019,
      // Line 25 . Regular tax before credits from Form 540, line 31 .
      "schedule-p.1.line.25_regular_tax_before_credits": 8544,
      // Part 3 . Line 1 . Enter the amount from Form 540, line 35 .
      "schedule-p.1.part3.1_tax_from_form_540_line_35": 8391,
      // Line 2 . Enter the tentative minimum tax from Part 2, line 24 .
      "schedule-p.1.part3.2_tentative_minimum_tax": 3019,
      // Section A. Line 3 . Subtract line 2 from line 1 . If zero or less enter 0 and see instruct
      "schedule-p.1.part3.3_excess_tax_offset_by_credits_col_c": 5372,
      // Line 6 . Column A. Credit amount.
      "schedule-p.2.part3.6_credit_amount_col_a": 10850,
      // Line 6 . Column B*. Credit used this year. *If the taxpayer is subject to the business cre
      "schedule-p.2.part3.6_credit_used_col_b": 5372,
      // Line 6 . Column C: the credit uses all of line 3.
      "schedule-p.2.part3.6_tax_balance_col_c": 0,
      // Line 6 . Column D. Credit carryover.
      "schedule-p.2.part3.6_credit_carryover_col_d": 5478,
      // Section B. Line 11 . If Part 3, line 3 is zero, enter the amount from line 1 . If line 3 i
      "schedule-p.2.part3.11_tax_balance_col_c": 3019,
    },
    // Code 204 takes Section A2 line 6: no film or LAMBRA credit comes before it.
    renderedText: {
      "schedule-p.2.part3.6_credit_code": "204",
      "schedule-p.2.part3.6_credit_name": "Donated Ag Transportation",
    },
  },
  "form-3547": {
    engineFields: {
      // Line 1. Eligible transportation costs. See instructions.
      "form-3547.0.line.1_eligible_transportation_costs": 14800,
      // Line 2. Current year credit. Multiply line 1 by 50% (.50).
      "form-3547.0.line.2_current_year_credit": 7400,
      // Line 3. Pass-through Donated Agricultural Products Transportation Credit(s) from Schedule
      "form-3547.0.line.3_pass_through_credit_k1": 1150,
      // Line 4. Total current year Donated Agricultural Products Transportation Credit. Add line 2
      "form-3547.0.line.4_total_current_year_credit": 8550,
      // Line 5. Credit carryover from a prior year.
      "form-3547.0.line.5_credit_carryover_prior_year": 2300,
      // Line 6. Total available Donated Agricultural Products Transportation Credit. Add line 4 an
      "form-3547.0.line.6_total_available_credit": 10850,
      // Line 7a. Credit claimed. Enter the amount of the credit claimed on the current year tax re
      "form-3547.0.line.7a_credit_claimed": 5372,
      // Line 7b: not a corporation; line 7c: line 35 is under $5,000,000, so the limit disallows nothing.
      "form-3547.0.line.7b_total_credit_assigned": 0,
      "form-3547.0.line.7c_credit_elected_refundable": 0,
      // Line 8. Credit carryover available for future years. Add lines 7a, 7b, and line 7c, subtra
      "form-3547.0.line.8_credit_carryover_future_years": 5478,
    },
    renderedText: {
      "form-3547.0.header.name_on_return": "Padan Vellacourt",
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
      "form-540.line.13_federal_agi": 127321,
      // Line 15. Subtract line 14 from line 13. If less than zero, enter the result in parentheses
      "form-540.line.15_ca_agi_before_additions": 127321,
      // Line 16. California adjustments – additions. Enter the amount from Schedule CA (540), Part
      "form-540.line.16_ca_adjustments_additions": 8550,
      // Line 17. California adjusted gross income. Combine line 15 and line 16.
      "form-540.line.17_ca_agi": 135871,
      // Line 18. Enter the larger of your California itemized deductions from Schedule CA (540), P
      "form-540.line.18_deductions": 5706,
      // Line 19. Subtract line 18 from line 17. This is your taxable income. If less than zero, en
      "form-540.line.19_taxable_income": 130165,
      // Line 31. Tax amount.
      "form-540.line.31_tax_amount": 8544,
      // Line 32. Exemption credits. Enter the amount from line 11. If your federal adjusted gross
      "form-540.line.32_exemption_credits": 153,
      // Line 33. Subtract line 32 from line 31. If less than zero, enter 0.
      "form-540.line.33_tax_after_exemption_credits": 8391,
      // Line 35. Add line 33 and line 34.
      "form-540.line.35_total_tax_after_credits": 8391,
      // Line 43. Enter credit amount
      "form-540.line.43_credit_amount": 5372,
      // Line 47. Add line 40 through line 46. These are your total credits.
      "form-540.line.47_total_credits": 5372,
      // Line 48. Subtract line 47 from line 35. If less than zero, enter 0.
      "form-540.line.48_tax_after_credits": 3019,
      // Line 64. Add line 48, line 61, line 62, and line 63. This is your total tax.
      "form-540.line.64_total_tax": 3019,
      // Line 72. 2025 California estimated tax and other payments. See instructions.
      "form-540.line.72_ca_estimated_tax_payments": 5000,
      // Line 78. Add line 71 through line 77. These are your total payments. See instructions.
      "form-540.line.78_total_payments": 5000,
      // Overpaid Tax or Tax Due. Line 93 Payments balance. If line 78 is more than line 91, subtra
      "form-540.line.93_payments_balance": 5000,
      // Line 95. Payments after Individual Shared Responsibility penalty. If line 93 is more than
      "form-540.line.95_payments_after_isr_penalty": 5000,
      // Line 97. Overpaid tax. If line 95 is more than line 64, subtract line 64 from line 95.
      "form-540.line.97_overpaid_tax": 1981,
      // Line 99. Overpaid tax available this year. Subtract line 98 from line 97.
      "form-540.line.99_overpaid_tax_available": 1981,
      // Refund and Direct Deposit. Line 115. Refund or no amount due. Subtract the sum of line 110
      "form-540.line.115_refund_or_no_amount_due": 1981,
    },
    // One other credit: line 43 holds it by name and code; lines 44 and 45 stay blank.
    renderedText: {
      "form-540.line.43_credit_name": "Donated Ag Transportation",
      "form-540.line.43_credit_code": "204",
    },
    renderedBlank: ["form-540.line.44_credit_amount", "form-540.line.45_schedule_p_credits"],
  },
};

export function padanExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
