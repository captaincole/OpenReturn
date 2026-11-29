/*
 * fain — LOCKED expected values, drafted from the engine's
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
  "form-8689": {
    engineFields: {
      // Line 1 — Wages, salaries, tips, etc.
      "form-8689.0.line.1_wages_salaries_tips": 18000,
      // Line 2 — Taxable interest
      "form-8689.0.line.2_taxable_interest": 1200,
      // Line 3 — Ordinary dividends
      "form-8689.0.line.3_ordinary_dividends": 800,
      // Line 6 — Business income or (loss)
      "form-8689.0.line.6_business_income_loss": 15000,
      // Line 16 — Add lines 1 through 15. This is your total USVI income
      "form-8689.0.line.16_total_usvi_income": 35000,
      // Line 21 — Deductible part of self-employment tax
      "form-8689.0.line.21_deductible_se_tax": 1060,
      // Line 24 — Penalty on early withdrawal of savings
      "form-8689.0.line.24_early_withdrawal_penalty": 150,
      // Line 25 — IRA deduction
      "form-8689.0.line.25_ira_deduction": 1702,
      // Line 29 — Add lines 17 through 28
      "form-8689.0.line.29_total_adjustments": 2912,
      // Line 30 — Subtract line 29 from line 16. This is your USVI adjusted gross income
      "form-8689.0.line.30_usvi_agi": 32088,
      // Line 31 — Enter the amount from the total tax line on your tax return
      "form-8689.0.line.31_total_tax": 13469,
      // Line 32 — Enter total of certain amounts (see instructions on page 4)
      "form-8689.0.line.32_certain_amounts": 3391,
      // Line 33 — Subtract line 32 from line 31
      "form-8689.0.line.33_tax_after_certain_amounts": 10078,
      // Line 34 — Enter the amount from the adjusted gross income line on your tax return
      "form-8689.0.line.34_total_agi": 89154,
      // Line 36 — Multiply line 33 by line 35. This is your tax allocated to the USVI
      "form-8689.0.line.36_tax_allocated_to_usvi": 3628,
      // Line 37 — Income tax withheld by the USVI
      "form-8689.0.line.37_usvi_income_tax_withheld": 1900,
      // Line 38 — 2025 estimated tax payments and amount applied from 2024 return
      "form-8689.0.line.38_estimated_tax_payments": 1000,
      // Line 39 — Amount paid with Form 4868 (extension request)
      "form-8689.0.line.39_form_4868_payment": 400,
      // Line 40 — Add lines 37 through 39. These are your total payments to the USVI
      "form-8689.0.line.40_total_payments_to_usvi": 3300,
      // Line 41 — Enter the smaller of line 36 or line 40
      "form-8689.0.line.41_smaller_of_36_or_40": 3300,
      // Line 45 — Amount you owe to the USVI
      "form-8689.0.line.45_amount_you_owe_usvi": 328,
      // Line 46 — Enter the amount from line 45 that you will pay when you file your income tax re
      "form-8689.0.line.46_amount_to_pay_with_return": 328,
    },
    // Line 35: 32,088 / 89,154 = .35992, rounded to .360; the whole-number box stays blank.
    renderedText: {
      "form-8689.0.header.name": "Fain Kessaly",
      "form-8689.0.header.ssn": "400-00-8689",
      "form-8689.0.line.35_usvi_ratio_decimal": "360",
    },
    renderedBlank: [
      "form-8689.0.line.35_usvi_ratio_whole",
      "form-8689.0.line.42_overpayment_to_usvi",
    ],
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
      "schedule-c.0.line.22": 2500,
      // Line 15 — Insurance (other than health)
      "schedule-c.0.line.15": 1500,
      // Line 25 — Utilities
      "schedule-c.0.line.25": 2000,
      // Line 28 — Total expenses before expenses for business use of home. Add lines 8 through 27b
      "schedule-c.0.line.28": 6000,
      // Line 29 — Tentative profit or (loss). Subtract line 28 from line 7
      "schedule-c.0.line.29": 24000,
      // Line 31 — Net profit or (loss). Subtract line 30 from line 29
      "schedule-c.0.line.31": 24000,
    },
  },
  "schedule-se": {
    engineFields: {
      // Line 2 — Net profit or (loss) from Schedule C, line 31; and Schedule K-1 (Form 1065), box
      "schedule-se.0.line.2": 24000,
      // Line 3 — Combine lines 1a, 1b, and 2
      "schedule-se.0.line.3": 24000,
      // Line 4a — If line 3 is more than zero, multiply line 3 by 92.35% (0.9235). Otherwise, ente
      "schedule-se.0.line.4a": 22164,
      // Line 4c — Combine lines 4a and 4b. If less than $400, stop; you don't owe self-employment
      "schedule-se.0.line.4c": 22164,
      // Line 6 — Add lines 4c and 5b
      "schedule-se.0.line.6": 22164,
      // Line 8a — Total social security wages and tips (total of boxes 3 and 7 on Form(s) W-2) and
      "schedule-se.0.line.8a": 70000,
      // Line 8d — Add lines 8a, 8b, and 8c
      "schedule-se.0.line.8d": 70000,
      // Line 9 — Subtract line 8d from line 7. If zero or less, enter -0-
      "schedule-se.0.line.9": 106100,
      // Line 10 — Multiply the smaller of line 6 or line 9 by 12.4% (0.124)
      "schedule-se.0.line.10": 2748,
      // Line 11 — Multiply line 6 by 2.9% (0.029)
      "schedule-se.0.line.11": 643,
      // Line 12 — Self-employment tax. Add lines 10 and 11
      "schedule-se.0.line.12": 3391,
      // Line 13 — Deduction for one-half of self-employment tax. Multiply line 12 by 50% (0.50)
      "schedule-se.0.line.13": 1696,
    },
  },
  "form-8995": {
    engineFields: {
      // Line 1i — (c) Qualified business income or (loss)
      "form-8995.0.line.1i_c": 22304,
      // Line 2 — Total qualified business income or (loss). Combine lines 1i through 1v, column (c
      "form-8995.0.line.2": 22304,
      // Line 4 — Total qualified business income. Combine lines 2 and 3. If zero or less, enter -0
      "form-8995.0.line.4": 22304,
      // Line 5 — Qualified business income component. Multiply line 4 by 20% (0.20)
      "form-8995.0.line.5": 4461,
      // Line 10 — Qualified business income deduction before the income limitation. Add lines 5 an
      "form-8995.0.line.10": 4461,
      // Line 11 — Taxable income before qualified business income deduction
      "form-8995.0.line.11": 73404,
      // Line 13 — Subtract line 12 from line 11. If zero or less, enter -0-
      "form-8995.0.line.13": 73404,
      // Line 14 — Income limitation. Multiply line 13 by 20% (0.20)
      "form-8995.0.line.14": 14681,
      // Line 15 — Qualified business income deduction. Enter the smaller of line 10 or line 14
      "form-8995.0.line.15": 4461,
    },
  },
  "schedule-1": {
    engineFields: {
      // Line 3 — Business income or (loss). Attach Schedule C
      "schedule-1.0.line.3": 24000,
      // Line 10 — Combine lines 1 through 7 and 9. This is your additional income
      "schedule-1.0.line.10": 24000,
      // Line 15 — Deductible part of self-employment tax (attach Schedule SE)
      "schedule-1.1.line.15": 1696,
      // Line 18 — Penalty on early withdrawal of savings
      "schedule-1.1.line.18": 150,
      // Line 20 — IRA deduction
      "schedule-1.1.line.20": 5000,
      // Line 26 — Adjustments to income. Add lines 11 through 23 and 25
      "schedule-1.1.line.26": 6846,
    },
  },
  "schedule-2": {
    engineFields: {
      // Line 4 — Self-employment tax. Attach Schedule SE
      "schedule-2.0.line.4_self_employment_tax": 3391,
      // Line 21 — Add lines 4, 7 through 16, 18, and 19. Total other taxes. Enter here and on Form
      "schedule-2.1.line.21_total_other_taxes": 3391,
    },
  },
  "schedule-3": {
    engineFields: {
      // Line 13z — Other refundable credits amount
      "schedule-3.0.line.13z_amount": 3628,
      // Line 14 — Total other payments or refundable credits. Add lines 13a through 13z
      "schedule-3.0.line.14": 3628,
      // Line 15 — Add lines 9 through 12 and 14. Enter here and on Form 1040, line 31
      "schedule-3.0.line.15": 3628,
    },
    // Line 13z: "Enter 'Form 8689' and the amount paid" (Form 8689 lines 41 + 46: 3,300 + 328).
    renderedText: { "schedule-3.0.line.13z_description": "Form 8689" },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 70000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 70000,
      // Line 2b — Taxable interest
      "form-1040.line.2b": 1200,
      // Line 3b — Ordinary dividends
      "form-1040.line.3b": 800,
      // Line 8 — Additional income from Schedule 1, line 10
      "form-1040.line.8": 24000,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 96000,
      // Line 10 — Adjustments to income from Schedule 1, line 26
      "form-1040.line.10": 6846,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 89154,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 89154,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 13a — Qualified business income deduction from Form 8995 or Form 8995-A
      "form-1040.line.13a": 4461,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 20211,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 68943,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 10078,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 10078,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 10078,
      // Line 23 — Other taxes, including self-employment tax, from Schedule 2, line 21
      "form-1040.line.23": 3391,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 13469,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 10000,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 10000,
      // Line 31 — Amount from Schedule 3, line 15
      "form-1040.line.31": 3628,
      // Line 32 — Add lines 27a, 28, 29, 30, and 31. Total other payments and refundable credits
      "form-1040.line.32": 3628,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 13628,
      // Line 34 — If line 33 is more than line 24, the amount you overpaid
      "form-1040.line.34": 159,
      // Line 35a — Amount of line 34 you want refunded to you
      "form-1040.line.35a": 159,
    },
  },
};

export function fainExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
