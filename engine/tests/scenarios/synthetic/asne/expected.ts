/*
 * asne — LOCKED expected values, drafted from the engine's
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
  "form-8858": {
    engineFields: {
      // Schedule C, line 1, Functional currency — Gross receipts or sales (net of returns and allo
      "form-8858.1.sched_c.1_col_functional_currency": 1558800,
      // Schedule C, line 1, U.S. dollars — Gross receipts or sales (net of returns and allowances)
      "form-8858.1.sched_c.1_col_us_dollars": 150000,
      // Schedule C, line 2, Functional currency — Cost of goods sold
      "form-8858.1.sched_c.2_col_functional_currency": 311760,
      // Schedule C, line 2, U.S. dollars — Cost of goods sold
      "form-8858.1.sched_c.2_col_us_dollars": 30000,
      // Schedule C, line 3, Functional currency — Gross profit (subtract line 2 from line 1)
      "form-8858.1.sched_c.3_col_functional_currency": 1247040,
      // Schedule C, line 3, U.S. dollars — Gross profit (subtract line 2 from line 1)
      "form-8858.1.sched_c.3_col_us_dollars": 120000,
      // Schedule C, line 6, Functional currency — Gross rents, royalties, and license fees
      "form-8858.1.sched_c.6_col_functional_currency": 207840,
      // Schedule C, line 6, U.S. dollars — Gross rents, royalties, and license fees
      "form-8858.1.sched_c.6_col_us_dollars": 20000,
      // Schedule C, line 7, Functional currency — Gross income from performance of services
      "form-8858.1.sched_c.7_col_functional_currency": 103920,
      // Schedule C, line 7, U.S. dollars — Gross income from performance of services
      "form-8858.1.sched_c.7_col_us_dollars": 10000,
      // Schedule C, line 8, Functional currency — Foreign currency gain (loss)
      "form-8858.1.sched_c.8_col_functional_currency": -10392,
      // Schedule C, line 8, U.S. dollars — Foreign currency gain (loss)
      "form-8858.1.sched_c.8_col_us_dollars": -1000,
      // Schedule C, line 9, Functional currency — Other income
      "form-8858.1.sched_c.9_col_functional_currency": 5196,
      // Schedule C, line 9, U.S. dollars — Other income
      "form-8858.1.sched_c.9_col_us_dollars": 500,
      // Schedule C, line 10, Functional currency — Total income (add lines 3 through 9)
      "form-8858.1.sched_c.10_col_functional_currency": 1553604,
      // Schedule C, line 10, U.S. dollars — Total income (add lines 3 through 9)
      "form-8858.1.sched_c.10_col_us_dollars": 149500,
      // Schedule C, line 11, Functional currency — Total deductions (exclude income tax expense)
      "form-8858.1.sched_c.11_col_functional_currency": 831360,
      // Schedule C, line 11, U.S. dollars — Total deductions (exclude income tax expense)
      "form-8858.1.sched_c.11_col_us_dollars": 80000,
      // Schedule C, line 12, Functional currency — Income tax expense
      "form-8858.1.sched_c.12_col_functional_currency": 160000,
      // Schedule C, line 12, U.S. dollars — Income tax expense
      "form-8858.1.sched_c.12_col_us_dollars": 15396,
      // Schedule C, line 13, Functional currency — Other adjustments
      "form-8858.1.sched_c.13_col_functional_currency": 10392,
      // Schedule C, line 13, U.S. dollars — Other adjustments
      "form-8858.1.sched_c.13_col_us_dollars": 1000,
      // Schedule C, line 14, Functional currency — Net income (loss) per books
      "form-8858.1.sched_c.14_col_functional_currency": 572636,
      // Schedule C, line 14, U.S. dollars — Net income (loss) per books
      "form-8858.1.sched_c.14_col_us_dollars": 55104,
      // Schedule C-1, line 1, column (a) — Remittances from the FDE or FB, amount stated in functi
      "form-8858.1.sched_c1.1_col_a": 415680,
      // Schedule C-1, line 1, column (b) — Remittances from the FDE or FB, amount stated in functi
      "form-8858.1.sched_c1.1_col_b": 40594,
      // Schedule C-1, line 2, column (b) — Section 987 gain (loss) recognized by recipient, amount
      "form-8858.1.sched_c1.2_col_b": 320,
      // Schedule F, line 1, column (a) — Cash and other current assets, beginning of annual accoun
      "form-8858.1.sched_f.1_col_a": 30000,
      // Schedule F, line 1, column (b) — Cash and other current assets, end of annual accounting p
      "form-8858.1.sched_f.1_col_b": 41500,
      // Schedule F, line 2, column (a) — Other assets, beginning of annual accounting period
      "form-8858.1.sched_f.2_col_a": 12000,
      // Schedule F, line 2, column (b) — Other assets, end of annual accounting period
      "form-8858.1.sched_f.2_col_b": 10500,
      // Schedule F, line 3, column (a) — Total assets, beginning of annual accounting period
      "form-8858.1.sched_f.3_col_a": 42000,
      // Schedule F, line 3, column (b) — Total assets, end of annual accounting period
      "form-8858.1.sched_f.3_col_b": 52000,
      // Schedule F, line 4, column (a) — Liabilities, beginning of annual accounting period
      "form-8858.1.sched_f.4_col_a": 9000,
      // Schedule F, line 4, column (b) — Liabilities, end of annual accounting period
      "form-8858.1.sched_f.4_col_b": 11200,
      // Schedule F, line 5, column (a) — Owner's equity, beginning of annual accounting period
      "form-8858.1.sched_f.5_col_a": 33000,
      // Schedule F, line 5, column (b) — Owner's equity, end of annual accounting period
      "form-8858.1.sched_f.5_col_b": 40800,
      // Schedule F, line 6, column (a) — Total liabilities and owner's equity, beginning of annual
      "form-8858.1.sched_f.6_col_a": 42000,
      // Schedule F, line 6, column (b) — Total liabilities and owner's equity, end of annual accou
      "form-8858.1.sched_f.6_col_b": 52000,
      // Line 1 — Current year net income (loss) per foreign books of account
      "form-8858.3.sched_h.1_net_income_loss_foreign_books": 572636,
      // Line 2 — Total net additions
      "form-8858.3.sched_h.2_total_net_additions": 160000,
      // Line 3 — Total net subtractions
      "form-8858.3.sched_h.3_total_net_subtractions": 10392,
      // Line 4 — Current earnings and profits (or taxable income) (line 1 plus line 2 minus line 3
      "form-8858.3.sched_h.4_current_earnings_and_profits": 722244,
      // Line 6 — Combine lines 4 and 5
      "form-8858.3.sched_h.6_combine_lines_4_and_5": 722244,
      // Line 7 — Current earnings and profits (or taxable income) in U.S. dollars (line 6 translat
      "form-8858.3.sched_h.7_earnings_profits_us_dollars": 69500,
      // Row 1, column (c) — Foreign currency
      "form-8858.3.sched_j.row_1_col_c": 160000,
      // Row 1, column (e) — U.S. dollars
      "form-8858.3.sched_j.row_1_col_e": 15396,
      // Row 1, column (f) — Foreign branch
      "form-8858.3.sched_j.row_1_col_f": 15396,
      // Row 2, column (c) — Foreign currency
      "form-8858.3.sched_j.row_2_col_c": 4195,
      // Row 2, column (e) — U.S. dollars
      "form-8858.3.sched_j.row_2_col_e": 750,
      // Row 2, column (f) — Foreign branch
      "form-8858.3.sched_j.row_2_col_f": 750,
      // Totals, column (e) — U.S. dollars
      "form-8858.3.sched_j.total_col_e": 16146,
      // Totals, column (f) — Foreign branch
      "form-8858.3.sched_j.total_col_f": 16146,
    },
    // Added by hand: the text lines and the boxes the README's hand check names.
    renderedText: {
      "form-8858.0.header.period_beginning_month_day": "01/01",
      "form-8858.0.header.period_ending_month_day": "12/31",
      "form-8858.0.header.filer_name": "Asne Thorvik",
      "form-8858.0.header.filer_identifying_number": "400-00-8858",
      "form-8858.0.line.1b1_us_identifying_number": "98-0008858",
      "form-8858.0.line.1b2_reference_id_number": "NORDLYS2021",
      "form-8858.0.line.1e_effective_date_as_fde": "05/10/2021",
      "form-8858.0.line.1g_principal_business_country": "NO",
      "form-8858.0.line.1h_business_activity_code": "541370",
      "form-8858.0.line.1j_functional_currency": "NOK",
      "form-8858.3.sched_h.8_exchange_rate_line_7": "10.3920",
      "form-8858.3.sched_j.row_1_col_a": "NO",
      "form-8858.3.sched_j.row_1_col_b": "2025-12-31",
      "form-8858.3.sched_j.row_1_col_d": "10.3920",
      "form-8858.3.sched_j.row_2_col_a": "BR",
      "form-8858.3.sched_j.row_2_col_d": "5.5930",
    },
    renderedChecked: [
      "form-8858.0.header.check_fde_of_us_person",
      "form-8858.1.sched_c.average_exchange_rate_box",
      "form-8858.1.sched_c1.4_yes",
      "form-8858.1.sched_c1.5_no",
      "form-8858.1.sched_g.1_no",
      "form-8858.1.sched_g.2_no",
      "form-8858.1.sched_g.4_no",
      "form-8858.1.sched_g.5_no",
      "form-8858.2.sched_g.6_yes",
      "form-8858.2.sched_g.14a_no",
    ],
  },
  "schedule-c": {
    engineFields: {
      // Line 1 — Gross receipts or sales
      "schedule-c.0.line.1": 180000,
      // Line 3 — Subtract line 2 from line 1
      "schedule-c.0.line.3": 180000,
      // Line 5 — Gross profit. Subtract line 4 from line 3
      "schedule-c.0.line.5": 180000,
      // Line 6 — Other income, including federal and state gasoline or fuel tax credit or refund
      "schedule-c.0.line.6": 500,
      // Line 7 — Gross income. Add lines 5 and 6
      "schedule-c.0.line.7": 180500,
      // Line 8 — Advertising
      "schedule-c.0.line.8": 5000,
      // Line 11 — Contract labor
      "schedule-c.0.line.11": 30000,
      // Line 20b — Rent or lease: Other business property
      "schedule-c.0.line.20b": 20000,
      // Line 22 — Supplies (not included in Part III)
      "schedule-c.0.line.22": 5000,
      // Line 24a — Travel and meals: Travel
      "schedule-c.0.line.24a": 3000,
      // Line 15 — Insurance (other than health)
      "schedule-c.0.line.15": 2000,
      // Line 25 — Utilities
      "schedule-c.0.line.25": 1000,
      // Line 26 — Wages (less employment credits)
      "schedule-c.0.line.26": 40000,
      // Line 17 — Legal and professional services
      "schedule-c.0.line.17": 4000,
      // Line 27b — Other expenses (from line 48)
      "schedule-c.0.line.27b": 1000,
      // Line 28 — Total expenses before expenses for business use of home. Add lines 8 through 27b
      "schedule-c.0.line.28": 111000,
      // Line 29 — Tentative profit or (loss). Subtract line 28 from line 7
      "schedule-c.0.line.29": 69500,
      // Line 31 — Net profit or (loss). Subtract line 30 from line 29
      "schedule-c.0.line.31": 69500,
      // Part V — Other expenses: amount (row 1)
      "schedule-c.1.line.48_amount_1": 1000,
      // Line 48 — Total other expenses
      "schedule-c.1.line.48": 1000,
    },
  },
  "schedule-se": {
    engineFields: {
      // Line 2 — Net profit or (loss) from Schedule C, line 31; and Schedule K-1 (Form 1065), box
      "schedule-se.0.line.2": 69500,
      // Line 3 — Combine lines 1a, 1b, and 2
      "schedule-se.0.line.3": 69500,
      // Line 4a — If line 3 is more than zero, multiply line 3 by 92.35% (0.9235). Otherwise, ente
      "schedule-se.0.line.4a": 64183,
      // Line 4c — Combine lines 4a and 4b. If less than $400, stop; you don't owe self-employment
      "schedule-se.0.line.4c": 64183,
      // Line 6 — Add lines 4c and 5b
      "schedule-se.0.line.6": 64183,
      // Line 9 — Subtract line 8d from line 7. If zero or less, enter -0-
      "schedule-se.0.line.9": 176100,
      // Line 10 — Multiply the smaller of line 6 or line 9 by 12.4% (0.124)
      "schedule-se.0.line.10": 7959,
      // Line 11 — Multiply line 6 by 2.9% (0.029)
      "schedule-se.0.line.11": 1861,
      // Line 12 — Self-employment tax. Add lines 10 and 11
      "schedule-se.0.line.12": 9820,
      // Line 13 — Deduction for one-half of self-employment tax. Multiply line 12 by 50% (0.50)
      "schedule-se.0.line.13": 4910,
    },
  },
  "schedule-1": {
    engineFields: {
      // Line 3 — Business income or (loss). Attach Schedule C
      "schedule-1.0.line.3": 69500,
      // Line 8z — Other income amount
      "schedule-1.0.line.8z": 320,
      // Line 9 — Total other income. Add lines 8a through 8z
      "schedule-1.0.line.9": 320,
      // Line 10 — Combine lines 1 through 7 and 9. This is your additional income
      "schedule-1.0.line.10": 69820,
      // Line 15 — Deductible part of self-employment tax (attach Schedule SE)
      "schedule-1.1.line.15": 4910,
      // Line 26 — Adjustments to income. Add lines 11 through 23 and 25
      "schedule-1.1.line.26": 4910,
    },
  },
  "schedule-2": {
    engineFields: {
      // Line 4 — Self-employment tax. Attach Schedule SE
      "schedule-2.0.line.4_self_employment_tax": 9820,
      // Line 21 — Add lines 4, 7 through 16, 18, and 19. Total other taxes. Enter here and on Form
      "schedule-2.1.line.21_total_other_taxes": 9820,
    },
  },
  "form-8995": {
    engineFields: {
      // Line 1i — (c) Qualified business income or (loss)
      "form-8995.0.line.1i_c": 64590,
      // Line 2 — Total qualified business income or (loss). Combine lines 1i through 1v, column (c
      "form-8995.0.line.2": 64590,
      // Line 4 — Total qualified business income. Combine lines 2 and 3. If zero or less, enter -0
      "form-8995.0.line.4": 64590,
      // Line 5 — Qualified business income component. Multiply line 4 by 20% (0.20)
      "form-8995.0.line.5": 12918,
      // Line 10 — Qualified business income deduction before the income limitation. Add lines 5 an
      "form-8995.0.line.10": 12918,
      // Line 11 — Taxable income before qualified business income deduction
      "form-8995.0.line.11": 49160,
      // Line 13 — Subtract line 12 from line 11. If zero or less, enter -0-
      "form-8995.0.line.13": 49160,
      // Line 14 — Income limitation. Multiply line 13 by 20% (0.20)
      "form-8995.0.line.14": 9832,
      // Line 15 — Qualified business income deduction. Enter the smaller of line 10 or line 14
      "form-8995.0.line.15": 9832,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 8 — Additional income from Schedule 1, line 10
      "form-1040.line.8": 69820,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 69820,
      // Line 10 — Adjustments to income from Schedule 1, line 26
      "form-1040.line.10": 4910,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 64910,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 64910,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 13a — Qualified business income deduction from Form 8995 or Form 8995-A
      "form-1040.line.13a": 9832,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 25582,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 39328,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 4481,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 4481,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 4481,
      // Line 23 — Other taxes, including self-employment tax, from Schedule 2, line 21
      "form-1040.line.23": 9820,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 14301,
      // Line 26 — 2025 estimated tax payments and amount applied from 2024 return
      "form-1040.line.26": 14000,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 14000,
      // Line 37 — Amount you owe
      "form-1040.line.37": 301,
    },
  },
};

export function asneExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
