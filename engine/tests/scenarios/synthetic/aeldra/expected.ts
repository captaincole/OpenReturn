/*
 * aeldra — LOCKED expected values, drafted from the engine's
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
  "form-5471": {
    engineFields: {
      // Schedule A, row 1 — (b)(i) Number of shares issued and outstanding: Beginning of annual ac
      "form-5471.0.schedule_a.row1_shares_beginning_col_b_i": 100000,
      // Schedule A, row 1 — (b)(ii) Number of shares issued and outstanding: End of annual account
      "form-5471.0.schedule_a.row1_shares_end_col_b_ii": 100000,
      // Schedule B, Part I, shareholder 1, stock class 1 — (c) Number of shares held at beginning
      "form-5471.1.sch_b_part1.row1_shareholder_class1_col_c": 100000,
      // Schedule B, Part I, shareholder 1, stock class 1 — (d) Number of shares held at end of ann
      "form-5471.1.sch_b_part1.row1_shareholder_class1_col_d": 100000,
      // Schedule B, Part II, shareholder 1, stock class 1 — (c) Number of shares held at beginning
      "form-5471.1.sch_b_part2.row1_shareholder_class1_col_c": 100000,
      // Schedule B, Part II, shareholder 1, stock class 1 — (d) Number of shares held at end of an
      "form-5471.1.sch_b_part2.row1_shareholder_class1_col_d": 100000,
      // Schedule C, line 1a — Gross receipts or sales (Functional Currency)
      "form-5471.2.schedule_c.1a_gross_receipts_sales_functional_currency": 640000,
      // Schedule C, line 1a — Gross receipts or sales (U.S. Dollars)
      "form-5471.2.schedule_c.1a_gross_receipts_sales_us_dollars": 723200,
      // Schedule C, line 1b — Returns and allowances (Functional Currency)
      "form-5471.2.schedule_c.1b_returns_allowances_functional_currency": 9000,
      // Schedule C, line 1b — Returns and allowances (U.S. Dollars)
      "form-5471.2.schedule_c.1b_returns_allowances_us_dollars": 10170,
      // Schedule C, line 1c — Subtract line 1b from line 1a (Functional Currency)
      "form-5471.2.schedule_c.1c_net_receipts_functional_currency": 631000,
      // Schedule C, line 1c — Subtract line 1b from line 1a (U.S. Dollars)
      "form-5471.2.schedule_c.1c_net_receipts_us_dollars": 713030,
      // Schedule C, line 2 — Cost of goods sold (Functional Currency)
      "form-5471.2.schedule_c.2_cost_of_goods_sold_functional_currency": 445000,
      // Schedule C, line 2 — Cost of goods sold (U.S. Dollars)
      "form-5471.2.schedule_c.2_cost_of_goods_sold_us_dollars": 502850,
      // Schedule C, line 3 — Gross profit (subtract line 2 from line 1c) (Functional Currency)
      "form-5471.2.schedule_c.3_gross_profit_functional_currency": 186000,
      // Schedule C, line 3 — Gross profit (subtract line 2 from line 1c) (U.S. Dollars)
      "form-5471.2.schedule_c.3_gross_profit_us_dollars": 210180,
      // Schedule C, line 4 — Dividends (Functional Currency)
      "form-5471.2.schedule_c.4_dividends_functional_currency": 800,
      // Schedule C, line 4 — Dividends (U.S. Dollars)
      "form-5471.2.schedule_c.4_dividends_us_dollars": 904,
      // Schedule C, line 5 — Interest (Functional Currency)
      "form-5471.2.schedule_c.5_interest_income_functional_currency": 5200,
      // Schedule C, line 5 — Interest (U.S. Dollars)
      "form-5471.2.schedule_c.5_interest_income_us_dollars": 5876,
      // Schedule C, line 6a — Gross rents (Functional Currency)
      "form-5471.2.schedule_c.6a_gross_rents_functional_currency": 3000,
      // Schedule C, line 6a — Gross rents (U.S. Dollars)
      "form-5471.2.schedule_c.6a_gross_rents_us_dollars": 3390,
      // Schedule C, line 6b — Gross royalties and license fees (Functional Currency)
      "form-5471.2.schedule_c.6b_gross_royalties_license_fees_functional_currency": 1200,
      // Schedule C, line 6b — Gross royalties and license fees (U.S. Dollars)
      "form-5471.2.schedule_c.6b_gross_royalties_license_fees_us_dollars": 1356,
      // Schedule C, line 7 — Net gain or (loss) on sale of capital assets (Functional Currency)
      "form-5471.2.schedule_c.7_net_gain_capital_assets_functional_currency": 1600,
      // Schedule C, line 7 — Net gain or (loss) on sale of capital assets (U.S. Dollars)
      "form-5471.2.schedule_c.7_net_gain_capital_assets_us_dollars": 1808,
      // Schedule C, line 8a — Foreign currency transaction gain or loss—unrealized (Functional Cur
      "form-5471.2.schedule_c.8a_currency_gain_unrealized_functional_currency": -600,
      // Schedule C, line 8a — Foreign currency transaction gain or loss—unrealized (U.S. Dollars)
      "form-5471.2.schedule_c.8a_currency_gain_unrealized_us_dollars": -678,
      // Schedule C, line 8b — Foreign currency transaction gain or loss—realized (Functional Curre
      "form-5471.2.schedule_c.8b_currency_gain_realized_functional_currency": 400,
      // Schedule C, line 8b — Foreign currency transaction gain or loss—realized (U.S. Dollars)
      "form-5471.2.schedule_c.8b_currency_gain_realized_us_dollars": 452,
      // Schedule C, line 9 — Other income (attach statement) (Functional Currency)
      "form-5471.2.schedule_c.9_other_income_functional_currency": 900,
      // Schedule C, line 9 — Other income (attach statement) (U.S. Dollars)
      "form-5471.2.schedule_c.9_other_income_us_dollars": 1017,
      // Schedule C, line 10 — Total income (add lines 3 through 9) (Functional Currency)
      "form-5471.2.schedule_c.10_total_income_functional_currency": 198500,
      // Schedule C, line 10 — Total income (add lines 3 through 9) (U.S. Dollars)
      "form-5471.2.schedule_c.10_total_income_us_dollars": 224305,
      // Schedule C, line 11 — Compensation not deducted elsewhere (Functional Currency)
      "form-5471.2.schedule_c.11_compensation_not_deducted_elsewhere_functional_currency": 62000,
      // Schedule C, line 11 — Compensation not deducted elsewhere (U.S. Dollars)
      "form-5471.2.schedule_c.11_compensation_not_deducted_elsewhere_us_dollars": 70060,
      // Schedule C, line 12a — Rents (Functional Currency)
      "form-5471.2.schedule_c.12a_rents_expense_functional_currency": 18000,
      // Schedule C, line 12a — Rents (U.S. Dollars)
      "form-5471.2.schedule_c.12a_rents_expense_us_dollars": 20340,
      // Schedule C, line 12b — Royalties and license fees (Functional Currency)
      "form-5471.2.schedule_c.12b_royalties_license_fees_expense_functional_currency": 2000,
      // Schedule C, line 12b — Royalties and license fees (U.S. Dollars)
      "form-5471.2.schedule_c.12b_royalties_license_fees_expense_us_dollars": 2260,
      // Schedule C, line 13 — Interest (Functional Currency)
      "form-5471.2.schedule_c.13_interest_expense_functional_currency": 3600,
      // Schedule C, line 13 — Interest (U.S. Dollars)
      "form-5471.2.schedule_c.13_interest_expense_us_dollars": 4068,
      // Schedule C, line 14 — Depreciation not deducted elsewhere (Functional Currency)
      "form-5471.2.schedule_c.14_depreciation_not_deducted_elsewhere_functional_currency": 7500,
      // Schedule C, line 14 — Depreciation not deducted elsewhere (U.S. Dollars)
      "form-5471.2.schedule_c.14_depreciation_not_deducted_elsewhere_us_dollars": 8475,
      // Schedule C, line 16 — Taxes (exclude income tax expense (benefit)) (Functional Currency)
      "form-5471.2.schedule_c.16_taxes_functional_currency": 2700,
      // Schedule C, line 16 — Taxes (exclude income tax expense (benefit)) (U.S. Dollars)
      "form-5471.2.schedule_c.16_taxes_us_dollars": 3051,
      // Schedule C, line 17 — Other deductions (attach statement—exclude income tax expense (benef
      "form-5471.2.schedule_c.17_other_deductions_functional_currency": 11000,
      // Schedule C, line 17 — Other deductions (attach statement—exclude income tax expense (benef
      "form-5471.2.schedule_c.17_other_deductions_us_dollars": 12430,
      // Schedule C, line 18 — Total deductions (add lines 11 through 17) (Functional Currency)
      "form-5471.2.schedule_c.18_total_deductions_functional_currency": 106800,
      // Schedule C, line 18 — Total deductions (add lines 11 through 17) (U.S. Dollars)
      "form-5471.2.schedule_c.18_total_deductions_us_dollars": 120684,
      // Schedule C, line 19 — Net income or (loss) before unusual or infrequently occurring items,
      "form-5471.2.schedule_c.19_net_income_before_unusual_items_functional_currency": 91700,
      // Schedule C, line 19 — Net income or (loss) before unusual or infrequently occurring items,
      "form-5471.2.schedule_c.19_net_income_before_unusual_items_us_dollars": 103621,
      // Schedule C, line 20 — Unusual or infrequently occurring items (Functional Currency)
      "form-5471.2.schedule_c.20_unusual_infrequent_items_functional_currency": -1500,
      // Schedule C, line 20 — Unusual or infrequently occurring items (U.S. Dollars)
      "form-5471.2.schedule_c.20_unusual_infrequent_items_us_dollars": -1695,
      // Schedule C, line 21a — Income tax expense (benefit)—current (Functional Currency)
      "form-5471.2.schedule_c.21a_income_tax_expense_current_functional_currency": 10700,
      // Schedule C, line 21a — Income tax expense (benefit)—current (U.S. Dollars)
      "form-5471.2.schedule_c.21a_income_tax_expense_current_us_dollars": 12091,
      // Schedule C, line 21b — Income tax expense (benefit)—deferred (Functional Currency)
      "form-5471.2.schedule_c.21b_income_tax_expense_deferred_functional_currency": 600,
      // Schedule C, line 21b — Income tax expense (benefit)—deferred (U.S. Dollars)
      "form-5471.2.schedule_c.21b_income_tax_expense_deferred_us_dollars": 678,
      // Schedule C, line 22 — Current year net income or (loss) per books (combine lines 19 throug
      "form-5471.2.schedule_c.22_net_income_per_books_functional_currency": 78900,
      // Schedule C, line 22 — Current year net income or (loss) per books (combine lines 19 throug
      "form-5471.2.schedule_c.22_net_income_per_books_us_dollars": 89157,
      // Schedule C, line 23a — Foreign currency translation adjustments (U.S. Dollars)
      "form-5471.2.schedule_c.23a_currency_translation_adjustments_us_dollars": 7150,
      // Schedule C, line 23b — Other comprehensive income: Other (Functional Currency)
      "form-5471.2.schedule_c.23b_other_comprehensive_income_other_functional_currency": 1000,
      // Schedule C, line 23b — Other comprehensive income: Other (U.S. Dollars)
      "form-5471.2.schedule_c.23b_other_comprehensive_income_other_us_dollars": 1130,
      // Schedule C, line 23c — Income tax expense (benefit) related to other comprehensive income
      "form-5471.2.schedule_c.23c_income_tax_expense_oci_functional_currency": 125,
      // Schedule C, line 23c — Income tax expense (benefit) related to other comprehensive income
      "form-5471.2.schedule_c.23c_income_tax_expense_oci_us_dollars": 141,
      // Schedule C, line 24 — Other comprehensive income (loss), net of tax (line 23a plus line 23
      "form-5471.2.schedule_c.24_other_comprehensive_income_net_functional_currency": 875,
      // Schedule C, line 24 — Other comprehensive income (loss), net of tax (line 23a plus line 23
      "form-5471.2.schedule_c.24_other_comprehensive_income_net_us_dollars": 8139,
      // Schedule F, Line 1 — Cash — (a) Beginning of annual accounting period
      "form-5471.3.schedule_f.1_cash_col_a": 210000,
      // Schedule F, Line 1 — Cash — (b) End of annual accounting period
      "form-5471.3.schedule_f.1_cash_col_b": 229207,
      // Schedule F, Line 2a — Trade notes and accounts receivable — (a) Beginning of annual accoun
      "form-5471.3.schedule_f.2a_trade_notes_accounts_receivable_col_a": 180000,
      // Schedule F, Line 2a — Trade notes and accounts receivable — (b) End of annual accounting p
      "form-5471.3.schedule_f.2a_trade_notes_accounts_receivable_col_b": 196500,
      // Schedule F, Line 2b — Less allowance for bad debts — (a) Beginning of annual accounting pe
      "form-5471.3.schedule_f.2b_allowance_bad_debts_col_a": 6000,
      // Schedule F, Line 2b — Less allowance for bad debts — (b) End of annual accounting period
      "form-5471.3.schedule_f.2b_allowance_bad_debts_col_b": 7200,
      // Schedule F, Line 3 — Derivatives (assets) — (a) Beginning of annual accounting period
      "form-5471.3.schedule_f.3_derivatives_col_a": 3500,
      // Schedule F, Line 3 — Derivatives (assets) — (b) End of annual accounting period
      "form-5471.3.schedule_f.3_derivatives_col_b": 2800,
      // Schedule F, Line 4 — Inventories — (a) Beginning of annual accounting period
      "form-5471.3.schedule_f.4_inventories_col_a": 240000,
      // Schedule F, Line 4 — Inventories — (b) End of annual accounting period
      "form-5471.3.schedule_f.4_inventories_col_b": 251300,
      // Schedule F, Line 5 — Other current assets (attach statement) — (a) Beginning of annual acc
      "form-5471.3.schedule_f.5_other_current_assets_col_a": 12000,
      // Schedule F, Line 5 — Other current assets (attach statement) — (b) End of annual accountin
      "form-5471.3.schedule_f.5_other_current_assets_col_b": 14600,
      // Schedule F, Line 6 — Loans to shareholders and other related persons — (b) End of annual a
      "form-5471.3.schedule_f.6_loans_to_shareholders_col_b": 15000,
      // Schedule F, Line 8 — Other investments (attach statement) — (a) Beginning of annual accoun
      "form-5471.3.schedule_f.8_other_investments_col_a": 45000,
      // Schedule F, Line 8 — Other investments (attach statement) — (b) End of annual accounting p
      "form-5471.3.schedule_f.8_other_investments_col_b": 47500,
      // Schedule F, Line 9a — Buildings and other depreciable assets — (a) Beginning of annual acc
      "form-5471.3.schedule_f.9a_buildings_depreciable_assets_col_a": 150000,
      // Schedule F, Line 9a — Buildings and other depreciable assets — (b) End of annual accountin
      "form-5471.3.schedule_f.9a_buildings_depreciable_assets_col_b": 168000,
      // Schedule F, Line 9b — Less accumulated depreciation — (a) Beginning of annual accounting p
      "form-5471.3.schedule_f.9b_accumulated_depreciation_col_a": 60000,
      // Schedule F, Line 9b — Less accumulated depreciation — (b) End of annual accounting period
      "form-5471.3.schedule_f.9b_accumulated_depreciation_col_b": 76950,
      // Schedule F, Line 11 — Land (net of any amortization) — (a) Beginning of annual accounting
      "form-5471.3.schedule_f.11_land_col_a": 85000,
      // Schedule F, Line 11 — Land (net of any amortization) — (b) End of annual accounting period
      "form-5471.3.schedule_f.11_land_col_b": 85000,
      // Schedule F, Line 12a — Intangible assets: Goodwill — (a) Beginning of annual accounting pe
      "form-5471.3.schedule_f.12a_goodwill_col_a": 30000,
      // Schedule F, Line 12a — Intangible assets: Goodwill — (b) End of annual accounting period
      "form-5471.3.schedule_f.12a_goodwill_col_b": 30000,
      // Schedule F, Line 12b — Intangible assets: Organization costs — (a) Beginning of annual acc
      "form-5471.3.schedule_f.12b_organization_costs_col_a": 4000,
      // Schedule F, Line 12b — Intangible assets: Organization costs — (b) End of annual accountin
      "form-5471.3.schedule_f.12b_organization_costs_col_b": 4000,
      // Schedule F, Line 12c — Intangible assets: Patents, trademarks, and other intangible assets
      "form-5471.3.schedule_f.12c_patents_trademarks_other_intangibles_col_a": 18000,
      // Schedule F, Line 12c — Intangible assets: Patents, trademarks, and other intangible assets
      "form-5471.3.schedule_f.12c_patents_trademarks_other_intangibles_col_b": 18000,
      // Schedule F, Line 12d — Less accumulated amortization for lines 12a, 12b, and 12c — (a) Beg
      "form-5471.3.schedule_f.12d_accumulated_amortization_col_a": 9000,
      // Schedule F, Line 12d — Less accumulated amortization for lines 12a, 12b, and 12c — (b) End
      "form-5471.3.schedule_f.12d_accumulated_amortization_col_b": 11600,
      // Schedule F, Line 13 — Other assets (attach statement) — (a) Beginning of annual accounting
      "form-5471.3.schedule_f.13_other_assets_col_a": 6500,
      // Schedule F, Line 13 — Other assets (attach statement) — (b) End of annual accounting perio
      "form-5471.3.schedule_f.13_other_assets_col_b": 5900,
      // Schedule F, Line 14 — Total assets — (a) Beginning of annual accounting period
      "form-5471.3.schedule_f.14_total_assets_col_a": 909000,
      // Schedule F, Line 14 — Total assets — (b) End of annual accounting period
      "form-5471.3.schedule_f.14_total_assets_col_b": 972057,
      // Schedule F, Line 15 — Accounts payable — (a) Beginning of annual accounting period
      "form-5471.3.schedule_f.15_accounts_payable_col_a": 140000,
      // Schedule F, Line 15 — Accounts payable — (b) End of annual accounting period
      "form-5471.3.schedule_f.15_accounts_payable_col_b": 152300,
      // Schedule F, Line 16 — Other current liabilities (attach statement) — (a) Beginning of annu
      "form-5471.3.schedule_f.16_other_current_liabilities_col_a": 38000,
      // Schedule F, Line 16 — Other current liabilities (attach statement) — (b) End of annual acc
      "form-5471.3.schedule_f.16_other_current_liabilities_col_b": 41500,
      // Schedule F, Line 17 — Derivatives (liabilities) — (a) Beginning of annual accounting perio
      "form-5471.3.schedule_f.17_derivatives_col_a": 2000,
      // Schedule F, Line 17 — Derivatives (liabilities) — (b) End of annual accounting period
      "form-5471.3.schedule_f.17_derivatives_col_b": 1600,
      // Schedule F, Line 18 — Loans from shareholders and other related persons — (a) Beginning of
      "form-5471.3.schedule_f.18_loans_from_shareholders_col_a": 50000,
      // Schedule F, Line 18 — Loans from shareholders and other related persons — (b) End of annua
      "form-5471.3.schedule_f.18_loans_from_shareholders_col_b": 40000,
      // Schedule F, Line 19 — Other liabilities (attach statement) — (a) Beginning of annual accou
      "form-5471.3.schedule_f.19_other_liabilities_col_a": 21000,
      // Schedule F, Line 19 — Other liabilities (attach statement) — (b) End of annual accounting
      "form-5471.3.schedule_f.19_other_liabilities_col_b": 19500,
      // Schedule F, Line 20b — Capital stock: Common stock — (a) Beginning of annual accounting pe
      "form-5471.3.schedule_f.20b_common_stock_col_a": 100000,
      // Schedule F, Line 20b — Capital stock: Common stock — (b) End of annual accounting period
      "form-5471.3.schedule_f.20b_common_stock_col_b": 100000,
      // Schedule F, Line 21 — Paid-in or capital surplus (attach reconciliation) — (a) Beginning o
      "form-5471.3.schedule_f.21_paid_in_capital_surplus_col_a": 150000,
      // Schedule F, Line 21 — Paid-in or capital surplus (attach reconciliation) — (b) End of annu
      "form-5471.3.schedule_f.21_paid_in_capital_surplus_col_b": 150000,
      // Schedule F, Line 22 — Retained earnings — (a) Beginning of annual accounting period
      "form-5471.3.schedule_f.22_retained_earnings_col_a": 413000,
      // Schedule F, Line 22 — Retained earnings — (b) End of annual accounting period
      "form-5471.3.schedule_f.22_retained_earnings_col_b": 472157,
      // Schedule F, Line 23 — Less cost of treasury stock — (a) Beginning of annual accounting per
      "form-5471.3.schedule_f.23_cost_of_treasury_stock_col_a": 5000,
      // Schedule F, Line 23 — Less cost of treasury stock — (b) End of annual accounting period
      "form-5471.3.schedule_f.23_cost_of_treasury_stock_col_b": 5000,
      // Schedule F, Line 24 — Total liabilities and shareholders' equity — (a) Beginning of annual
      "form-5471.3.schedule_f.24_total_liabilities_shareholders_equity_col_a": 909000,
      // Schedule F, Line 24 — Total liabilities and shareholders' equity — (b) End of annual accou
      "form-5471.3.schedule_f.24_total_liabilities_shareholders_equity_col_b": 972057,
      // Line 1e — Section 954(c) Subpart F Foreign Personal Holding Company Income (enter result f
      "form-5471.5.schedule_i.1e_foreign_personal_holding_income": 6250,
      // Line 1f — Section 954(d) Subpart F Foreign Base Company Sales Income (enter result from Wo
      "form-5471.5.schedule_i.1f_foreign_base_sales_income": 84600,
      // Line 2 — Earnings invested in U.S. property (enter the result from Worksheet B)
      "form-5471.5.schedule_i.2_earnings_invested_us_property": 15000,
      // Line 6 — Exchange gain or (loss) on a distribution of previously taxed earnings and profit
      "form-5471.5.schedule_i.6_exchange_gain_loss_ptep": 640,
    },
    renderedText: {
      // The corporation's calendar-year annual accounting period, and the filer's
      "form-5471.0.header.accounting_period_beginning": "01/01",
      "form-5471.0.header.accounting_period_ending_year": "25",
      "form-5471.0.header.filer_name": "Aeldra Thornwick",
      "form-5471.0.header.a_identifying_number": "400-00-5471",
      // Item C — she owns all of the voting stock
      "form-5471.0.header.c_voting_stock_percentage": "100",
      "form-5471.0.header.filer_tax_year_ending": "12/31",
      // Lines 1a, 1b(2), 1d, 1f and 1h
      "form-5471.0.line.1a_foreign_corporation_name_address":
        "Corrib Outdoor Supply Limited, 14 Quay Street, Galway H91 X2C4, Ireland",
      "form-5471.0.line.1b2_reference_id_number": "CORRIB2023",
      "form-5471.0.line.1d_date_of_incorporation": "06/12/2019",
      "form-5471.0.line.1f_principal_business_activity_code": "423910",
      "form-5471.0.line.1h_functional_currency_code": "EUR",
      // Schedule B, Part I, column (e) — all of the subpart F income
      "form-5471.1.sch_b_part1.row1_shareholder_col_e": "100",
      "form-5471.5.schedule_i.us_shareholder_name": "Aeldra Thornwick",
    },
    renderedChecked: [
      // Item B — Categories 4 and 5a: only 4 is checked
      "form-5471.0.header.b_category_4",
      // Schedule G — line 6a No (an individual claims no FDII deduction), line 18a Yes
      "form-5471.4.schedule_g.6a_fdii_deduction_claimed_no",
      "form-5471.4.schedule_g.18a_loan_within_safe_haven_yes",
      "form-5471.5.schedule_i.7a_income_blocked_no",
    ],
    renderedBlank: [
      "form-5471.0.header.b_category_5a",
      // Lines 19a and 19b are for a domestic corporation filer only
      "form-5471.4.schedule_g.19a_covered_debt_instrument_no",
      // Schedule I line 1a: a noncorporate shareholder leaves it blank
      "form-5471.5.schedule_i.1a_section_964e4_dividend_income",
    ],
  },
  "schedule-1": {
    engineFields: {
      // Line 8n — Section 951(a) inclusion (see instructions)
      "schedule-1.0.line.8n": 105850,
      // Line 8z — Other income amount
      "schedule-1.0.line.8z": 640,
      // Line 9 — Total other income. Add lines 8a through 8z
      "schedule-1.0.line.9": 106490,
      // Line 10 — Combine lines 1 through 7 and 9. This is your additional income
      "schedule-1.0.line.10": 106490,
    },
    renderedText: {
      // Line 8z — one item: Form 5471 Schedule I line 6
      "schedule-1.0.line.8z_type": "Form 5471",
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 61000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 61000,
      // Line 8 — Additional income from Schedule 1, line 10
      "form-1040.line.8": 106490,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 167490,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 167490,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 167490,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 15750,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 151740,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 29265,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 29265,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 29265,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 29265,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 7100,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 7100,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 7100,
      // Line 37 — Amount you owe
      "form-1040.line.37": 22165,
    },
  },
};

export function aeldraExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
