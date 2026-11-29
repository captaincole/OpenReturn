/*
 * gaebril — LOCKED expected values, drafted from the engine's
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
  "form-3115": {
    engineFields: {
      // Line 19a — 1st preceding year ended: month
      "form-3115.2.line.19a_1st_preceding_year_month": 12,
      // Line 19a — 1st preceding year ended: year
      "form-3115.2.line.19a_1st_preceding_year_year": 2024,
      // Line 19a — 2nd preceding year ended: month
      "form-3115.2.line.19a_2nd_preceding_year_month": 12,
      // Line 19a — 2nd preceding year ended: year
      "form-3115.2.line.19a_2nd_preceding_year_year": 2023,
      // Line 19a — 3rd preceding year ended: month
      "form-3115.2.line.19a_3rd_preceding_year_month": 12,
      // Line 19a — 3rd preceding year ended: year
      "form-3115.2.line.19a_3rd_preceding_year_year": 2022,
      // Line 19a — Gross receipts for the 1st preceding year
      "form-3115.2.line.19a_1st_preceding_gross_receipts": 398000,
      // Line 19a — Gross receipts for the 2nd preceding year
      "form-3115.2.line.19a_2nd_preceding_gross_receipts": 371500,
      // Line 19a — Gross receipts for the 3rd preceding year
      "form-3115.2.line.19a_3rd_preceding_gross_receipts": 344250,
      // Line 26 — Enter the section 481(a) adjustment (indicate increase (+) or decrease (-) in in
      "form-3115.3.line.26_section_481a_adjustment": 60000,
      // Line 2a — Income accrued but not received (such as accounts receivable)
      "form-3115.3.scheda_part1.2a_income_accrued_not_received": 71500,
      // Line 2b — Income received or reported before it was earned (such as advanced payments)
      "form-3115.3.scheda_part1.2b_income_received_before_earned": -6000,
      // Line 2c — Expenses accrued but not paid (such as accounts payable)
      "form-3115.3.scheda_part1.2c_expenses_accrued_not_paid": -18200,
      // Line 2d — Prepaid expenses previously deducted
      "form-3115.3.scheda_part1.2d_prepaid_expenses_deducted": 4300,
      // Line 2e — Supplies on hand previously deducted and/or not previously reported
      "form-3115.3.scheda_part1.2e_supplies_on_hand": 2400,
      // Line 2g — Other amounts: amount
      "form-3115.3.scheda_part1.2g_other_amounts": 6000,
      // Line 2h — Net section 481(a) adjustment (combine lines 2a–2g; increase (+) or decrease (-)
      "form-3115.3.scheda_part1.2h_net_section_481a_adjustment": 60000,
    },
  },
  "schedule-c": {
    engineFields: {
      // Line 1 — Gross receipts or sales
      "schedule-c.0.line.1": 412000,
      // Line 3 — Subtract line 2 from line 1
      "schedule-c.0.line.3": 412000,
      // Line 5 — Gross profit. Subtract line 4 from line 3
      "schedule-c.0.line.5": 412000,
      // Line 6 — Other income, including federal and state gasoline or fuel tax credit or refund
      "schedule-c.0.line.6": 18000,
      // Line 7 — Gross income. Add lines 5 and 6
      "schedule-c.0.line.7": 430000,
      // Line 8 — Advertising
      "schedule-c.0.line.8": 3200,
      // Line 18 — Office expense
      "schedule-c.0.line.18": 2100,
      // Line 11 — Contract labor
      "schedule-c.0.line.11": 46000,
      // Line 20b — Rent or lease: Other business property
      "schedule-c.0.line.20b": 24000,
      // Line 22 — Supplies (not included in Part III)
      "schedule-c.0.line.22": 61300,
      // Line 23 — Taxes and licenses
      "schedule-c.0.line.23": 3900,
      // Line 13 — Depreciation and section 179 expense deduction (not included in Part III)
      "schedule-c.0.line.13": 12500,
      // Line 15 — Insurance (other than health)
      "schedule-c.0.line.15": 7800,
      // Line 25 — Utilities
      "schedule-c.0.line.25": 5600,
      // Line 26 — Wages (less employment credits)
      "schedule-c.0.line.26": 98000,
      // Line 17 — Legal and professional services
      "schedule-c.0.line.17": 4400,
      // Line 27b — Other expenses (from line 48)
      "schedule-c.0.line.27b": 10250,
      // Line 28 — Total expenses before expenses for business use of home. Add lines 8 through 27b
      "schedule-c.0.line.28": 279050,
      // Line 29 — Tentative profit or (loss). Subtract line 28 from line 7
      "schedule-c.0.line.29": 150950,
      // Line 31 — Net profit or (loss). Subtract line 30 from line 29
      "schedule-c.0.line.31": 150950,
      // Part V — Other expenses: amount (row 1)
      "schedule-c.1.line.48_amount_1": 1850,
      // Part V — Other expenses: amount (row 2)
      "schedule-c.1.line.48_amount_2": 8400,
      // Line 48 — Total other expenses
      "schedule-c.1.line.48": 10250,
    },
  },
  "schedule-se": {
    engineFields: {
      // Line 2 — Net profit or (loss) from Schedule C, line 31; and Schedule K-1 (Form 1065), box
      "schedule-se.0.line.2": 150950,
      // Line 3 — Combine lines 1a, 1b, and 2
      "schedule-se.0.line.3": 150950,
      // Line 4a — If line 3 is more than zero, multiply line 3 by 92.35% (0.9235). Otherwise, ente
      "schedule-se.0.line.4a": 139402,
      // Line 4c — Combine lines 4a and 4b. If less than $400, stop; you don't owe self-employment
      "schedule-se.0.line.4c": 139402,
      // Line 6 — Add lines 4c and 5b
      "schedule-se.0.line.6": 139402,
      // Line 9 — Subtract line 8d from line 7. If zero or less, enter -0-
      "schedule-se.0.line.9": 176100,
      // Line 10 — Multiply the smaller of line 6 or line 9 by 12.4% (0.124)
      "schedule-se.0.line.10": 17286,
      // Line 11 — Multiply line 6 by 2.9% (0.029)
      "schedule-se.0.line.11": 4043,
      // Line 12 — Self-employment tax. Add lines 10 and 11
      "schedule-se.0.line.12": 21329,
      // Line 13 — Deduction for one-half of self-employment tax. Multiply line 12 by 50% (0.50)
      "schedule-se.0.line.13": 10665,
    },
  },
  "schedule-1": {
    engineFields: {
      // Line 3 — Business income or (loss). Attach Schedule C
      "schedule-1.0.line.3": 150950,
      // Line 10 — Combine lines 1 through 7 and 9. This is your additional income
      "schedule-1.0.line.10": 150950,
      // Line 15 — Deductible part of self-employment tax (attach Schedule SE)
      "schedule-1.1.line.15": 10665,
      // Line 26 — Adjustments to income. Add lines 11 through 23 and 25
      "schedule-1.1.line.26": 10665,
    },
  },
  "form-8995": {
    engineFields: {
      // Line 1i — (c) Qualified business income or (loss)
      "form-8995.0.line.1i_c": 140285,
      // Line 2 — Total qualified business income or (loss). Combine lines 1i through 1v, column (c
      "form-8995.0.line.2": 140285,
      // Line 4 — Total qualified business income. Combine lines 2 and 3. If zero or less, enter -0
      "form-8995.0.line.4": 140285,
      // Line 5 — Qualified business income component. Multiply line 4 by 20% (0.20)
      "form-8995.0.line.5": 28057,
      // Line 10 — Qualified business income deduction before the income limitation. Add lines 5 an
      "form-8995.0.line.10": 28057,
      // Line 11 — Taxable income before qualified business income deduction
      "form-8995.0.line.11": 124535,
      // Line 13 — Subtract line 12 from line 11. If zero or less, enter -0-
      "form-8995.0.line.13": 124535,
      // Line 14 — Income limitation. Multiply line 13 by 20% (0.20)
      "form-8995.0.line.14": 24907,
      // Line 15 — Qualified business income deduction. Enter the smaller of line 10 or line 14
      "form-8995.0.line.15": 24907,
    },
  },
  "schedule-2": {
    engineFields: {
      // Line 4 — Self-employment tax. Attach Schedule SE
      "schedule-2.0.line.4_self_employment_tax": 21329,
      // Line 21 — Add lines 4, 7 through 16, 18, and 19. Total other taxes. Enter here and on Form
      "schedule-2.1.line.21_total_other_taxes": 21329,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 8 — Additional income from Schedule 1, line 10
      "form-1040.line.8": 150950,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 150950,
      // Line 10 — Adjustments to income from Schedule 1, line 26
      "form-1040.line.10": 10665,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 140285,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 140285,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 13a — Qualified business income deduction from Form 8995 or Form 8995-A
      "form-1040.line.13a": 24907,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 40657,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 99628,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 16832,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 16832,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 16832,
      // Line 23 — Other taxes, including self-employment tax, from Schedule 2, line 21
      "form-1040.line.23": 21329,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 38161,
      // Line 37 — Amount you owe
      "form-1040.line.37": 38161,
    },
  },
};

export function gaebrilExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
