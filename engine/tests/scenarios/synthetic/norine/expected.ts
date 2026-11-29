/*
 * norine — LOCKED expected values, drafted from the engine's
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
  "form-8594": {
    engineFields: {
      // Line 3 — Total sales price (consideration)
      "form-8594.0.line.3_total_sales_price": 140000,
      // Line 4 — Class I: Aggregate fair market value (actual amount for Class I)
      "form-8594.0.line.4_class_i_fmv": 5000,
      // Line 4 — Class I: Allocation of sales price
      "form-8594.0.line.4_class_i_allocation": 5000,
      // Line 4 — Class II: Aggregate fair market value
      "form-8594.0.line.4_class_ii_fmv": 20000,
      // Line 4 — Class II: Allocation of sales price
      "form-8594.0.line.4_class_ii_allocation": 20000,
      // Line 4 — Class III: Aggregate fair market value
      "form-8594.0.line.4_class_iii_fmv": 25000,
      // Line 4 — Class III: Allocation of sales price
      "form-8594.0.line.4_class_iii_allocation": 25000,
      // Line 4 — Class VI and VII: Aggregate fair market value
      "form-8594.0.line.4_class_vi_vii_fmv": 90000,
      // Line 4 — Class VI and VII: Allocation of sales price
      "form-8594.0.line.4_class_vi_vii_allocation": 90000,
      // Line 4 — Total: Aggregate fair market value
      "form-8594.0.line.4_total_fmv": 140000,
      // Line 4 — Total: Allocation of sales price
      "form-8594.0.line.4_total_allocation": 140000,
    },
  },
  "form-4562": {
    engineFields: {
      // Line 42 — Amortization of costs that begins during your 2025 tax year, row 1 — (c) Amortiz
      "form-4562.2.line.42_row1_amortizable_amount": 90000,
      // Line 42 — Amortization of costs that begins during your 2025 tax year, row 1 — (f) Amortiz
      "form-4562.2.line.42_row1_amortization": 4500,
      // Line 44 — Total. Add amounts in column (f)
      "form-4562.2.line.44_total": 4500,
    },
  },
  "schedule-c": {
    engineFields: {
      // Line 1 — Gross receipts or sales
      "schedule-c.0.line.1": 210000,
      // Line 3 — Subtract line 2 from line 1
      "schedule-c.0.line.3": 210000,
      // Line 5 — Gross profit. Subtract line 4 from line 3
      "schedule-c.0.line.5": 210000,
      // Line 7 — Gross income. Add lines 5 and 6
      "schedule-c.0.line.7": 210000,
      // Line 18 — Office expense
      "schedule-c.0.line.18": 6000,
      // Line 11 — Contract labor
      "schedule-c.0.line.11": 30000,
      // Line 20b — Rent or lease: Other business property
      "schedule-c.0.line.20b": 18000,
      // Line 22 — Supplies (not included in Part III)
      "schedule-c.0.line.22": 3000,
      // Line 15 — Insurance (other than health)
      "schedule-c.0.line.15": 2400,
      // Line 25 — Utilities
      "schedule-c.0.line.25": 1800,
      // Line 17 — Legal and professional services
      "schedule-c.0.line.17": 4500,
      // Line 27b — Other expenses (from line 48)
      "schedule-c.0.line.27b": 4500,
      // Line 28 — Total expenses before expenses for business use of home. Add lines 8 through 27b
      "schedule-c.0.line.28": 70200,
      // Line 29 — Tentative profit or (loss). Subtract line 28 from line 7
      "schedule-c.0.line.29": 139800,
      // Line 31 — Net profit or (loss). Subtract line 30 from line 29
      "schedule-c.0.line.31": 139800,
      // Part V — Other expenses: amount (row 1)
      "schedule-c.1.line.48_amount_1": 4500,
      // Line 48 — Total other expenses
      "schedule-c.1.line.48": 4500,
    },
  },
  "schedule-se": {
    engineFields: {
      // Line 2 — Net profit or (loss) from Schedule C, line 31; and Schedule K-1 (Form 1065), box
      "schedule-se.0.line.2": 139800,
      // Line 3 — Combine lines 1a, 1b, and 2
      "schedule-se.0.line.3": 139800,
      // Line 4a — If line 3 is more than zero, multiply line 3 by 92.35% (0.9235). Otherwise, ente
      "schedule-se.0.line.4a": 129105,
      // Line 4c — Combine lines 4a and 4b. If less than $400, stop; you don't owe self-employment
      "schedule-se.0.line.4c": 129105,
      // Line 6 — Add lines 4c and 5b
      "schedule-se.0.line.6": 129105,
      // Line 9 — Subtract line 8d from line 7. If zero or less, enter -0-
      "schedule-se.0.line.9": 176100,
      // Line 10 — Multiply the smaller of line 6 or line 9 by 12.4% (0.124)
      "schedule-se.0.line.10": 16009,
      // Line 11 — Multiply line 6 by 2.9% (0.029)
      "schedule-se.0.line.11": 3744,
      // Line 12 — Self-employment tax. Add lines 10 and 11
      "schedule-se.0.line.12": 19753,
      // Line 13 — Deduction for one-half of self-employment tax. Multiply line 12 by 50% (0.50)
      "schedule-se.0.line.13": 9877,
    },
  },
  "schedule-1": {
    engineFields: {
      // Line 3 — Business income or (loss). Attach Schedule C
      "schedule-1.0.line.3": 139800,
      // Line 10 — Combine lines 1 through 7 and 9. This is your additional income
      "schedule-1.0.line.10": 139800,
      // Line 15 — Deductible part of self-employment tax (attach Schedule SE)
      "schedule-1.1.line.15": 9877,
      // Line 26 — Adjustments to income. Add lines 11 through 23 and 25
      "schedule-1.1.line.26": 9877,
    },
  },
  "form-8995": {
    engineFields: {
      // Line 1i — (c) Qualified business income or (loss)
      "form-8995.0.line.1i_c": 129923,
      // Line 2 — Total qualified business income or (loss). Combine lines 1i through 1v, column (c
      "form-8995.0.line.2": 129923,
      // Line 4 — Total qualified business income. Combine lines 2 and 3. If zero or less, enter -0
      "form-8995.0.line.4": 129923,
      // Line 5 — Qualified business income component. Multiply line 4 by 20% (0.20)
      "form-8995.0.line.5": 25985,
      // Line 10 — Qualified business income deduction before the income limitation. Add lines 5 an
      "form-8995.0.line.10": 25985,
      // Line 11 — Taxable income before qualified business income deduction
      "form-8995.0.line.11": 114173,
      // Line 13 — Subtract line 12 from line 11. If zero or less, enter -0-
      "form-8995.0.line.13": 114173,
      // Line 14 — Income limitation. Multiply line 13 by 20% (0.20)
      "form-8995.0.line.14": 22835,
      // Line 15 — Qualified business income deduction. Enter the smaller of line 10 or line 14
      "form-8995.0.line.15": 22835,
    },
  },
  "schedule-2": {
    engineFields: {
      // Line 4 — Self-employment tax. Attach Schedule SE
      "schedule-2.0.line.4_self_employment_tax": 19753,
      // Line 21 — Add lines 4, 7 through 16, 18, and 19. Total other taxes. Enter here and on Form
      "schedule-2.1.line.21_total_other_taxes": 19753,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 8 — Additional income from Schedule 1, line 10
      "form-1040.line.8": 139800,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 139800,
      // Line 10 — Adjustments to income from Schedule 1, line 26
      "form-1040.line.10": 9877,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 129923,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 129923,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 13a — Qualified business income deduction from Form 8995 or Form 8995-A
      "form-1040.line.13a": 22835,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 38585,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 91338,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 15006,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 15006,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 15006,
      // Line 23 — Other taxes, including self-employment tax, from Schedule 2, line 21
      "form-1040.line.23": 19753,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 34759,
      // Line 26 — 2025 estimated tax payments and amount applied from 2024 return
      "form-1040.line.26": 36000,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 36000,
      // Line 34 — If line 33 is more than line 24, the amount you overpaid
      "form-1040.line.34": 1241,
      // Line 35a — Amount of line 34 you want refunded to you
      "form-1040.line.35a": 1241,
    },
  },
};

export function norineExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
