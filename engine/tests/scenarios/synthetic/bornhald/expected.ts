/*
 * bornhald — LOCKED expected values, drafted from the engine's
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
  "form-5471-schedule-i-1": {
    engineFields: {
      // Line 1, Functional currency column — Gross income
      "form-5471-schedule-i-1.0.line.1_gross_income_col_functional_currency": 1633000,
      // Line 4, Functional currency column — Gross income less total exclusions (line 1 minus line
      "form-5471-schedule-i-1.0.line.4_gross_income_less_exclusions_col_functional_currency": 1633000,
      // Line 5, Functional currency column — Deductions properly allocable to amount on line 4
      "form-5471-schedule-i-1.0.line.5_allocable_deductions_col_functional_currency": 1227600,
      // Line 6, Functional currency column — Tested income (loss) (line 4 minus line 5)
      "form-5471-schedule-i-1.0.line.6_tested_income_loss_col_functional_currency": 405400,
      // Line 6, U.S. dollars column — Tested income (loss) (line 4 minus line 5)
      "form-5471-schedule-i-1.0.line.6_tested_income_loss_col_us_dollars": 290131,
      // Line 7, Functional currency column — Tested foreign income taxes
      "form-5471-schedule-i-1.0.line.7_tested_foreign_income_taxes_col_functional_currency": 130000,
      // Line 7, U.S. dollars column — Tested foreign income taxes
      "form-5471-schedule-i-1.0.line.7_tested_foreign_income_taxes_col_us_dollars": 93037,
      // Line 8, Functional currency column — Qualified business asset investment (QBAI)
      "form-5471-schedule-i-1.0.line.8_qbai_col_functional_currency": 838101,
      // Line 8, U.S. dollars column — Qualified business asset investment (QBAI)
      "form-5471-schedule-i-1.0.line.8_qbai_col_us_dollars": 599800,
      // Line 9a — Interest expense included on line 5
      "form-5471-schedule-i-1.0.line.9a_interest_expense_on_line_5": 12600,
      // Line 9d, Functional currency column — Tested interest expense (line 9a minus the sum of li
      "form-5471-schedule-i-1.0.line.9d_tested_interest_expense_col_functional_currency": 12600,
      // Line 9d, U.S. dollars column — Tested interest expense (line 9a minus the sum of line 9b a
      "form-5471-schedule-i-1.0.line.9d_tested_interest_expense_col_us_dollars": 9017,
      // Line 10a — Interest income included in line 4
      "form-5471-schedule-i-1.0.line.10a_interest_income_on_line_4": 18000,
      // Line 10c, Functional currency column — Tested interest income (line 10a minus line 10b). I
      "form-5471-schedule-i-1.0.line.10c_tested_interest_income_col_functional_currency": 18000,
      // Line 10c, U.S. dollars column — Tested interest income (line 10a minus line 10b). If zero
      "form-5471-schedule-i-1.0.line.10c_tested_interest_income_col_us_dollars": 12882,
    },
  },
  "form-8992-schedule-a": {
    engineFields: {
      // Row 1, column (c) — Tested Income
      "form-8992-schedule-a.0.line.row_1_col_c": 290131,
      // Row 1, column (e) — Pro Rata Share of Tested Income
      "form-8992-schedule-a.0.line.row_1_col_e": 173992,
      // Row 1, column (g) — Pro Rata Share of Qualified Business Asset Investment (QBAI)
      "form-8992-schedule-a.0.line.row_1_col_g": 359700,
      // Row 1, column (i) — Pro Rata Share of Tested Interest Income
      "form-8992-schedule-a.0.line.row_1_col_i": 7726,
      // Row 1, column (j) — Pro Rata Share of Tested Interest Expense
      "form-8992-schedule-a.0.line.row_1_col_j": 5408,
      // Row 1, column (l) — GILTI Allocated to Tested Income CFCs (Multiply Form 8992, Part II, Li
      "form-8992-schedule-a.0.line.row_1_col_l": 156424,
      // Row 2, column (c) — Tested Income
      "form-8992-schedule-a.0.line.row_2_col_c": 113524,
      // Row 2, column (e) — Pro Rata Share of Tested Income
      "form-8992-schedule-a.0.line.row_2_col_e": 113524,
      // Row 2, column (g) — Pro Rata Share of Qualified Business Asset Investment (QBAI)
      "form-8992-schedule-a.0.line.row_2_col_g": 36375,
      // Row 2, column (j) — Pro Rata Share of Tested Interest Expense
      "form-8992-schedule-a.0.line.row_2_col_j": 12876,
      // Row 2, column (l) — GILTI Allocated to Tested Income CFCs (Multiply Form 8992, Part II, Li
      "form-8992-schedule-a.0.line.row_2_col_l": 102042,
      // Line 1, column (c) — Totals: Tested Income
      "form-8992-schedule-a.0.line.total_col_c": 403655,
      // Line 1, column (e) — Totals: Pro Rata Share of Tested Income
      "form-8992-schedule-a.0.line.total_col_e": 287516,
      // Line 1, column (g) — Totals: Pro Rata Share of Qualified Business Asset Investment (QBAI)
      "form-8992-schedule-a.0.line.total_col_g": 396075,
      // Line 1, column (i) — Totals: Pro Rata Share of Tested Interest Income
      "form-8992-schedule-a.0.line.total_col_i": 7726,
      // Line 1, column (j) — Totals: Pro Rata Share of Tested Interest Expense
      "form-8992-schedule-a.0.line.total_col_j": 18284,
      // Line 1, column (l) — Totals: GILTI Allocated to Tested Income CFCs (Multiply Form 8992, Pa
      "form-8992-schedule-a.0.line.total_col_l": 258466,
    },
  },
  "form-8992": {
    engineFields: {
      // Part I, Line 1 — Sum of Pro Rata Share of Net Tested Income
      "form-8992.0.part1.1_sum_net_tested_income": 287516,
      // Part I, Line 3 — Net CFC Tested Income. Combine lines 1 and 2. If zero or less, stop here
      "form-8992.0.part1.3_net_cfc_tested_income": 287516,
      // Part II, Line 1 — Net CFC Tested Income. Enter amount from Part I, line 3
      "form-8992.0.part2.1_net_cfc_tested_income": 287516,
      // Part II, Line 2 — Deemed Tangible Income Return (DTIR)
      "form-8992.0.part2.2_deemed_tangible_income_return": 39608,
      // Part II, Line 3a — Sum of Pro Rata Share of Tested Interest Expense
      "form-8992.0.part2.3a_sum_tested_interest_expense": 18284,
      // Part II, Line 3b — Sum of Pro Rata Share of Tested Interest Income
      "form-8992.0.part2.3b_sum_tested_interest_income": 7726,
      // Part II, Line 3c — Specified Interest Expense
      "form-8992.0.part2.3c_specified_interest_expense": 10558,
      // Part II, Line 4 — Net DTIR. Subtract line 3c from line 2. If zero or less, enter -0-
      "form-8992.0.part2.4_net_dtir": 29050,
      // Part II, Line 5 — GILTI. Subtract line 4 from line 1. If zero or less, enter -0-
      "form-8992.0.part2.5_gilti": 258466,
    },
  },
  "schedule-1": {
    engineFields: {
      // Line 8o — Section 951A(a) inclusion (see instructions)
      "schedule-1.0.line.8o": 258466,
      // Line 9 — Total other income. Add lines 8a through 8z
      "schedule-1.0.line.9": 258466,
      // Line 10 — Combine lines 1 through 7 and 9. This is your additional income
      "schedule-1.0.line.10": 258466,
    },
  },
  "form-5471-schedule-m": {
    engineFields: {
      // Line 1, column (b) — Sales of stock in trade (inventory) — U.S. person filing this return
      "form-5471-schedule-m.0.line.1_col_b": 3004,
      // Line 1, column (c) — Sales of stock in trade (inventory) — Any domestic corporation or par
      "form-5471-schedule-m.0.line.1_col_c": 1330472,
      // Line 2, column (c) — Sales of tangible property other than stock in trade — Any domestic c
      "form-5471-schedule-m.0.line.2_col_c": 53648,
      // Line 3, column (c) — Sales of property rights (patents, trademarks, etc.) — Any domestic c
      "form-5471-schedule-m.0.line.3_col_c": 28612,
      // Line 4, column (d) — Platform contribution transaction payments received — Any other forei
      "form-5471-schedule-m.0.line.4_col_d": 85837,
      // Line 5, column (d) — Cost sharing transaction payments received — Any other foreign corpor
      "form-5471-schedule-m.0.line.5_col_d": 150215,
      // Line 6, column (c) — Compensation received for technical, managerial, engineering, constru
      "form-5471-schedule-m.0.line.6_col_c": 68670,
      // Line 6, column (d) — Compensation received for technical, managerial, engineering, constru
      "form-5471-schedule-m.0.line.6_col_d": 38627,
      // Line 7, column (c) — Commissions received — Any domestic corporation or partnership contro
      "form-5471-schedule-m.0.line.7_col_c": 23605,
      // Line 8, column (b) — Rents, royalties, and license fees received — U.S. person filing this
      "form-5471-schedule-m.0.line.8_col_b": 6438,
      // Line 8, column (c) — Rents, royalties, and license fees received — Any domestic corporatio
      "form-5471-schedule-m.0.line.8_col_c": 45780,
      // Line 11, column (d) — Interest received — Any other foreign corporation or partnership con
      "form-5471-schedule-m.0.line.11_col_d": 12876,
      // Line 13, column (c) — Loan guarantee fees received — Any domestic corporation or partnersh
      "form-5471-schedule-m.0.line.13_col_c": 4650,
      // Line 14, column (c) — Other amounts received (attach statement) — Any domestic corporation
      "form-5471-schedule-m.0.line.14_col_c": 19742,
      // Line 14, column (d) — Other amounts received (attach statement) — Any other foreign corpor
      "form-5471-schedule-m.0.line.14_col_d": 6009,
      // Line 15, column (b) — Add lines 1 through 14 — U.S. person filing this return
      "form-5471-schedule-m.0.line.15_col_b": 9442,
      // Line 15, column (c) — Add lines 1 through 14 — Any domestic corporation or partnership con
      "form-5471-schedule-m.0.line.15_col_c": 1575179,
      // Line 15, column (d) — Add lines 1 through 14 — Any other foreign corporation or partnershi
      "form-5471-schedule-m.0.line.15_col_d": 293564,
      // Line 16, column (c) — Purchases of stock in trade (inventory) — Any domestic corporation o
      "form-5471-schedule-m.0.line.16_col_c": 307582,
      // Line 16, column (d) — Purchases of stock in trade (inventory) — Any other foreign corporat
      "form-5471-schedule-m.0.line.16_col_d": 368383,
      // Line 17, column (c) — Purchases of tangible property other than stock in trade — Any domes
      "form-5471-schedule-m.0.line.17_col_c": 41488,
      // Line 18, column (e) — Purchases of property rights (patents, trademarks, etc.) — 10% or mo
      "form-5471-schedule-m.0.line.18_col_e": 85837,
      // Line 19, column (d) — Platform contribution transaction payments paid — Any other foreign
      "form-5471-schedule-m.0.line.19_col_d": 32189,
      // Line 20, column (d) — Cost sharing transaction payments paid — Any other foreign corporati
      "form-5471-schedule-m.0.line.20_col_d": 114449,
      // Line 21, column (c) — Compensation paid for technical, managerial, engineering, constructi
      "form-5471-schedule-m.0.line.21_col_c": 51502,
      // Line 21, column (e) — Compensation paid for technical, managerial, engineering, constructi
      "form-5471-schedule-m.0.line.21_col_e": 32189,
      // Line 22, column (c) — Commissions paid — Any domestic corporation or partnership controlle
      "form-5471-schedule-m.0.line.22_col_c": 19671,
      // Line 22, column (d) — Commissions paid — Any other foreign corporation or partnership cont
      "form-5471-schedule-m.0.line.22_col_d": 13591,
      // Line 23, column (c) — Rents, royalties, and license fees paid — Any domestic corporation o
      "form-5471-schedule-m.0.line.23_col_c": 27182,
      // Line 23, column (d) — Rents, royalties, and license fees paid — Any other foreign corporat
      "form-5471-schedule-m.0.line.23_col_d": 43634,
      // Line 26, column (c) — Interest paid — Any domestic corporation or partnership controlled b
      "form-5471-schedule-m.0.line.26_col_c": 2575,
      // Line 26, column (e) — Interest paid — 10% or more U.S. shareholder of controlled foreign c
      "form-5471-schedule-m.0.line.26_col_e": 6438,
      // Line 28, column (c) — Loan guarantee fees paid — Any domestic corporation or partnership c
      "form-5471-schedule-m.0.line.28_col_c": 2861,
      // Line 29, column (c) — Other amounts paid (attach statement) — Any domestic corporation or
      "form-5471-schedule-m.0.line.29_col_c": 10014,
      // Line 30, column (c) — Add lines 16 through 29 — Any domestic corporation or partnership co
      "form-5471-schedule-m.0.line.30_col_c": 462875,
      // Line 30, column (d) — Add lines 16 through 29 — Any other foreign corporation or partnersh
      "form-5471-schedule-m.0.line.30_col_d": 572246,
      // Line 30, column (e) — Add lines 16 through 29 — 10% or more U.S. shareholder of controlled
      "form-5471-schedule-m.0.line.30_col_e": 124464,
      // Line 31, column (c) — Accounts Payable — Any domestic corporation or partnership controlle
      "form-5471-schedule-m.1.line.31_col_c": 84406,
      // Line 31, column (d) — Accounts Payable — Any other foreign corporation or partnership cont
      "form-5471-schedule-m.1.line.31_col_d": 12017,
      // Line 32, column (c) — Amounts borrowed (enter the maximum loan balance during the year) —
      "form-5471-schedule-m.1.line.32_col_c": 35765,
      // Line 32, column (e) — Amounts borrowed (enter the maximum loan balance during the year) —
      "form-5471-schedule-m.1.line.32_col_e": 143062,
      // Line 33, column (b) — Accounts Receivable — U.S. person filing this return
      "form-5471-schedule-m.1.line.33_col_b": 1073,
      // Line 33, column (c) — Accounts Receivable — Any domestic corporation or partnership contro
      "form-5471-schedule-m.1.line.33_col_c": 139485,
      // Line 33, column (d) — Accounts Receivable — Any other foreign corporation or partnership c
      "form-5471-schedule-m.1.line.33_col_d": 17167,
      // Line 34, column (d) — Amounts loaned (enter the maximum loan balance during the year) — An
      "form-5471-schedule-m.1.line.34_col_d": 214592,
    },
  },
  "form-5471": {
    engineFields: {
      // Schedule A, row 1 — (b)(i) Number of shares issued and outstanding: Beginning of annual ac
      "form-5471.0.schedule_a.row1_shares_beginning_col_b_i": 10000,
      // Schedule A, row 1 — (b)(ii) Number of shares issued and outstanding: End of annual account
      "form-5471.0.schedule_a.row1_shares_end_col_b_ii": 10000,
      // Schedule B, Part I, shareholder 1, stock class 1 — (c) Number of shares held at beginning
      "form-5471.1.sch_b_part1.row1_shareholder_class1_col_c": 6000,
      // Schedule B, Part I, shareholder 1, stock class 1 — (d) Number of shares held at end of ann
      "form-5471.1.sch_b_part1.row1_shareholder_class1_col_d": 6000,
      // Schedule B, Part I, shareholder 2, stock class 1 — (c) Number of shares held at beginning
      "form-5471.1.sch_b_part1.row2_shareholder_class1_col_c": 4000,
      // Schedule B, Part I, shareholder 2, stock class 1 — (d) Number of shares held at end of ann
      "form-5471.1.sch_b_part1.row2_shareholder_class1_col_d": 4000,
      // Schedule B, Part II, shareholder 1, stock class 1 — (c) Number of shares held at beginning
      "form-5471.1.sch_b_part2.row1_shareholder_class1_col_c": 6000,
      // Schedule B, Part II, shareholder 1, stock class 1 — (d) Number of shares held at end of an
      "form-5471.1.sch_b_part2.row1_shareholder_class1_col_d": 6000,
      // Schedule B, Part II, shareholder 2, stock class 1 — (c) Number of shares held at beginning
      "form-5471.1.sch_b_part2.row2_shareholder_class1_col_c": 4000,
      // Schedule B, Part II, shareholder 2, stock class 1 — (d) Number of shares held at end of an
      "form-5471.1.sch_b_part2.row2_shareholder_class1_col_d": 4000,
      // Schedule C, line 1a — Gross receipts or sales (Functional Currency)
      "form-5471.2.schedule_c.1a_gross_receipts_sales_functional_currency": 4800000,
      // Schedule C, line 1a — Gross receipts or sales (U.S. Dollars)
      "form-5471.2.schedule_c.1a_gross_receipts_sales_us_dollars": 3433476,
      // Schedule C, line 1b — Returns and allowances (Functional Currency)
      "form-5471.2.schedule_c.1b_returns_allowances_functional_currency": 60000,
      // Schedule C, line 1b — Returns and allowances (U.S. Dollars)
      "form-5471.2.schedule_c.1b_returns_allowances_us_dollars": 42918,
      // Schedule C, line 1c — Subtract line 1b from line 1a (Functional Currency)
      "form-5471.2.schedule_c.1c_net_receipts_functional_currency": 4740000,
      // Schedule C, line 1c — Subtract line 1b from line 1a (U.S. Dollars)
      "form-5471.2.schedule_c.1c_net_receipts_us_dollars": 3390558,
      // Schedule C, line 2 — Cost of goods sold (Functional Currency)
      "form-5471.2.schedule_c.2_cost_of_goods_sold_functional_currency": 3150000,
      // Schedule C, line 2 — Cost of goods sold (U.S. Dollars)
      "form-5471.2.schedule_c.2_cost_of_goods_sold_us_dollars": 2253219,
      // Schedule C, line 3 — Gross profit (subtract line 2 from line 1c) (Functional Currency)
      "form-5471.2.schedule_c.3_gross_profit_functional_currency": 1590000,
      // Schedule C, line 3 — Gross profit (subtract line 2 from line 1c) (U.S. Dollars)
      "form-5471.2.schedule_c.3_gross_profit_us_dollars": 1137339,
      // Schedule C, line 5 — Interest (Functional Currency)
      "form-5471.2.schedule_c.5_interest_income_functional_currency": 18000,
      // Schedule C, line 5 — Interest (U.S. Dollars)
      "form-5471.2.schedule_c.5_interest_income_us_dollars": 12876,
      // Schedule C, line 9 — Other income (attach statement) (Functional Currency)
      "form-5471.2.schedule_c.9_other_income_functional_currency": 25000,
      // Schedule C, line 9 — Other income (attach statement) (U.S. Dollars)
      "form-5471.2.schedule_c.9_other_income_us_dollars": 17883,
      // Schedule C, line 10 — Total income (add lines 3 through 9) (Functional Currency)
      "form-5471.2.schedule_c.10_total_income_functional_currency": 1633000,
      // Schedule C, line 10 — Total income (add lines 3 through 9) (U.S. Dollars)
      "form-5471.2.schedule_c.10_total_income_us_dollars": 1168098,
      // Schedule C, line 11 — Compensation not deducted elsewhere (Functional Currency)
      "form-5471.2.schedule_c.11_compensation_not_deducted_elsewhere_functional_currency": 640000,
      // Schedule C, line 11 — Compensation not deducted elsewhere (U.S. Dollars)
      "form-5471.2.schedule_c.11_compensation_not_deducted_elsewhere_us_dollars": 457797,
      // Schedule C, line 12a — Rents (Functional Currency)
      "form-5471.2.schedule_c.12a_rents_expense_functional_currency": 120000,
      // Schedule C, line 12a — Rents (U.S. Dollars)
      "form-5471.2.schedule_c.12a_rents_expense_us_dollars": 85837,
      // Schedule C, line 13 — Interest (Functional Currency)
      "form-5471.2.schedule_c.13_interest_expense_functional_currency": 12600,
      // Schedule C, line 13 — Interest (U.S. Dollars)
      "form-5471.2.schedule_c.13_interest_expense_us_dollars": 9013,
      // Schedule C, line 14 — Depreciation not deducted elsewhere (Functional Currency)
      "form-5471.2.schedule_c.14_depreciation_not_deducted_elsewhere_functional_currency": 85000,
      // Schedule C, line 14 — Depreciation not deducted elsewhere (U.S. Dollars)
      "form-5471.2.schedule_c.14_depreciation_not_deducted_elsewhere_us_dollars": 60801,
      // Schedule C, line 16 — Taxes (exclude income tax expense (benefit)) (Functional Currency)
      "form-5471.2.schedule_c.16_taxes_functional_currency": 30000,
      // Schedule C, line 16 — Taxes (exclude income tax expense (benefit)) (U.S. Dollars)
      "form-5471.2.schedule_c.16_taxes_us_dollars": 21459,
      // Schedule C, line 17 — Other deductions (attach statement—exclude income tax expense (benef
      "form-5471.2.schedule_c.17_other_deductions_functional_currency": 210000,
      // Schedule C, line 17 — Other deductions (attach statement—exclude income tax expense (benef
      "form-5471.2.schedule_c.17_other_deductions_us_dollars": 150215,
      // Schedule C, line 18 — Total deductions (add lines 11 through 17) (Functional Currency)
      "form-5471.2.schedule_c.18_total_deductions_functional_currency": 1097600,
      // Schedule C, line 18 — Total deductions (add lines 11 through 17) (U.S. Dollars)
      "form-5471.2.schedule_c.18_total_deductions_us_dollars": 785122,
      // Schedule C, line 19 — Net income or (loss) before unusual or infrequently occurring items,
      "form-5471.2.schedule_c.19_net_income_before_unusual_items_functional_currency": 535400,
      // Schedule C, line 19 — Net income or (loss) before unusual or infrequently occurring items,
      "form-5471.2.schedule_c.19_net_income_before_unusual_items_us_dollars": 382976,
      // Schedule C, line 21a — Income tax expense (benefit)—current (Functional Currency)
      "form-5471.2.schedule_c.21a_income_tax_expense_current_functional_currency": 130000,
      // Schedule C, line 21a — Income tax expense (benefit)—current (U.S. Dollars)
      "form-5471.2.schedule_c.21a_income_tax_expense_current_us_dollars": 92990,
      // Schedule C, line 22 — Current year net income or (loss) per books (combine lines 19 throug
      "form-5471.2.schedule_c.22_net_income_per_books_functional_currency": 405400,
      // Schedule C, line 22 — Current year net income or (loss) per books (combine lines 19 throug
      "form-5471.2.schedule_c.22_net_income_per_books_us_dollars": 289986,
      // Schedule F, Line 1 — Cash — (a) Beginning of annual accounting period
      "form-5471.3.schedule_f.1_cash_col_a": 310000,
      // Schedule F, Line 1 — Cash — (b) End of annual accounting period
      "form-5471.3.schedule_f.1_cash_col_b": 509256,
      // Schedule F, Line 2a — Trade notes and accounts receivable — (a) Beginning of annual accoun
      "form-5471.3.schedule_f.2a_trade_notes_accounts_receivable_col_a": 520000,
      // Schedule F, Line 2a — Trade notes and accounts receivable — (b) End of annual accounting p
      "form-5471.3.schedule_f.2a_trade_notes_accounts_receivable_col_b": 566000,
      // Schedule F, Line 4 — Inventories — (a) Beginning of annual accounting period
      "form-5471.3.schedule_f.4_inventories_col_a": 690000,
      // Schedule F, Line 4 — Inventories — (b) End of annual accounting period
      "form-5471.3.schedule_f.4_inventories_col_b": 712000,
      // Schedule F, Line 5 — Other current assets (attach statement) — (a) Beginning of annual acc
      "form-5471.3.schedule_f.5_other_current_assets_col_a": 40000,
      // Schedule F, Line 5 — Other current assets (attach statement) — (b) End of annual accountin
      "form-5471.3.schedule_f.5_other_current_assets_col_b": 254592,
      // Schedule F, Line 9a — Buildings and other depreciable assets — (a) Beginning of annual acc
      "form-5471.3.schedule_f.9a_buildings_depreciable_assets_col_a": 900000,
      // Schedule F, Line 9a — Buildings and other depreciable assets — (b) End of annual accountin
      "form-5471.3.schedule_f.9a_buildings_depreciable_assets_col_b": 960000,
      // Schedule F, Line 9b — Less accumulated depreciation — (a) Beginning of annual accounting p
      "form-5471.3.schedule_f.9b_accumulated_depreciation_col_a": 300000,
      // Schedule F, Line 9b — Less accumulated depreciation — (b) End of annual accounting period
      "form-5471.3.schedule_f.9b_accumulated_depreciation_col_b": 360800,
      // Schedule F, Line 14 — Total assets — (a) Beginning of annual accounting period
      "form-5471.3.schedule_f.14_total_assets_col_a": 2160000,
      // Schedule F, Line 14 — Total assets — (b) End of annual accounting period
      "form-5471.3.schedule_f.14_total_assets_col_b": 2641048,
      // Schedule F, Line 15 — Accounts payable — (a) Beginning of annual accounting period
      "form-5471.3.schedule_f.15_accounts_payable_col_a": 410000,
      // Schedule F, Line 15 — Accounts payable — (b) End of annual accounting period
      "form-5471.3.schedule_f.15_accounts_payable_col_b": 452000,
      // Schedule F, Line 16 — Other current liabilities (attach statement) — (a) Beginning of annu
      "form-5471.3.schedule_f.16_other_current_liabilities_col_a": 90000,
      // Schedule F, Line 16 — Other current liabilities (attach statement) — (b) End of annual acc
      "form-5471.3.schedule_f.16_other_current_liabilities_col_b": 96000,
      // Schedule F, Line 18 — Loans from shareholders and other related persons — (b) End of annua
      "form-5471.3.schedule_f.18_loans_from_shareholders_col_b": 143062,
      // Schedule F, Line 20b — Capital stock: Common stock — (a) Beginning of annual accounting pe
      "form-5471.3.schedule_f.20b_common_stock_col_a": 500000,
      // Schedule F, Line 20b — Capital stock: Common stock — (b) End of annual accounting period
      "form-5471.3.schedule_f.20b_common_stock_col_b": 500000,
      // Schedule F, Line 22 — Retained earnings — (a) Beginning of annual accounting period
      "form-5471.3.schedule_f.22_retained_earnings_col_a": 1160000,
      // Schedule F, Line 22 — Retained earnings — (b) End of annual accounting period
      "form-5471.3.schedule_f.22_retained_earnings_col_b": 1449986,
      // Schedule F, Line 24 — Total liabilities and shareholders' equity — (a) Beginning of annual
      "form-5471.3.schedule_f.24_total_liabilities_shareholders_equity_col_a": 2160000,
      // Schedule F, Line 24 — Total liabilities and shareholders' equity — (b) End of annual accou
      "form-5471.3.schedule_f.24_total_liabilities_shareholders_equity_col_b": 2641048,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 118000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 118000,
      // Line 8 — Additional income from Schedule 1, line 10
      "form-1040.line.8": 258466,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 376466,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 376466,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 376466,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 15750,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 360716,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 95798,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 95798,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 95798,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 95798,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 19400,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 19400,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 19400,
      // Line 37 — Amount you owe
      "form-1040.line.37": 76398,
    },
  },
};

export function bornhaldExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
