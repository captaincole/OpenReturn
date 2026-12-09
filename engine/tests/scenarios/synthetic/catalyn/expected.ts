/*
 * catalyn — LOCKED expected values, drafted from the engine's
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
  "form-8858-schedule-m": {
    engineFields: {
      // Line 3, column (c) — Compensation received for certain services
      "form-8858-schedule-m.0.line.3_col_c": 120060,
      // Line 4, column (c) — Commissions received
      "form-8858-schedule-m.0.line.4_col_c": 3006,
      // Line 5, column (c) — Rents, royalties, and license fees received
      "form-8858-schedule-m.0.line.5_col_c": 40020,
      // Line 7, column (c) — Interest received
      "form-8858-schedule-m.0.line.7_col_c": 2001,
      // Line 8, column (c) — Loan guarantee fees received
      "form-8858-schedule-m.0.line.8_col_c": 1001,
      // Line 9, column (c) — Other
      "form-8858-schedule-m.0.line.9_col_c": 1789,
      // Line 10, column (c) — Add lines 1 through 9
      "form-8858-schedule-m.0.line.10_col_c": 167877,
      // Line 12, column (c) — Purchases of tangible property other than inventory
      "form-8858-schedule-m.0.line.12_col_c": 2401,
      // Line 14, column (c) — Compensation paid for certain services
      "form-8858-schedule-m.0.line.14_col_c": 20010,
      // Line 15, column (c) — Commissions paid
      "form-8858-schedule-m.0.line.15_col_c": 5003,
      // Line 16, column (c) — Rents, royalties, and license fees paid
      "form-8858-schedule-m.0.line.16_col_c": 12006,
      // Line 17, column (c) — Interest paid
      "form-8858-schedule-m.0.line.17_col_c": 1001,
      // Line 18, column (c) — Loan guarantee fees paid
      "form-8858-schedule-m.0.line.18_col_c": 500,
      // Line 19, column (c) — Add lines 11 through 18
      "form-8858-schedule-m.0.line.19_col_c": 40921,
      // Line 20, column (c) — Amounts borrowed
      "form-8858-schedule-m.0.line.20_col_c": 30015,
      // Line 21, column (c) — Amounts loaned
      "form-8858-schedule-m.0.line.21_col_c": 50025,
    },
    renderedText: {
      "form-8858-schedule-m.0.header.1_filer_name": "Catalyn Ferrisdale",
      "form-8858-schedule-m.0.header.2_filer_identifying_number": "400-00-8859",
      "form-8858-schedule-m.0.header.4_fde_fb_us_identifying_number": "98-0008859",
      "form-8858-schedule-m.0.header.5_fde_fb_reference_id": "FERRISDALE2019",
      "form-8858-schedule-m.0.header.6_tax_owner_name": "Catalyn Ferrisdale",
      "form-8858-schedule-m.0.header.7_tax_owner_us_identifying_number": "400-00-8859",
      "form-8858-schedule-m.0.header.8_functional_currency_exchange_rate": "CAD 1.3973",
    },
    // A U.S. tax owner's column (b) is blank when the filer is the tax owner (schedule-m-form::b04).
    renderedBlank: ["form-8858-schedule-m.0.line.3_col_b", "form-8858-schedule-m.0.line.10_col_b"],
    renderedChecked: ["form-8858-schedule-m.0.header.column_set_us_tax_owner"],
  },
  "form-8858": {
    engineFields: {
      // Schedule C, line 5, Functional currency — Interest
      "form-8858.1.sched_c.5_col_functional_currency": 2796,
      // Schedule C, line 5, U.S. dollars — Interest
      "form-8858.1.sched_c.5_col_us_dollars": 2001,
      // Schedule C, line 6, Functional currency — Gross rents, royalties, and license fees
      "form-8858.1.sched_c.6_col_functional_currency": 55920,
      // Schedule C, line 6, U.S. dollars — Gross rents, royalties, and license fees
      "form-8858.1.sched_c.6_col_us_dollars": 40020,
      // Schedule C, line 7, Functional currency — Gross income from performance of services
      "form-8858.1.sched_c.7_col_functional_currency": 447360,
      // Schedule C, line 7, U.S. dollars — Gross income from performance of services
      "form-8858.1.sched_c.7_col_us_dollars": 320160,
      // Schedule C, line 9, Functional currency — Other income
      "form-8858.1.sched_c.9_col_functional_currency": 8098,
      // Schedule C, line 9, U.S. dollars — Other income
      "form-8858.1.sched_c.9_col_us_dollars": 5795,
      // Schedule C, line 10, Functional currency — Total income (add lines 3 through 9)
      "form-8858.1.sched_c.10_col_functional_currency": 514174,
      // Schedule C, line 10, U.S. dollars — Total income (add lines 3 through 9)
      "form-8858.1.sched_c.10_col_us_dollars": 367976,
      // Schedule C, line 11, Functional currency — Total deductions (exclude income tax expense)
      "form-8858.1.sched_c.11_col_functional_currency": 252898,
      // Schedule C, line 11, U.S. dollars — Total deductions (exclude income tax expense)
      "form-8858.1.sched_c.11_col_us_dollars": 180990,
      // Schedule C, line 12, Functional currency — Income tax expense
      "form-8858.1.sched_c.12_col_functional_currency": 41940,
      // Schedule C, line 12, U.S. dollars — Income tax expense
      "form-8858.1.sched_c.12_col_us_dollars": 30015,
      // Schedule C, line 14, Functional currency — Net income (loss) per books
      "form-8858.1.sched_c.14_col_functional_currency": 219336,
      // Schedule C, line 14, U.S. dollars — Net income (loss) per books
      "form-8858.1.sched_c.14_col_us_dollars": 156971,
      // Schedule F, line 1, column (a) — Cash and other current assets, beginning of annual accoun
      "form-8858.1.sched_f.1_col_a": 40000,
      // Schedule F, line 1, column (b) — Cash and other current assets, end of annual accounting p
      "form-8858.1.sched_f.1_col_b": 60000,
      // Schedule F, line 2, column (a) — Other assets, beginning of annual accounting period
      "form-8858.1.sched_f.2_col_a": 10000,
      // Schedule F, line 2, column (b) — Other assets, end of annual accounting period
      "form-8858.1.sched_f.2_col_b": 12000,
      // Schedule F, line 3, column (a) — Total assets, beginning of annual accounting period
      "form-8858.1.sched_f.3_col_a": 50000,
      // Schedule F, line 3, column (b) — Total assets, end of annual accounting period
      "form-8858.1.sched_f.3_col_b": 72000,
      // Schedule F, line 4, column (a) — Liabilities, beginning of annual accounting period
      "form-8858.1.sched_f.4_col_a": 5000,
      // Schedule F, line 4, column (b) — Liabilities, end of annual accounting period
      "form-8858.1.sched_f.4_col_b": 8000,
      // Schedule F, line 5, column (a) — Owner's equity, beginning of annual accounting period
      "form-8858.1.sched_f.5_col_a": 45000,
      // Schedule F, line 5, column (b) — Owner's equity, end of annual accounting period
      "form-8858.1.sched_f.5_col_b": 64000,
      // Schedule F, line 6, column (a) — Total liabilities and owner's equity, beginning of annual
      "form-8858.1.sched_f.6_col_a": 50000,
      // Schedule F, line 6, column (b) — Total liabilities and owner's equity, end of annual accou
      "form-8858.1.sched_f.6_col_b": 72000,
      // Line 1 — Current year net income (loss) per foreign books of account
      "form-8858.3.sched_h.1_net_income_loss_foreign_books": 219336,
      // Line 2 — Total net additions
      "form-8858.3.sched_h.2_total_net_additions": 41940,
      // Line 4 — Current earnings and profits (or taxable income) (line 1 plus line 2 minus line 3
      "form-8858.3.sched_h.4_current_earnings_and_profits": 261276,
      // Line 6 — Combine lines 4 and 5
      "form-8858.3.sched_h.6_combine_lines_4_and_5": 261276,
      // Line 7 — Current earnings and profits (or taxable income) in U.S. dollars (line 6 translat
      "form-8858.3.sched_h.7_earnings_profits_us_dollars": 186986,
      // Row 1, column (c) — Foreign currency
      "form-8858.3.sched_j.row_1_col_c": 41940,
      // Row 1, column (e) — U.S. dollars
      "form-8858.3.sched_j.row_1_col_e": 30015,
      // Row 1, column (f) — Foreign branch
      "form-8858.3.sched_j.row_1_col_f": 30015,
      // Totals, column (e) — U.S. dollars
      "form-8858.3.sched_j.total_col_e": 30015,
      // Totals, column (f) — Foreign branch
      "form-8858.3.sched_j.total_col_f": 30015,
    },
  },
  "schedule-c": {
    engineFields: {
      // Line 1 — Gross receipts or sales
      "schedule-c.0.line.1": 360000,
      // Line 3 — Subtract line 2 from line 1
      "schedule-c.0.line.3": 360000,
      // Line 5 — Gross profit. Subtract line 4 from line 3
      "schedule-c.0.line.5": 360000,
      // Line 6 — Other income, including federal and state gasoline or fuel tax credit or refund
      "schedule-c.0.line.6": 7793,
      // Line 7 — Gross income. Add lines 5 and 6
      "schedule-c.0.line.7": 367793,
      // Line 18 — Office expense
      "schedule-c.0.line.18": 10000,
      // Line 10 — Commissions and fees
      "schedule-c.0.line.10": 5000,
      // Line 20a — Rent or lease: Vehicles, machinery, and equipment
      "schedule-c.0.line.20a": 12000,
      // Line 11 — Contract labor
      "schedule-c.0.line.11": 20000,
      // Line 20b — Rent or lease: Other business property
      "schedule-c.0.line.20b": 30000,
      // Line 22 — Supplies (not included in Part III)
      "schedule-c.0.line.22": 2400,
      // Line 26 — Wages (less employment credits)
      "schedule-c.0.line.26": 100000,
      // Line 16b — Interest: Other
      "schedule-c.0.line.16b": 1000,
      // Line 27b — Other expenses (from line 48)
      "schedule-c.0.line.27b": 500,
      // Line 28 — Total expenses before expenses for business use of home. Add lines 8 through 27b
      "schedule-c.0.line.28": 180900,
      // Line 29 — Tentative profit or (loss). Subtract line 28 from line 7
      "schedule-c.0.line.29": 186893,
      // Line 31 — Net profit or (loss). Subtract line 30 from line 29
      "schedule-c.0.line.31": 186893,
      // Part V — Other expenses: amount (row 1)
      "schedule-c.1.line.48_amount_1": 500,
      // Line 48 — Total other expenses
      "schedule-c.1.line.48": 500,
    },
  },
  "schedule-se": {
    engineFields: {
      // Line 2 — Net profit or (loss) from Schedule C, line 31; and Schedule K-1 (Form 1065), box
      "schedule-se.0.line.2": 186893,
      // Line 3 — Combine lines 1a, 1b, and 2
      "schedule-se.0.line.3": 186893,
      // Line 4a — If line 3 is more than zero, multiply line 3 by 92.35% (0.9235). Otherwise, ente
      "schedule-se.0.line.4a": 172596,
      // Line 4c — Combine lines 4a and 4b. If less than $400, stop; you don't owe self-employment
      "schedule-se.0.line.4c": 172596,
      // Line 6 — Add lines 4c and 5b
      "schedule-se.0.line.6": 172596,
      // Line 9 — Subtract line 8d from line 7. If zero or less, enter -0-
      "schedule-se.0.line.9": 176100,
      // Line 10 — Multiply the smaller of line 6 or line 9 by 12.4% (0.124)
      "schedule-se.0.line.10": 21402,
      // Line 11 — Multiply line 6 by 2.9% (0.029)
      "schedule-se.0.line.11": 5005,
      // Line 12 — Self-employment tax. Add lines 10 and 11
      "schedule-se.0.line.12": 26407,
      // Line 13 — Deduction for one-half of self-employment tax. Multiply line 12 by 50% (0.50)
      "schedule-se.0.line.13": 13204,
    },
  },
  "schedule-1": {
    engineFields: {
      // Line 3 — Business income or (loss). Attach Schedule C
      "schedule-1.0.line.3": 186893,
      // Line 10 — Combine lines 1 through 7 and 9. This is your additional income
      "schedule-1.0.line.10": 186893,
      // Line 15 — Deductible part of self-employment tax (attach Schedule SE)
      "schedule-1.1.line.15": 13204,
      // Line 26 — Adjustments to income. Add lines 11 through 23 and 25
      "schedule-1.1.line.26": 13204,
    },
  },
  "schedule-2": {
    engineFields: {
      // Line 4 — Self-employment tax. Attach Schedule SE
      "schedule-2.0.line.4_self_employment_tax": 26407,
      // Line 21 — Add lines 4, 7 through 16, 18, and 19. Total other taxes. Enter here and on Form
      "schedule-2.1.line.21_total_other_taxes": 26407,
    },
  },
  "form-8995": {
    engineFields: {
      // Line 1i — (c) Qualified business income or (loss)
      "form-8995.0.line.1i_c": 173689,
      // Line 2 — Total qualified business income or (loss). Combine lines 1i through 1v, column (c
      "form-8995.0.line.2": 173689,
      // Line 4 — Total qualified business income. Combine lines 2 and 3. If zero or less, enter -0
      "form-8995.0.line.4": 173689,
      // Line 5 — Qualified business income component. Multiply line 4 by 20% (0.20)
      "form-8995.0.line.5": 34738,
      // Line 10 — Qualified business income deduction before the income limitation. Add lines 5 an
      "form-8995.0.line.10": 34738,
      // Line 11 — Taxable income before qualified business income deduction
      "form-8995.0.line.11": 157939,
      // Line 13 — Subtract line 12 from line 11. If zero or less, enter -0-
      "form-8995.0.line.13": 157939,
      // Line 14 — Income limitation. Multiply line 13 by 20% (0.20)
      "form-8995.0.line.14": 31588,
      // Line 15 — Qualified business income deduction. Enter the smaller of line 10 or line 14
      "form-8995.0.line.15": 31588,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 8 — Additional income from Schedule 1, line 10
      "form-1040.line.8": 186893,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 186893,
      // Line 10 — Adjustments to income from Schedule 1, line 26
      "form-1040.line.10": 13204,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 173689,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 173689,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 13a — Qualified business income deduction from Form 8995 or Form 8995-A
      "form-1040.line.13a": 31588,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 47338,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 126351,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 23171,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 23171,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 23171,
      // Line 23 — Other taxes, including self-employment tax, from Schedule 2, line 21
      "form-1040.line.23": 26407,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 49578,
      // Line 26 — 2025 estimated tax payments and amount applied from 2024 return
      "form-1040.line.26": 40000,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 40000,
      // Line 37 — Amount you owe
      "form-1040.line.37": 9578,
    },
  },
};

export function catalynExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
