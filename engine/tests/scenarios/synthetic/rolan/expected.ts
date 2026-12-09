/*
 * rolan — LOCKED expected values, drafted from the engine's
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
      "schedule-c.0.line.1": 96000,
      // Line 3 — Subtract line 2 from line 1
      "schedule-c.0.line.3": 96000,
      // Line 5 — Gross profit. Subtract line 4 from line 3
      "schedule-c.0.line.5": 96000,
      // Line 7 — Gross income. Add lines 5 and 6
      "schedule-c.0.line.7": 96000,
      // Line 8 — Advertising
      "schedule-c.0.line.8": 4200,
      // Line 20b — Rent or lease: Other business property
      "schedule-c.0.line.20b": 14400,
      // Line 22 — Supplies (not included in Part III)
      "schedule-c.0.line.22": 5000,
      // Line 23 — Taxes and licenses
      "schedule-c.0.line.23": 2500,
      // Line 15 — Insurance (other than health)
      "schedule-c.0.line.15": 3600,
      // Line 25 — Utilities
      "schedule-c.0.line.25": 1500,
      // Line 17 — Legal and professional services
      "schedule-c.0.line.17": 2800,
      // Line 28 — Total expenses before expenses for business use of home. Add lines 8 through 27b
      "schedule-c.0.line.28": 34000,
      // Line 29 — Tentative profit or (loss). Subtract line 28 from line 7
      "schedule-c.0.line.29": 62000,
      // Line 31 — Net profit or (loss). Subtract line 30 from line 29
      "schedule-c.0.line.31": 62000,
    },
  },
  "schedule-se": {
    engineFields: {
      // Line 2 — Net profit or (loss) from Schedule C, line 31; and Schedule K-1 (Form 1065), box
      "schedule-se.0.line.2": 62000,
      // Line 3 — Combine lines 1a, 1b, and 2
      "schedule-se.0.line.3": 62000,
      // Line 4a — If line 3 is more than zero, multiply line 3 by 92.35% (0.9235). Otherwise, ente
      "schedule-se.0.line.4a": 57257,
      // Line 4c — Combine lines 4a and 4b. If less than $400, stop; you don't owe self-employment
      "schedule-se.0.line.4c": 57257,
      // Line 6 — Add lines 4c and 5b
      "schedule-se.0.line.6": 57257,
      // Line 8a — Total social security wages and tips (total of boxes 3 and 7 on Form(s) W-2) and
      "schedule-se.0.line.8a": 118000,
      // Line 8d — Add lines 8a, 8b, and 8c
      "schedule-se.0.line.8d": 118000,
      // Line 9 — Subtract line 8d from line 7. If zero or less, enter -0-
      "schedule-se.0.line.9": 58100,
      // Line 10 — Multiply the smaller of line 6 or line 9 by 12.4% (0.124)
      "schedule-se.0.line.10": 7100,
      // Line 11 — Multiply line 6 by 2.9% (0.029)
      "schedule-se.0.line.11": 1660,
      // Line 12 — Self-employment tax. Add lines 10 and 11
      "schedule-se.0.line.12": 8760,
      // Line 13 — Deduction for one-half of self-employment tax. Multiply line 12 by 50% (0.50)
      "schedule-se.0.line.13": 4380,
    },
  },
  "schedule-1": {
    engineFields: {
      // Line 3 — Business income or (loss). Attach Schedule C
      "schedule-1.0.line.3": 62000,
      // Line 10 — Combine lines 1 through 7 and 9. This is your additional income
      "schedule-1.0.line.10": 62000,
      // Line 15 — Deductible part of self-employment tax (attach Schedule SE)
      "schedule-1.1.line.15": 4380,
      // Line 26 — Adjustments to income. Add lines 11 through 23 and 25
      "schedule-1.1.line.26": 4380,
    },
  },
  "schedule-2": {
    engineFields: {
      // Line 4 — Self-employment tax. Attach Schedule SE
      "schedule-2.0.line.4_self_employment_tax": 8760,
      // Line 21 — Add lines 4, 7 through 16, 18, and 19. Total other taxes. Enter here and on Form
      "schedule-2.1.line.21_total_other_taxes": 8760,
    },
  },
  "form-8995": {
    engineFields: {
      // Line 1i — (c) Qualified business income or (loss)
      "form-8995.0.line.1i_c": 57620,
      // Line 2 — Total qualified business income or (loss). Combine lines 1i through 1v, column (c
      "form-8995.0.line.2": 57620,
      // Line 4 — Total qualified business income. Combine lines 2 and 3. If zero or less, enter -0
      "form-8995.0.line.4": 57620,
      // Line 5 — Qualified business income component. Multiply line 4 by 20% (0.20)
      "form-8995.0.line.5": 11524,
      // Line 10 — Qualified business income deduction before the income limitation. Add lines 5 an
      "form-8995.0.line.10": 11524,
      // Line 11 — Taxable income before qualified business income deduction
      "form-8995.0.line.11": 159870,
      // Line 13 — Subtract line 12 from line 11. If zero or less, enter -0-
      "form-8995.0.line.13": 159870,
      // Line 14 — Income limitation. Multiply line 13 by 20% (0.20)
      "form-8995.0.line.14": 31974,
      // Line 15 — Qualified business income deduction. Enter the smaller of line 10 or line 14
      "form-8995.0.line.15": 11524,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 118000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 118000,
      // Line 8 — Additional income from Schedule 1, line 10
      "form-1040.line.8": 62000,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 180000,
      // Line 10 — Adjustments to income from Schedule 1, line 26
      "form-1040.line.10": 4380,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 175620,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 175620,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 13a — Qualified business income deduction from Form 8995 or Form 8995-A
      "form-1040.line.13a": 11524,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 27274,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 148346,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 28450,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 28450,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 28450,
      // Line 23 — Other taxes, including self-employment tax, from Schedule 2, line 21
      "form-1040.line.23": 8760,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 37210,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 38000,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 38000,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 38000,
      // Line 34 — If line 33 is more than line 24, the amount you overpaid
      "form-1040.line.34": 790,
      // Line 35a — Amount of line 34 you want refunded to you
      "form-1040.line.35a": 790,
    },
  },
  "schedule-ca": {
    engineFields: {
      // Part One. Income Adjustment Schedule. Section A. Income from federal Form 1040 or 1040-SR.
      "schedule-ca.0.line.1a_federal": 118000,
      // Line 1z. Add line 1a through line 1i. Column A. Federal Amounts.
      "schedule-ca.0.line.1z_federal": 118000,
      // Line 3 . Business income or (loss). See instructions. Column A. Federal Amounts.
      "schedule-ca.0.line.b3_federal": 62000,
      // Line 10. Total. Add Section A, line 1z through line 7a, and Section B, line 1 through line
      "schedule-ca.2.line.b10_federal": 180000,
      // Line 15. Deductible part of self-employment tax. See instructions. Column A. Federal Amoun
      "schedule-ca.2.line.c15_federal": 4380,
      // Line 26. Add line 11 through line 23 and line 25 in columns A, B, and C. See instructions.
      "schedule-ca.3.line.c26_federal": 4380,
      // Line 27. Total. Subtract line 26 from line 10 in columns A, B, and C. See instructions. Co
      "schedule-ca.3.line.c27_federal": 175620,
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
      "schedule-p.0.line.15_taxable_income": 169914,
      // Line 19 . Combine line 14 through line 18 .
      "schedule-p.1.line.19_combine_lines_14_through_18": 175620,
      // Line 21 . Alternative Minimum Taxable Income. Subtract line 20 from line 19 (if married/Re
      "schedule-p.1.line.21_alternative_minimum_taxable_income": 175620,
      // Part 2 . Line 22 . Exemption Amount. (If this schedule is for a certain child under age 24
      "schedule-p.1.line.22_exemption_amount": 92749,
      // Line 23 . Subtract line 22 from line 21 . If zero or less, enter 0 . See instructions.
      "schedule-p.1.line.23_amti_less_exemption": 82871,
      // Line 24 . Tentative Minimum Tax. Multiply line 23 by 7.0% (.07)
      "schedule-p.1.line.24_tentative_minimum_tax": 5801,
      // Line 25 . Regular tax before credits from Form 540, line 31 .
      "schedule-p.1.line.25_regular_tax_before_credits": 12241,
      // Part 3 . Line 1 . Enter the amount from Form 540, line 35 .
      "schedule-p.1.part3.1_tax_from_form_540_line_35": 12088,
      // Line 2 . Enter the tentative minimum tax from Part 2, line 24 .
      "schedule-p.1.part3.2_tentative_minimum_tax": 5801,
      // Section A. Line 3 . Subtract line 2 from line 1 . If zero or less enter 0 and see instruct
      "schedule-p.1.part3.3_excess_tax_offset_by_credits_col_c": 6287,
      // Line 6 . Column A. Credit amount.
      "schedule-p.2.part3.6_credit_amount_col_a": 14700,
      // Line 6 . Column B*. Credit used this year. *If the taxpayer is subject to the business cre
      "schedule-p.2.part3.6_credit_used_col_b": 6287,
      // Line 6 . Column D. Credit carryover.
      "schedule-p.2.part3.6_credit_carryover_col_d": 8413,
      // Section B. Line 11 . If Part 3, line 3 is zero, enter the amount from line 1 . If line 3 i
      "schedule-p.2.part3.11_tax_balance_col_c": 5801,
      // Line 6 column (c): the tax over TMT is used up (verified zero, added by hand).
      "schedule-p.2.part3.6_tax_balance_col_c": 0,
    },
    renderedText: {
      "schedule-p.2.part3.6_credit_code": "247",
      "schedule-p.2.part3.6_credit_name": "Cannabis Equity Tax",
    },
  },
  "form-3821": {
    engineFields: {
      // Part II, Line 1. Credit amount. This credit amount is limited to $10,000.
      "form-3821.0.line.1_credit_amount": 10000,
      // Line 3. Credit carryover from prior year(s).
      "form-3821.0.line.3_credit_carryover_prior_year": 1800,
      // Line 4. Total available credit. Add line 1 through line 3.
      "form-3821.0.line.4_total_available_credit": 11800,
      // Line 5a. Credit claimed. Enter the amount of the credit claimed on the current year tax re
      "form-3821.0.line.5a_credit_claimed": 6287,
      // Line 6. Credit carryover available for future years. Add lines 5a, 5b, and 5c, subtract th
      "form-3821.0.line.6_credit_carryover_future_years": 5513,
      // Line 5b: not a corporation (verified zero, added by hand).
      "form-3821.0.line.5b_total_credit_assigned": 0,
      // Line 5c: Form 540 line 35 is under $5,000,000 (verified zero, added by hand).
      "form-3821.0.line.5c_credit_elected_refundable": 0,
    },
    renderedText: {
      "form-3821.0.header.name_on_return": "Rolan Quillfeather",
      "form-3821.0.line.a_business_name_on_license": "Quillfeather Gatherings",
      "form-3821.0.line.b_dcc_license_number": "CEO14-0003821-LIC",
    },
    renderedBlank: [
      "form-3821.0.line.2_pass_through_credit_k1",
      "form-3821.0.header.sos_file_number",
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
      "form-540.line.12_state_wages": 118000,
      // Line 13. Enter federal adjusted gross income (A G I) from federal Form 1040 or 1040-SR, li
      "form-540.line.13_federal_agi": 175620,
      // Line 15. Subtract line 14 from line 13. If less than zero, enter the result in parentheses
      "form-540.line.15_ca_agi_before_additions": 175620,
      // Line 17. California adjusted gross income. Combine line 15 and line 16.
      "form-540.line.17_ca_agi": 175620,
      // Line 18. Enter the larger of your California itemized deductions from Schedule CA (540), P
      "form-540.line.18_deductions": 5706,
      // Line 19. Subtract line 18 from line 17. This is your taxable income. If less than zero, en
      "form-540.line.19_taxable_income": 169914,
      // Line 31. Tax amount.
      "form-540.line.31_tax_amount": 12241,
      // Line 32. Exemption credits. Enter the amount from line 11. If your federal adjusted gross
      "form-540.line.32_exemption_credits": 153,
      // Line 33. Subtract line 32 from line 31. If less than zero, enter 0.
      "form-540.line.33_tax_after_exemption_credits": 12088,
      // Line 35. Add line 33 and line 34.
      "form-540.line.35_total_tax_after_credits": 12088,
      // Line 43. Enter credit amount
      "form-540.line.43_credit_amount": 6287,
      // Line 47. Add line 40 through line 46. These are your total credits.
      "form-540.line.47_total_credits": 6287,
      // Line 48. Subtract line 47 from line 35. If less than zero, enter 0.
      "form-540.line.48_tax_after_credits": 5801,
      // Line 64. Add line 48, line 61, line 62, and line 63. This is your total tax.
      "form-540.line.64_total_tax": 5801,
      // Payments. Line 71. California income tax withheld. See instructions.
      "form-540.line.71_ca_income_tax_withheld": 7400,
      // Line 78. Add line 71 through line 77. These are your total payments. See instructions.
      "form-540.line.78_total_payments": 7400,
      // Overpaid Tax or Tax Due. Line 93 Payments balance. If line 78 is more than line 91, subtra
      "form-540.line.93_payments_balance": 7400,
      // Line 95. Payments after Individual Shared Responsibility penalty. If line 93 is more than
      "form-540.line.95_payments_after_isr_penalty": 7400,
      // Line 97. Overpaid tax. If line 95 is more than line 64, subtract line 64 from line 95.
      "form-540.line.97_overpaid_tax": 1599,
      // Line 99. Overpaid tax available this year. Subtract line 98 from line 97.
      "form-540.line.99_overpaid_tax_available": 1599,
      // Refund and Direct Deposit. Line 115. Refund or no amount due. Subtract the sum of line 110
      "form-540.line.115_refund_or_no_amount_due": 1599,
    },
    renderedText: {
      "form-540.line.43_credit_name": "Cannabis Equity Tax",
      "form-540.line.43_credit_code": "247",
    },
  },
  "form-4197": {
    engineFields: {
      // Line 1. (b) Deductions claimed this year.
      "form-4197.0.part1.1_deductions_claimed_col_b": 34000,
      // Line 1. (c) Credits generated this year.
      "form-4197.0.part1.1_credits_generated_col_c": 10000,
      // Line 1. (d) Credits claimed/used this year.
      "form-4197.0.part1.1_credits_claimed_used_col_d": 6287,
      // Part II, Line 1. (d) Credits from PTE (Emerald Tide Collective LP, FTB 3821 copy 1).
      "form-4197.0.part2.1_credits_from_pte_col_d": 2500,
      // Part II, Line 1. (e) Credits claimed/used this year.
      "form-4197.0.part2.1_credits_claimed_used_col_e": 0,
    },
    renderedText: {
      "form-4197.0.part2.1_pte_code_col_a": "CBIS",
    },
  },
};

export function rolanExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
