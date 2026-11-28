/*
 * weiramon — LOCKED expected values, drafted from the engine's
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
      "schedule-c.0.line.1": 186000,
      // Line 3 — Subtract line 2 from line 1
      "schedule-c.0.line.3": 186000,
      // Line 5 — Gross profit. Subtract line 4 from line 3
      "schedule-c.0.line.5": 186000,
      // Line 7 — Gross income. Add lines 5 and 6
      "schedule-c.0.line.7": 186000,
      // Line 20b — Rent or lease: Other business property
      "schedule-c.0.line.20b": 30000,
      // Line 22 — Supplies (not included in Part III)
      "schedule-c.0.line.22": 24500,
      // Line 23 — Taxes and licenses
      "schedule-c.0.line.23": 9000,
      // Line 15 — Insurance (other than health)
      "schedule-c.0.line.15": 4800,
      // Line 25 — Utilities
      "schedule-c.0.line.25": 6200,
      // Line 17 — Legal and professional services
      "schedule-c.0.line.17": 3500,
      // Line 28 — Total expenses before expenses for business use of home. Add lines 8 through 27b
      "schedule-c.0.line.28": 78000,
      // Line 29 — Tentative profit or (loss). Subtract line 28 from line 7
      "schedule-c.0.line.29": 108000,
      // Line 31 — Net profit or (loss). Subtract line 30 from line 29
      "schedule-c.0.line.31": 108000,
    },
  },
  "schedule-e": {
    engineFields: {
      // Line 28 row A — (k) Nonpassive income from Schedule K-1
      "schedule-e.1.line.28_row_a_col_k_nonpassive_income": 14000,
      // Line 28 row B — (k) Nonpassive income from Schedule K-1
      "schedule-e.1.line.28_row_b_col_k_nonpassive_income": 9000,
      // Line 29a — Totals, column (k) nonpassive income
      "schedule-e.1.line.29a_totals_col_k": 23000,
      // Line 30 — Add columns (h) and (k) of line 29a
      "schedule-e.1.line.30_add_income_columns": 23000,
      // Line 32 — Total partnership and S corporation income or (loss). Combine lines 30 and 31
      "schedule-e.1.line.32_total_partnership_s_corp_income": 23000,
      // Line 41 — Total income or (loss). Combine lines 26, 32, 37, 39, and 40
      "schedule-e.1.line.41_total_income_or_loss": 23000,
    },
  },
  "schedule-se": {
    engineFields: {
      // Line 2 — Net profit or (loss) from Schedule C, line 31; and Schedule K-1 (Form 1065), box
      "schedule-se.0.line.2": 108000,
      // Line 3 — Combine lines 1a, 1b, and 2
      "schedule-se.0.line.3": 108000,
      // Line 4a — If line 3 is more than zero, multiply line 3 by 92.35% (0.9235). Otherwise, ente
      "schedule-se.0.line.4a": 99738,
      // Line 4c — Combine lines 4a and 4b. If less than $400, stop; you don't owe self-employment
      "schedule-se.0.line.4c": 99738,
      // Line 6 — Add lines 4c and 5b
      "schedule-se.0.line.6": 99738,
      // Line 8a — Total social security wages and tips (total of boxes 3 and 7 on Form(s) W-2) and
      "schedule-se.0.line.8a": 64000,
      // Line 8d — Add lines 8a, 8b, and 8c
      "schedule-se.0.line.8d": 64000,
      // Line 9 — Subtract line 8d from line 7. If zero or less, enter -0-
      "schedule-se.0.line.9": 112100,
      // Line 10 — Multiply the smaller of line 6 or line 9 by 12.4% (0.124)
      "schedule-se.0.line.10": 12368,
      // Line 11 — Multiply line 6 by 2.9% (0.029)
      "schedule-se.0.line.11": 2892,
      // Line 12 — Self-employment tax. Add lines 10 and 11
      "schedule-se.0.line.12": 15260,
      // Line 13 — Deduction for one-half of self-employment tax. Multiply line 12 by 50% (0.50)
      "schedule-se.0.line.13": 7630,
    },
  },
  "schedule-1": {
    engineFields: {
      // Line 3 — Business income or (loss). Attach Schedule C
      "schedule-1.0.line.3": 108000,
      // Line 5 — Rental real estate, royalties, partnerships, S corporations, trusts, etc. Attach
      "schedule-1.0.line.5": 23000,
      // Line 10 — Combine lines 1 through 7 and 9. This is your additional income
      "schedule-1.0.line.10": 131000,
      // Line 15 — Deductible part of self-employment tax (attach Schedule SE)
      "schedule-1.1.line.15": 7630,
      // Line 26 — Adjustments to income. Add lines 11 through 23 and 25
      "schedule-1.1.line.26": 7630,
    },
  },
  "schedule-2": {
    engineFields: {
      // Line 4 — Self-employment tax. Attach Schedule SE
      "schedule-2.0.line.4_self_employment_tax": 15260,
      // Line 21 — Add lines 4, 7 through 16, 18, and 19. Total other taxes. Enter here and on Form
      "schedule-2.1.line.21_total_other_taxes": 15260,
    },
  },
  "form-8995": {
    engineFields: {
      // Line 1i — (c) Qualified business income or (loss)
      "form-8995.0.line.1i_c": 100370,
      // Line 1ii — (c) Qualified business income or (loss)
      "form-8995.0.line.1ii_c": 14000,
      // Line 1iii — (c) Qualified business income or (loss)
      "form-8995.0.line.1iii_c": 9000,
      // Line 2 — Total qualified business income or (loss). Combine lines 1i through 1v, column (c
      "form-8995.0.line.2": 123370,
      // Line 4 — Total qualified business income. Combine lines 2 and 3. If zero or less, enter -0
      "form-8995.0.line.4": 123370,
      // Line 5 — Qualified business income component. Multiply line 4 by 20% (0.20)
      "form-8995.0.line.5": 24674,
      // Line 10 — Qualified business income deduction before the income limitation. Add lines 5 an
      "form-8995.0.line.10": 24674,
      // Line 11 — Taxable income before qualified business income deduction
      "form-8995.0.line.11": 171620,
      // Line 13 — Subtract line 12 from line 11. If zero or less, enter -0-
      "form-8995.0.line.13": 171620,
      // Line 14 — Income limitation. Multiply line 13 by 20% (0.20)
      "form-8995.0.line.14": 34324,
      // Line 15 — Qualified business income deduction. Enter the smaller of line 10 or line 14
      "form-8995.0.line.15": 24674,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 64000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 64000,
      // Line 8 — Additional income from Schedule 1, line 10
      "form-1040.line.8": 131000,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 195000,
      // Line 10 — Adjustments to income from Schedule 1, line 26
      "form-1040.line.10": 7630,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 187370,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 187370,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 13a — Qualified business income deduction from Form 8995 or Form 8995-A
      "form-1040.line.13a": 24674,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 40424,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 146946,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 28114,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 28114,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 28114,
      // Line 23 — Other taxes, including self-employment tax, from Schedule 2, line 21
      "form-1040.line.23": 15260,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 43374,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 6100,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 6100,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 6100,
      // Line 37 — Amount you owe
      "form-1040.line.37": 37274,
    },
  },
  "schedule-ca": {
    engineFields: {
      // Part One. Income Adjustment Schedule. Section A. Income from federal Form 1040 or 1040-SR.
      "schedule-ca.0.line.1a_federal": 64000,
      // Line 1z. Add line 1a through line 1i. Column A. Federal Amounts.
      "schedule-ca.0.line.1z_federal": 64000,
      // Line 3 . Business income or (loss). See instructions. Column A. Federal Amounts.
      "schedule-ca.0.line.b3_federal": 108000,
      // Line 5. Rental real estate, royalties, partnerships, S corporations, trusts, etcetera. Col
      "schedule-ca.0.line.b5_federal": 23000,
      // Line 10. Total. Add Section A, line 1z through line 7a, and Section B, line 1 through line
      "schedule-ca.2.line.b10_federal": 195000,
      // Line 15. Deductible part of self-employment tax. See instructions. Column A. Federal Amoun
      "schedule-ca.2.line.c15_federal": 7630,
      // Line 26. Add line 11 through line 23 and line 25 in columns A, B, and C. See instructions.
      "schedule-ca.3.line.c26_federal": 7630,
      // Line 27. Total. Subtract line 26 from line 10 in columns A, B, and C. See instructions. Co
      "schedule-ca.3.line.c27_federal": 187370,
      // Line 30. Enter the larger of the amount on line 29 or your standard deduction shown below:
      "schedule-ca.5.page2.total_itemized_30_standard_or_itemized": 5706,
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
      "form-540.line.12_state_wages": 64000,
      // Line 13. Enter federal adjusted gross income (A G I) from federal Form 1040 or 1040-SR, li
      "form-540.line.13_federal_agi": 187370,
      // Line 15. Subtract line 14 from line 13. If less than zero, enter the result in parentheses
      "form-540.line.15_ca_agi_before_additions": 187370,
      // Line 17. California adjusted gross income. Combine line 15 and line 16.
      "form-540.line.17_ca_agi": 187370,
      // Line 18. Enter the larger of your California itemized deductions from Schedule CA (540), P
      "form-540.line.18_deductions": 5706,
      // Line 19. Subtract line 18 from line 17. This is your taxable income. If less than zero, en
      "form-540.line.19_taxable_income": 181664,
      // Line 31. Tax amount.
      "form-540.line.31_tax_amount": 13333,
      // Line 32. Exemption credits. Enter the amount from line 11. If your federal adjusted gross
      "form-540.line.32_exemption_credits": 153,
      // Line 33. Subtract line 32 from line 31. If less than zero, enter 0.
      "form-540.line.33_tax_after_exemption_credits": 13180,
      // Line 35. Add line 33 and line 34.
      "form-540.line.35_total_tax_after_credits": 13180,
      // Line 48. Subtract line 47 from line 35. If less than zero, enter 0.
      "form-540.line.48_tax_after_credits": 13180,
      // Line 64. Add line 48, line 61, line 62, and line 63. This is your total tax.
      "form-540.line.64_total_tax": 13180,
      // Payments. Line 71. California income tax withheld. See instructions.
      "form-540.line.71_ca_income_tax_withheld": 2300,
      // Line 78. Add line 71 through line 77. These are your total payments. See instructions.
      "form-540.line.78_total_payments": 2300,
      // Overpaid Tax or Tax Due. Line 93 Payments balance. If line 78 is more than line 91, subtra
      "form-540.line.93_payments_balance": 2300,
      // Line 95. Payments after Individual Shared Responsibility penalty. If line 93 is more than
      "form-540.line.95_payments_after_isr_penalty": 2300,
      // Line 100. Tax due. If line 95 is less than line 64, subtract line 95 from line 64.
      "form-540.line.100_tax_due": 10880,
      // Amount You Owe. Line 111. Amount You Owe. If you do not have an amount on line 99, add lin
      "form-540.line.111_amount_you_owe": 10880,
      // Line 114. Total amount due. See instructions. Enclose, but do not staple, any payment.
      "form-540.line.114_total_amount_due": 10880,
    },
  },
  "form-4197": {
    engineFields: {
      // Line 1. (b) Deductions claimed this year.
      "form-4197.0.part1.1_deductions_claimed_col_b": 78000,
      // Line 2. (e) Exclusions.
      "form-4197.0.part1.2_exclusions_col_e": 12000,
      // Line 3. (e) Exclusions.
      "form-4197.0.part1.3_exclusions_col_e": 1500,
      // Line 4. (e) Exclusions.
      "form-4197.0.part1.4_exclusions_col_e": 18400,
      // Line 5. (e) Exclusions.
      "form-4197.0.part1.5_exclusions_col_e": 6000,
      // Line 1. (b) Deductions from P T E.
      "form-4197.0.part2.1_deductions_from_pte_col_b": 41000,
      // Line 1. (c) Deductions claimed this year.
      "form-4197.0.part2.1_deductions_claimed_col_c": 41000,
      // Line 2. (b) Deductions from P T E.
      "form-4197.0.part2.2_deductions_from_pte_col_b": 23500,
      // Line 2. (c) Deductions claimed this year.
      "form-4197.0.part2.2_deductions_claimed_col_c": 23500,
      // Verified zeros (README.md): no California credits from the lab or the partnerships.
      "form-4197.0.part1.1_credits_generated_col_c": 0,
      "form-4197.0.part1.1_credits_claimed_used_col_d": 0,
      "form-4197.0.part2.1_credits_from_pte_col_d": 0,
      "form-4197.0.part2.1_credits_claimed_used_col_e": 0,
      "form-4197.0.part2.2_credits_from_pte_col_d": 0,
      "form-4197.0.part2.2_credits_claimed_used_col_e": 0,
    },
    // The codes of column (a) and the header (hand-checked: README.md).
    renderedText: {
      "form-4197.0.header.name_on_return": "Weiramon Taborwin",
      "form-4197.0.header.id_number": "400-00-4197",
      "form-4197.0.part1.1_expenditure_code_col_a": "CBIS",
      "form-4197.0.part1.2_expenditure_code_col_a": "TWWE",
      "form-4197.0.part1.3_expenditure_code_col_a": "EFAG",
      "form-4197.0.part1.4_expenditure_code_col_a": "ARPSLF",
      "form-4197.0.part1.5_expenditure_code_col_a": "ZWE",
      "form-4197.0.part2.1_pte_code_col_a": "CBIS",
      "form-4197.0.part2.2_pte_code_col_a": "CBIS",
    },
    renderedBlank: [
      "form-4197.0.header.sos_file_number",
      "form-4197.0.part1.1_exclusions_col_e",
      "form-4197.0.part1.1_other_amount_col_g",
      "form-4197.0.part1.2_deductions_claimed_col_b",
      "form-4197.0.part2.3_pte_code_col_a",
    ],
  },
};

export function weiramonExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
