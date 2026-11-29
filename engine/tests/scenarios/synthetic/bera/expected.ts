/*
 * bera — LOCKED expected values, drafted from the engine's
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
  "form-5074": {
    engineFields: {
      // Line 1 — Wages, salaries, tips, etc. (Guam)
      "form-5074.0.line.1_wages_col_a": 16000,
      // Line 2 — Taxable interest (Guam)
      "form-5074.0.line.2_taxable_interest_col_a": 640,
      // Line 2 — Taxable interest (CNMI)
      "form-5074.0.line.2_taxable_interest_col_b": 210,
      // Line 3 — Ordinary dividends (Guam)
      "form-5074.0.line.3_ordinary_dividends_col_a": 380,
      // Line 5 — Alimony received (Guam)
      "form-5074.0.line.5_alimony_received_col_a": 4800,
      // Line 6 — Business income or (loss) (CNMI)
      "form-5074.0.line.6_business_income_col_b": 10400,
      // Line 13 — Unemployment compensation (Guam)
      "form-5074.0.line.13_unemployment_comp_col_a": 1900,
      // Line 15 — Other income, amount (CNMI)
      "form-5074.0.line.15_other_income_col_b": 750,
      // Line 16 — Total income. Add lines 1 through 15 (Guam)
      "form-5074.0.line.16_total_income_col_a": 23720,
      // Line 16 — Total income. Add lines 1 through 15 (CNMI)
      "form-5074.0.line.16_total_income_col_b": 11360,
      // Line 21 — Deductible part of self-employment tax (CNMI)
      "form-5074.0.line.21_se_tax_deduction_col_b": 735,
      // Line 22 — Self-employed SEP, SIMPLE, and qualified plans (CNMI)
      "form-5074.0.line.22_se_retirement_plans_col_b": 1200,
      // Line 23 — Self-employed health insurance deduction (CNMI)
      "form-5074.0.line.23_se_health_insurance_col_b": 960,
      // Line 24 — Penalty on early withdrawal of savings (Guam)
      "form-5074.0.line.24_early_withdrawal_penalty_col_a": 35,
      // Line 25 — IRA deduction (Guam)
      "form-5074.0.line.25_ira_deduction_col_a": 1365,
      // Line 25 — IRA deduction (CNMI)
      "form-5074.0.line.25_ira_deduction_col_b": 503,
      // Line 29 — Add lines 17 through 28 (Guam)
      "form-5074.0.line.29_total_adjustments_col_a": 1400,
      // Line 29 — Add lines 17 through 28 (CNMI)
      "form-5074.0.line.29_total_adjustments_col_b": 3398,
      // Line 30 — Adjusted gross income. Subtract line 29 from line 16 (Guam)
      "form-5074.0.line.30_adjusted_gross_income_col_a": 22320,
      // Line 30 — Adjusted gross income. Subtract line 29 from line 16 (CNMI)
      "form-5074.0.line.30_adjusted_gross_income_col_b": 7962,
      // Line 34 — Income tax withheld from your wages earned in Guam or the CNMI other than amount
      "form-5074.0.line.34_other_withholding_col_a": 1450,
      // Line 35 — Total payments. Add lines 31 through 34 (Guam)
      "form-5074.0.line.35_total_payments_col_a": 1450,
    },
  },
  "schedule-c": {
    engineFields: {
      // Line 1 — Gross receipts or sales
      "schedule-c.0.line.1": 30000,
      // Line 3 — Subtract line 2 from line 1
      "schedule-c.0.line.3": 30000,
      // Line 5 — Gross profit. Subtract line 4 from line 3
      "schedule-c.0.line.5": 30000,
      // Line 7 — Gross income. Add lines 5 and 6
      "schedule-c.0.line.7": 30000,
      // Line 22 — Supplies (not included in Part III)
      "schedule-c.0.line.22": 2600,
      // Line 24a — Travel and meals: Travel
      "schedule-c.0.line.24a": 1400,
      // Line 28 — Total expenses before expenses for business use of home. Add lines 8 through 27b
      "schedule-c.0.line.28": 4000,
      // Line 29 — Tentative profit or (loss). Subtract line 28 from line 7
      "schedule-c.0.line.29": 26000,
      // Line 31 — Net profit or (loss). Subtract line 30 from line 29
      "schedule-c.0.line.31": 26000,
    },
  },
  "schedule-se": {
    engineFields: {
      // Line 2 — Net profit or (loss) from Schedule C, line 31; and Schedule K-1 (Form 1065), box
      "schedule-se.0.line.2": 26000,
      // Line 3 — Combine lines 1a, 1b, and 2
      "schedule-se.0.line.3": 26000,
      // Line 4a — If line 3 is more than zero, multiply line 3 by 92.35% (0.9235). Otherwise, ente
      "schedule-se.0.line.4a": 24011,
      // Line 4c — Combine lines 4a and 4b. If less than $400, stop; you don't owe self-employment
      "schedule-se.0.line.4c": 24011,
      // Line 6 — Add lines 4c and 5b
      "schedule-se.0.line.6": 24011,
      // Line 8a — Total social security wages and tips (total of boxes 3 and 7 on Form(s) W-2) and
      "schedule-se.0.line.8a": 37000,
      // Line 8d — Add lines 8a, 8b, and 8c
      "schedule-se.0.line.8d": 37000,
      // Line 9 — Subtract line 8d from line 7. If zero or less, enter -0-
      "schedule-se.0.line.9": 139100,
      // Line 10 — Multiply the smaller of line 6 or line 9 by 12.4% (0.124)
      "schedule-se.0.line.10": 2977,
      // Line 11 — Multiply line 6 by 2.9% (0.029)
      "schedule-se.0.line.11": 696,
      // Line 12 — Self-employment tax. Add lines 10 and 11
      "schedule-se.0.line.12": 3673,
      // Line 13 — Deduction for one-half of self-employment tax. Multiply line 12 by 50% (0.50)
      "schedule-se.0.line.13": 1837,
    },
  },
  "schedule-1": {
    engineFields: {
      // Line 2a — Alimony received
      "schedule-1.0.line.2a": 4800,
      // Line 3 — Business income or (loss). Attach Schedule C
      "schedule-1.0.line.3": 26000,
      // Line 7 — Unemployment compensation
      "schedule-1.0.line.7": 1900,
      // Line 8i — Prizes and awards
      "schedule-1.0.line.8i": 750,
      // Line 9 — Total other income. Add lines 8a through 8z
      "schedule-1.0.line.9": 750,
      // Line 10 — Combine lines 1 through 7 and 9. This is your additional income
      "schedule-1.0.line.10": 33450,
      // Line 15 — Deductible part of self-employment tax (attach Schedule SE)
      "schedule-1.1.line.15": 1837,
      // Line 16 — Self-employed SEP, SIMPLE, and qualified plans
      "schedule-1.1.line.16": 3000,
      // Line 17 — Self-employed health insurance deduction
      "schedule-1.1.line.17": 2400,
      // Line 18 — Penalty on early withdrawal of savings
      "schedule-1.1.line.18": 35,
      // Line 20 — IRA deduction
      "schedule-1.1.line.20": 4000,
      // Line 26 — Adjustments to income. Add lines 11 through 23 and 25
      "schedule-1.1.line.26": 11272,
    },
  },
  "schedule-2": {
    engineFields: {
      // Line 4 — Self-employment tax. Attach Schedule SE
      "schedule-2.0.line.4_self_employment_tax": 3673,
      // Line 21 — Add lines 4, 7 through 16, 18, and 19. Total other taxes. Enter here and on Form
      "schedule-2.1.line.21_total_other_taxes": 3673,
    },
  },
  "form-8995": {
    engineFields: {
      // Line 1i — (c) Qualified business income or (loss)
      "form-8995.0.line.1i_c": 18763,
      // Line 2 — Total qualified business income or (loss). Combine lines 1i through 1v, column (c
      "form-8995.0.line.2": 18763,
      // Line 4 — Total qualified business income. Combine lines 2 and 3. If zero or less, enter -0
      "form-8995.0.line.4": 18763,
      // Line 5 — Qualified business income component. Multiply line 4 by 20% (0.20)
      "form-8995.0.line.5": 3753,
      // Line 10 — Qualified business income deduction before the income limitation. Add lines 5 an
      "form-8995.0.line.10": 3753,
      // Line 11 — Taxable income before qualified business income deduction
      "form-8995.0.line.11": 44659,
      // Line 13 — Subtract line 12 from line 11. If zero or less, enter -0-
      "form-8995.0.line.13": 44659,
      // Line 14 — Income limitation. Multiply line 13 by 20% (0.20)
      "form-8995.0.line.14": 8932,
      // Line 15 — Qualified business income deduction. Enter the smaller of line 10 or line 14
      "form-8995.0.line.15": 3753,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 37000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 37000,
      // Line 2b — Taxable interest
      "form-1040.line.2b": 851,
      // Line 3b — Ordinary dividends
      "form-1040.line.3b": 380,
      // Line 8 — Additional income from Schedule 1, line 10
      "form-1040.line.8": 33450,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 71681,
      // Line 10 — Adjustments to income from Schedule 1, line 26
      "form-1040.line.10": 11272,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 60409,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 60409,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 13a — Qualified business income deduction from Form 8995 or Form 8995-A
      "form-1040.line.13a": 3753,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 19503,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 40906,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 4673,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 4673,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 4673,
      // Line 23 — Other taxes, including self-employment tax, from Schedule 2, line 21
      "form-1040.line.23": 3673,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 8346,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 3130,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 3130,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 3130,
      // Line 37 — Amount you owe
      "form-1040.line.37": 5216,
    },
  },
};

export function beraExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
