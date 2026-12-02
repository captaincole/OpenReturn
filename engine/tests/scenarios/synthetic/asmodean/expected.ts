/*
 * asmodean — LOCKED expected values, drafted from the engine's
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
      "form-5471-schedule-i-1.0.line.1_gross_income_col_functional_currency": 334000,
      // Line 2b — Exclusions: Subpart F income
      "form-5471-schedule-i-1.0.line.2b_subpart_f_income": 12200,
      // Line 3, Functional currency column — Total exclusions (combine lines 2a through 2e)
      "form-5471-schedule-i-1.0.line.3_total_exclusions_col_functional_currency": 12200,
      // Line 4, Functional currency column — Gross income less total exclusions (line 1 minus line
      "form-5471-schedule-i-1.0.line.4_gross_income_less_exclusions_col_functional_currency": 321800,
      // Line 5, Functional currency column — Deductions properly allocable to amount on line 4
      "form-5471-schedule-i-1.0.line.5_allocable_deductions_col_functional_currency": 231235,
      // Line 6, Functional currency column — Tested income (loss) (line 4 minus line 5)
      "form-5471-schedule-i-1.0.line.6_tested_income_loss_col_functional_currency": 90565,
      // Line 6, U.S. dollars column — Tested income (loss) (line 4 minus line 5)
      "form-5471-schedule-i-1.0.line.6_tested_income_loss_col_us_dollars": 102218,
      // Line 7, Functional currency column — Tested foreign income taxes
      "form-5471-schedule-i-1.0.line.7_tested_foreign_income_taxes_col_functional_currency": 31795,
      // Line 7, U.S. dollars column — Tested foreign income taxes
      "form-5471-schedule-i-1.0.line.7_tested_foreign_income_taxes_col_us_dollars": 35886,
      // Line 8, Functional currency column — Qualified business asset investment (QBAI)
      "form-5471-schedule-i-1.0.line.8_qbai_col_functional_currency": 202197,
      // Line 8, U.S. dollars column — Qualified business asset investment (QBAI)
      "form-5471-schedule-i-1.0.line.8_qbai_col_us_dollars": 228213,
      // Line 9a — Interest expense included on line 5
      "form-5471-schedule-i-1.0.line.9a_interest_expense_on_line_5": 5400,
      // Line 9d, Functional currency column — Tested interest expense (line 9a minus the sum of li
      "form-5471-schedule-i-1.0.line.9d_tested_interest_expense_col_functional_currency": 5400,
      // Line 9d, U.S. dollars column — Tested interest expense (line 9a minus the sum of line 9b a
      "form-5471-schedule-i-1.0.line.9d_tested_interest_expense_col_us_dollars": 6095,
    },
  },
  "form-8992-schedule-a": {
    engineFields: {
      // Row 1, column (c) — Tested Income
      "form-8992-schedule-a.0.line.row_1_col_c": 102218,
      // Row 1, column (e) — Pro Rata Share of Tested Income
      "form-8992-schedule-a.0.line.row_1_col_e": 102218,
      // Row 1, column (g) — Pro Rata Share of Qualified Business Asset Investment (QBAI)
      "form-8992-schedule-a.0.line.row_1_col_g": 228213,
      // Row 1, column (j) — Pro Rata Share of Tested Interest Expense
      "form-8992-schedule-a.0.line.row_1_col_j": 6095,
      // Row 1, column (l) — GILTI Allocated to Tested Income CFCs (Multiply Form 8992, Part II, Li
      "form-8992-schedule-a.0.line.row_1_col_l": 85492,
      // Line 1, column (c) — Totals: Tested Income
      "form-8992-schedule-a.0.line.total_col_c": 102218,
      // Line 1, column (e) — Totals: Pro Rata Share of Tested Income
      "form-8992-schedule-a.0.line.total_col_e": 102218,
      // Line 1, column (g) — Totals: Pro Rata Share of Qualified Business Asset Investment (QBAI)
      "form-8992-schedule-a.0.line.total_col_g": 228213,
      // Line 1, column (j) — Totals: Pro Rata Share of Tested Interest Expense
      "form-8992-schedule-a.0.line.total_col_j": 6095,
      // Line 1, column (l) — Totals: GILTI Allocated to Tested Income CFCs (Multiply Form 8992, Pa
      "form-8992-schedule-a.0.line.total_col_l": 85492,
    },
  },
  "form-8992": {
    engineFields: {
      // Part I, Line 1 — Sum of Pro Rata Share of Net Tested Income
      "form-8992.0.part1.1_sum_net_tested_income": 102218,
      // Part I, Line 3 — Net CFC Tested Income. Combine lines 1 and 2. If zero or less, stop here
      "form-8992.0.part1.3_net_cfc_tested_income": 102218,
      // Part II, Line 1 — Net CFC Tested Income. Enter amount from Part I, line 3
      "form-8992.0.part2.1_net_cfc_tested_income": 102218,
      // Part II, Line 2 — Deemed Tangible Income Return (DTIR)
      "form-8992.0.part2.2_deemed_tangible_income_return": 22821,
      // Part II, Line 3a — Sum of Pro Rata Share of Tested Interest Expense
      "form-8992.0.part2.3a_sum_tested_interest_expense": 6095,
      // Part II, Line 3c — Specified Interest Expense
      "form-8992.0.part2.3c_specified_interest_expense": 6095,
      // Part II, Line 4 — Net DTIR. Subtract line 3c from line 2. If zero or less, enter -0-
      "form-8992.0.part2.4_net_dtir": 16726,
      // Part II, Line 5 — GILTI. Subtract line 4 from line 1. If zero or less, enter -0-
      "form-8992.0.part2.5_gilti": 85492,
    },
  },
  "form-5471-schedule-h": {
    engineFields: {
      // Line 1 — Current year net income or (loss) per foreign books of account
      "form-5471-schedule-h.0.line.1_net_income_foreign_books": 96500,
      // Line 2a, Net Subtractions — Capital gains or losses
      "form-5471-schedule-h.0.line.2a_col_net_subtractions": 2800,
      // Line 2b, Net Additions — Depreciation and amortization
      "form-5471-schedule-h.0.line.2b_col_net_additions": 4600,
      // Line 2c, Net Additions — Depletion
      "form-5471-schedule-h.0.line.2c_col_net_additions": 450,
      // Line 2d, Net Additions — Investment or incentive allowance
      "form-5471-schedule-h.0.line.2d_col_net_additions": 3000,
      // Line 2e, Net Additions — Charges to statutory reserves
      "form-5471-schedule-h.0.line.2e_col_net_additions": 5000,
      // Line 2f, Net Subtractions — Inventory adjustments
      "form-5471-schedule-h.0.line.2f_col_net_subtractions": 1900,
      // Line 2g, Net Additions — Income taxes (see Schedule E, Part I, Section 1, line 6, column (
      "form-5471-schedule-h.0.line.2g_col_net_additions": 2500,
      // Line 2h, Net Subtractions — Foreign currency gains or losses
      "form-5471-schedule-h.0.line.2h_col_net_subtractions": 1200,
      // Line 2i, Net Additions — Other (attach statement)
      "form-5471-schedule-h.0.line.2i_col_net_additions": 750,
      // Line 3 — Total net additions
      "form-5471-schedule-h.0.line.3_total_net_additions": 16300,
      // Line 4 — Total net subtractions
      "form-5471-schedule-h.0.line.4_total_net_subtractions": 5900,
      // Line 5a — Current earnings and profits (line 1 plus line 3 minus line 4)
      "form-5471-schedule-h.0.line.5a_current_earnings_profits": 106900,
      // Line 5c — Combine lines 5a and 5b
      "form-5471-schedule-h.0.line.5c_combined_earnings_profits": 106900,
      // Line 5c(i) — General category
      "form-5471-schedule-h.0.line.5c_i_general_category": 96550,
      // Line 5c(ii) — Passive category
      "form-5471-schedule-h.0.line.5c_ii_passive_category": 8400,
      // Line 5c(iii)(A) — Section 901(j) category: line 5c amount for the sanctioned country
      "form-5471-schedule-h.0.line.5c_iii_a_amount": 1300,
      // Line 5c(iii)(B) — Section 901(j) category: line 5c amount for the sanctioned country
      "form-5471-schedule-h.0.line.5c_iii_b_amount": 650,
      // Line 5d — Current earnings and profits in U.S. dollars (line 5c translated at the average
      "form-5471-schedule-h.0.line.5d_earnings_profits_usd": 120627,
    },
    // MANUAL EDIT: the text lines, checked by hand (README.md).
    renderedText: {
      "form-5471-schedule-h.0.header.filer_name": "Asmodean Quillfeather",
      "form-5471-schedule-h.0.header.filer_identifying_number": "400-00-5472",
      "form-5471-schedule-h.0.header.foreign_corporation_name": "Brennholz Keramik GmbH",
      "form-5471-schedule-h.0.header.reference_id_number": "BRENNHOLZ2021",
      "form-5471-schedule-h.0.line.5c_iii_a_country_code": "SY",
      "form-5471-schedule-h.0.line.5c_iii_b_country_code": "IR",
      "form-5471-schedule-h.0.line.5e_exchange_rate": "0.8862",
    },
    renderedBlank: [
      "form-5471-schedule-h.0.header.foreign_corporation_ein",
      "form-5471-schedule-h.0.line.5b_dastm_gain_or_loss",
      "form-5471-schedule-h.0.line.5c_iii_c_amount",
    ],
  },
  "form-5471": {
    engineFields: {
      // Schedule A, row 1 — (b)(i) Number of shares issued and outstanding: Beginning of annual ac
      "form-5471.0.schedule_a.row1_shares_beginning_col_b_i": 50000,
      // Schedule A, row 1 — (b)(ii) Number of shares issued and outstanding: End of annual account
      "form-5471.0.schedule_a.row1_shares_end_col_b_ii": 50000,
      // Schedule B, Part I, shareholder 1, stock class 1 — (c) Number of shares held at beginning
      "form-5471.1.sch_b_part1.row1_shareholder_class1_col_c": 50000,
      // Schedule B, Part I, shareholder 1, stock class 1 — (d) Number of shares held at end of ann
      "form-5471.1.sch_b_part1.row1_shareholder_class1_col_d": 50000,
      // Schedule B, Part II, shareholder 1, stock class 1 — (c) Number of shares held at beginning
      "form-5471.1.sch_b_part2.row1_shareholder_class1_col_c": 50000,
      // Schedule B, Part II, shareholder 1, stock class 1 — (d) Number of shares held at end of an
      "form-5471.1.sch_b_part2.row1_shareholder_class1_col_d": 50000,
      // Schedule C, line 1a — Gross receipts or sales (Functional Currency)
      "form-5471.2.schedule_c.1a_gross_receipts_sales_functional_currency": 820000,
      // Schedule C, line 1a — Gross receipts or sales (U.S. Dollars)
      "form-5471.2.schedule_c.1a_gross_receipts_sales_us_dollars": 926600,
      // Schedule C, line 1b — Returns and allowances (Functional Currency)
      "form-5471.2.schedule_c.1b_returns_allowances_functional_currency": 12000,
      // Schedule C, line 1b — Returns and allowances (U.S. Dollars)
      "form-5471.2.schedule_c.1b_returns_allowances_us_dollars": 13560,
      // Schedule C, line 1c — Subtract line 1b from line 1a (Functional Currency)
      "form-5471.2.schedule_c.1c_net_receipts_functional_currency": 808000,
      // Schedule C, line 1c — Subtract line 1b from line 1a (U.S. Dollars)
      "form-5471.2.schedule_c.1c_net_receipts_us_dollars": 913040,
      // Schedule C, line 2 — Cost of goods sold (Functional Currency)
      "form-5471.2.schedule_c.2_cost_of_goods_sold_functional_currency": 498000,
      // Schedule C, line 2 — Cost of goods sold (U.S. Dollars)
      "form-5471.2.schedule_c.2_cost_of_goods_sold_us_dollars": 562740,
      // Schedule C, line 3 — Gross profit (subtract line 2 from line 1c) (Functional Currency)
      "form-5471.2.schedule_c.3_gross_profit_functional_currency": 310000,
      // Schedule C, line 3 — Gross profit (subtract line 2 from line 1c) (U.S. Dollars)
      "form-5471.2.schedule_c.3_gross_profit_us_dollars": 350300,
      // Schedule C, line 4 — Dividends (Functional Currency)
      "form-5471.2.schedule_c.4_dividends_functional_currency": 1500,
      // Schedule C, line 4 — Dividends (U.S. Dollars)
      "form-5471.2.schedule_c.4_dividends_us_dollars": 1695,
      // Schedule C, line 5 — Interest (Functional Currency)
      "form-5471.2.schedule_c.5_interest_income_functional_currency": 4200,
      // Schedule C, line 5 — Interest (U.S. Dollars)
      "form-5471.2.schedule_c.5_interest_income_us_dollars": 4746,
      // Schedule C, line 6b — Gross royalties and license fees (Functional Currency)
      "form-5471.2.schedule_c.6b_gross_royalties_license_fees_functional_currency": 6000,
      // Schedule C, line 6b — Gross royalties and license fees (U.S. Dollars)
      "form-5471.2.schedule_c.6b_gross_royalties_license_fees_us_dollars": 6780,
      // Schedule C, line 7 — Net gain or (loss) on sale of capital assets (Functional Currency)
      "form-5471.2.schedule_c.7_net_gain_capital_assets_functional_currency": 9500,
      // Schedule C, line 7 — Net gain or (loss) on sale of capital assets (U.S. Dollars)
      "form-5471.2.schedule_c.7_net_gain_capital_assets_us_dollars": 10735,
      // Schedule C, line 8a — Foreign currency transaction gain or loss—unrealized (Functional Cur
      "form-5471.2.schedule_c.8a_currency_gain_unrealized_functional_currency": 1200,
      // Schedule C, line 8a — Foreign currency transaction gain or loss—unrealized (U.S. Dollars)
      "form-5471.2.schedule_c.8a_currency_gain_unrealized_us_dollars": 1356,
      // Schedule C, line 8b — Foreign currency transaction gain or loss—realized (Functional Curre
      "form-5471.2.schedule_c.8b_currency_gain_realized_functional_currency": -700,
      // Schedule C, line 8b — Foreign currency transaction gain or loss—realized (U.S. Dollars)
      "form-5471.2.schedule_c.8b_currency_gain_realized_us_dollars": -791,
      // Schedule C, line 9 — Other income (attach statement) (Functional Currency)
      "form-5471.2.schedule_c.9_other_income_functional_currency": 2300,
      // Schedule C, line 9 — Other income (attach statement) (U.S. Dollars)
      "form-5471.2.schedule_c.9_other_income_us_dollars": 2599,
      // Schedule C, line 10 — Total income (add lines 3 through 9) (Functional Currency)
      "form-5471.2.schedule_c.10_total_income_functional_currency": 334000,
      // Schedule C, line 10 — Total income (add lines 3 through 9) (U.S. Dollars)
      "form-5471.2.schedule_c.10_total_income_us_dollars": 377420,
      // Schedule C, line 11 — Compensation not deducted elsewhere (Functional Currency)
      "form-5471.2.schedule_c.11_compensation_not_deducted_elsewhere_functional_currency": 118000,
      // Schedule C, line 11 — Compensation not deducted elsewhere (U.S. Dollars)
      "form-5471.2.schedule_c.11_compensation_not_deducted_elsewhere_us_dollars": 133340,
      // Schedule C, line 12a — Rents (Functional Currency)
      "form-5471.2.schedule_c.12a_rents_expense_functional_currency": 36000,
      // Schedule C, line 12a — Rents (U.S. Dollars)
      "form-5471.2.schedule_c.12a_rents_expense_us_dollars": 40680,
      // Schedule C, line 13 — Interest (Functional Currency)
      "form-5471.2.schedule_c.13_interest_expense_functional_currency": 5400,
      // Schedule C, line 13 — Interest (U.S. Dollars)
      "form-5471.2.schedule_c.13_interest_expense_us_dollars": 6102,
      // Schedule C, line 14 — Depreciation not deducted elsewhere (Functional Currency)
      "form-5471.2.schedule_c.14_depreciation_not_deducted_elsewhere_functional_currency": 22000,
      // Schedule C, line 14 — Depreciation not deducted elsewhere (U.S. Dollars)
      "form-5471.2.schedule_c.14_depreciation_not_deducted_elsewhere_us_dollars": 24860,
      // Schedule C, line 16 — Taxes (exclude income tax expense (benefit)) (Functional Currency)
      "form-5471.2.schedule_c.16_taxes_functional_currency": 3100,
      // Schedule C, line 16 — Taxes (exclude income tax expense (benefit)) (U.S. Dollars)
      "form-5471.2.schedule_c.16_taxes_us_dollars": 3503,
      // Schedule C, line 17 — Other deductions (attach statement—exclude income tax expense (benef
      "form-5471.2.schedule_c.17_other_deductions_functional_currency": 17500,
      // Schedule C, line 17 — Other deductions (attach statement—exclude income tax expense (benef
      "form-5471.2.schedule_c.17_other_deductions_us_dollars": 19775,
      // Schedule C, line 18 — Total deductions (add lines 11 through 17) (Functional Currency)
      "form-5471.2.schedule_c.18_total_deductions_functional_currency": 202000,
      // Schedule C, line 18 — Total deductions (add lines 11 through 17) (U.S. Dollars)
      "form-5471.2.schedule_c.18_total_deductions_us_dollars": 228260,
      // Schedule C, line 19 — Net income or (loss) before unusual or infrequently occurring items,
      "form-5471.2.schedule_c.19_net_income_before_unusual_items_functional_currency": 132000,
      // Schedule C, line 19 — Net income or (loss) before unusual or infrequently occurring items,
      "form-5471.2.schedule_c.19_net_income_before_unusual_items_us_dollars": 149160,
      // Schedule C, line 21a — Income tax expense (benefit)—current (Functional Currency)
      "form-5471.2.schedule_c.21a_income_tax_expense_current_functional_currency": 33000,
      // Schedule C, line 21a — Income tax expense (benefit)—current (U.S. Dollars)
      "form-5471.2.schedule_c.21a_income_tax_expense_current_us_dollars": 37290,
      // Schedule C, line 21b — Income tax expense (benefit)—deferred (Functional Currency)
      "form-5471.2.schedule_c.21b_income_tax_expense_deferred_functional_currency": 2500,
      // Schedule C, line 21b — Income tax expense (benefit)—deferred (U.S. Dollars)
      "form-5471.2.schedule_c.21b_income_tax_expense_deferred_us_dollars": 2825,
      // Schedule C, line 22 — Current year net income or (loss) per books (combine lines 19 throug
      "form-5471.2.schedule_c.22_net_income_per_books_functional_currency": 96500,
      // Schedule C, line 22 — Current year net income or (loss) per books (combine lines 19 throug
      "form-5471.2.schedule_c.22_net_income_per_books_us_dollars": 109045,
      // Schedule C, line 23a — Foreign currency translation adjustments (U.S. Dollars)
      "form-5471.2.schedule_c.23a_currency_translation_adjustments_us_dollars": 5400,
      // Schedule C, line 24 — Other comprehensive income (loss), net of tax (line 23a plus line 23
      "form-5471.2.schedule_c.24_other_comprehensive_income_net_us_dollars": 5400,
      // Schedule F, Line 1 — Cash — (a) Beginning of annual accounting period
      "form-5471.3.schedule_f.1_cash_col_a": 185000,
      // Schedule F, Line 1 — Cash — (b) End of annual accounting period
      "form-5471.3.schedule_f.1_cash_col_b": 241900,
      // Schedule F, Line 2a — Trade notes and accounts receivable — (a) Beginning of annual accoun
      "form-5471.3.schedule_f.2a_trade_notes_accounts_receivable_col_a": 142000,
      // Schedule F, Line 2a — Trade notes and accounts receivable — (b) End of annual accounting p
      "form-5471.3.schedule_f.2a_trade_notes_accounts_receivable_col_b": 150500,
      // Schedule F, Line 2b — Less allowance for bad debts — (a) Beginning of annual accounting pe
      "form-5471.3.schedule_f.2b_allowance_bad_debts_col_a": 4000,
      // Schedule F, Line 2b — Less allowance for bad debts — (b) End of annual accounting period
      "form-5471.3.schedule_f.2b_allowance_bad_debts_col_b": 4500,
      // Schedule F, Line 4 — Inventories — (a) Beginning of annual accounting period
      "form-5471.3.schedule_f.4_inventories_col_a": 210000,
      // Schedule F, Line 4 — Inventories — (b) End of annual accounting period
      "form-5471.3.schedule_f.4_inventories_col_b": 221000,
      // Schedule F, Line 5 — Other current assets (attach statement) — (a) Beginning of annual acc
      "form-5471.3.schedule_f.5_other_current_assets_col_a": 9000,
      // Schedule F, Line 5 — Other current assets (attach statement) — (b) End of annual accountin
      "form-5471.3.schedule_f.5_other_current_assets_col_b": 9500,
      // Schedule F, Line 9a — Buildings and other depreciable assets — (a) Beginning of annual acc
      "form-5471.3.schedule_f.9a_buildings_depreciable_assets_col_a": 380000,
      // Schedule F, Line 9a — Buildings and other depreciable assets — (b) End of annual accountin
      "form-5471.3.schedule_f.9a_buildings_depreciable_assets_col_b": 402000,
      // Schedule F, Line 9b — Less accumulated depreciation — (a) Beginning of annual accounting p
      "form-5471.3.schedule_f.9b_accumulated_depreciation_col_a": 150000,
      // Schedule F, Line 9b — Less accumulated depreciation — (b) End of annual accounting period
      "form-5471.3.schedule_f.9b_accumulated_depreciation_col_b": 174860,
      // Schedule F, Line 10a — Depletable assets — (a) Beginning of annual accounting period
      "form-5471.3.schedule_f.10a_depletable_assets_col_a": 40000,
      // Schedule F, Line 10a — Depletable assets — (b) End of annual accounting period
      "form-5471.3.schedule_f.10a_depletable_assets_col_b": 40000,
      // Schedule F, Line 10b — Less accumulated depletion — (a) Beginning of annual accounting per
      "form-5471.3.schedule_f.10b_accumulated_depletion_col_a": 6000,
      // Schedule F, Line 10b — Less accumulated depletion — (b) End of annual accounting period
      "form-5471.3.schedule_f.10b_accumulated_depletion_col_b": 6800,
      // Schedule F, Line 11 — Land (net of any amortization) — (a) Beginning of annual accounting
      "form-5471.3.schedule_f.11_land_col_a": 95000,
      // Schedule F, Line 11 — Land (net of any amortization) — (b) End of annual accounting period
      "form-5471.3.schedule_f.11_land_col_b": 95000,
      // Schedule F, Line 13 — Other assets (attach statement) — (a) Beginning of annual accounting
      "form-5471.3.schedule_f.13_other_assets_col_a": 4000,
      // Schedule F, Line 13 — Other assets (attach statement) — (b) End of annual accounting perio
      "form-5471.3.schedule_f.13_other_assets_col_b": 4100,
      // Schedule F, Line 14 — Total assets — (a) Beginning of annual accounting period
      "form-5471.3.schedule_f.14_total_assets_col_a": 905000,
      // Schedule F, Line 14 — Total assets — (b) End of annual accounting period
      "form-5471.3.schedule_f.14_total_assets_col_b": 977840,
      // Schedule F, Line 15 — Accounts payable — (a) Beginning of annual accounting period
      "form-5471.3.schedule_f.15_accounts_payable_col_a": 96000,
      // Schedule F, Line 15 — Accounts payable — (b) End of annual accounting period
      "form-5471.3.schedule_f.15_accounts_payable_col_b": 102000,
      // Schedule F, Line 16 — Other current liabilities (attach statement) — (a) Beginning of annu
      "form-5471.3.schedule_f.16_other_current_liabilities_col_a": 41000,
      // Schedule F, Line 16 — Other current liabilities (attach statement) — (b) End of annual acc
      "form-5471.3.schedule_f.16_other_current_liabilities_col_b": 44600,
      // Schedule F, Line 19 — Other liabilities (attach statement) — (a) Beginning of annual accou
      "form-5471.3.schedule_f.19_other_liabilities_col_a": 28000,
      // Schedule F, Line 19 — Other liabilities (attach statement) — (b) End of annual accounting
      "form-5471.3.schedule_f.19_other_liabilities_col_b": 26000,
      // Schedule F, Line 20b — Capital stock: Common stock — (a) Beginning of annual accounting pe
      "form-5471.3.schedule_f.20b_common_stock_col_a": 50000,
      // Schedule F, Line 20b — Capital stock: Common stock — (b) End of annual accounting period
      "form-5471.3.schedule_f.20b_common_stock_col_b": 50000,
      // Schedule F, Line 21 — Paid-in or capital surplus (attach reconciliation) — (a) Beginning o
      "form-5471.3.schedule_f.21_paid_in_capital_surplus_col_a": 200000,
      // Schedule F, Line 21 — Paid-in or capital surplus (attach reconciliation) — (b) End of annu
      "form-5471.3.schedule_f.21_paid_in_capital_surplus_col_b": 200000,
      // Schedule F, Line 22 — Retained earnings — (a) Beginning of annual accounting period
      "form-5471.3.schedule_f.22_retained_earnings_col_a": 490000,
      // Schedule F, Line 22 — Retained earnings — (b) End of annual accounting period
      "form-5471.3.schedule_f.22_retained_earnings_col_b": 555240,
      // Schedule F, Line 24 — Total liabilities and shareholders' equity — (a) Beginning of annual
      "form-5471.3.schedule_f.24_total_liabilities_shareholders_equity_col_a": 905000,
      // Schedule F, Line 24 — Total liabilities and shareholders' equity — (b) End of annual accou
      "form-5471.3.schedule_f.24_total_liabilities_shareholders_equity_col_b": 977840,
      // Line 1e — Section 954(c) Subpart F Foreign Personal Holding Company Income (enter result f
      "form-5471.5.schedule_i.1e_foreign_personal_holding_income": 9520,
    },
  },
  "schedule-1": {
    engineFields: {
      // Line 8n — Section 951(a) inclusion (see instructions)
      "schedule-1.0.line.8n": 9520,
      // Line 8o — Section 951A(a) inclusion (see instructions)
      "schedule-1.0.line.8o": 85492,
      // Line 9 — Total other income. Add lines 8a through 8z
      "schedule-1.0.line.9": 95012,
      // Line 10 — Combine lines 1 through 7 and 9. This is your additional income
      "schedule-1.0.line.10": 95012,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 148000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 148000,
      // Line 8 — Additional income from Schedule 1, line 10
      "form-1040.line.8": 95012,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 243012,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 243012,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 243012,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 15750,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 227262,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 49787,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 49787,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 49787,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 49787,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 24500,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 24500,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 24500,
      // Line 37 — Amount you owe
      "form-1040.line.37": 25287,
    },
  },
};

export function asmodeanExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
