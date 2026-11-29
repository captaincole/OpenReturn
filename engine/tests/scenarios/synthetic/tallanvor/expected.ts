/*
 * tallanvor — LOCKED expected values, drafted from the engine's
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
  "form-5471-schedule-o": {
    engineFields: {
      // Part II, Section C, Row 1, column (e)(1) — Number of shares acquired directly
      "form-5471-schedule-o.0.part2_section_c.row_1_col_e_1": 60000,
      // Part II, Section C, Row 2, column (e)(1) — Number of shares acquired directly
      "form-5471-schedule-o.0.part2_section_c.row_2_col_e_1": 40000,
      // Part II, Section C, Row 3, column (e)(3) — Number of shares acquired constructively
      "form-5471-schedule-o.0.part2_section_c.row_3_col_e_3": 8000,
      // Part II, Section C, Row 1, column (f) — Amount paid or value given
      "form-5471-schedule-o.1.part2_section_c.row_1_col_f": 91325,
      // Part II, Section C, Row 2, column (f) — Amount paid or value given
      "form-5471-schedule-o.1.part2_section_c.row_2_col_f": 61500,
      // Part II, Section C, Row 3, column (f) — Amount paid or value given
      "form-5471-schedule-o.1.part2_section_c.row_3_col_f": 12400,
      // Part II, Section D, Row 1, column (e)(1) — Number of shares disposed of directly
      "form-5471-schedule-o.1.part2_section_d.row_1_col_e_1": 10000,
      // Part II, Section D, Row 1, column (f) — Amount received: a gift, "-0-" (section-d-disposition-of-stock::b02). Verified zero, added by hand.
      "form-5471-schedule-o.1.part2_section_d.row_1_col_f": 0,
      // Part II, Section E, Row 1, column (d)(2) — Fair market value of assets transferred
      "form-5471-schedule-o.1.part2_section_e.row_1_col_d_2": 503505,
      // Part II, Section E, Row 2, column (d)(2) — Fair market value of assets transferred
      "form-5471-schedule-o.1.part2_section_e.row_2_col_d_2": 14000,
      // Part II, Section E, Row 2, column (d)(3) — Adjusted basis of assets (if transferor was U.S
      "form-5471-schedule-o.1.part2_section_e.row_2_col_d_3": 14000,
    },
  },
  "form-5471": {
    engineFields: {
      // Schedule A, row 1 — (b)(i) Number of shares issued and outstanding: Beginning of annual ac
      "form-5471.0.schedule_a.row1_shares_beginning_col_b_i": 1000000,
      // Schedule A, row 1 — (b)(ii) Number of shares issued and outstanding: End of annual account
      "form-5471.0.schedule_a.row1_shares_end_col_b_ii": 1100000,
      // Schedule B, Part I, shareholder 1, stock class 1 — (c) Number of shares held at beginning
      "form-5471.1.sch_b_part1.row1_shareholder_class1_col_c": 50000,
      // Schedule B, Part I, shareholder 1, stock class 1 — (d) Number of shares held at end of ann
      "form-5471.1.sch_b_part1.row1_shareholder_class1_col_d": 140000,
      // Schedule B, Part I, shareholder 2, stock class 1 — (c) Number of shares held at beginning
      "form-5471.1.sch_b_part1.row2_shareholder_class1_col_c": 110000,
      // Schedule B, Part I, shareholder 2, stock class 1 — (d) Number of shares held at end of ann
      "form-5471.1.sch_b_part1.row2_shareholder_class1_col_d": 240000,
      // Schedule B, Part II, shareholder 1, stock class 1 — (c) Number of shares held at beginning
      "form-5471.1.sch_b_part2.row1_shareholder_class1_col_c": 700000,
      // Schedule B, Part II, shareholder 1, stock class 1 — (d) Number of shares held at end of an
      "form-5471.1.sch_b_part2.row1_shareholder_class1_col_d": 572000,
      // Schedule B, Part II, shareholder 2, stock class 1 — (c) Number of shares held at beginning
      "form-5471.1.sch_b_part2.row2_shareholder_class1_col_c": 110000,
      // Schedule B, Part II, shareholder 2, stock class 1 — (d) Number of shares held at end of an
      "form-5471.1.sch_b_part2.row2_shareholder_class1_col_d": 240000,
      // Schedule B, Part II, shareholder 3, stock class 1 — (c) Number of shares held at beginning
      "form-5471.1.sch_b_part2.row3_shareholder_class1_col_c": 50000,
      // Schedule B, Part II, shareholder 3, stock class 1 — (d) Number of shares held at end of an
      "form-5471.1.sch_b_part2.row3_shareholder_class1_col_d": 140000,
      // Schedule C, line 1a — Gross receipts or sales (Functional Currency)
      "form-5471.2.schedule_c.1a_gross_receipts_sales_functional_currency": 2400000,
      // Schedule C, line 1a — Gross receipts or sales (U.S. Dollars)
      "form-5471.2.schedule_c.1a_gross_receipts_sales_us_dollars": 2596800,
      // Schedule C, line 1c — Subtract line 1b from line 1a (Functional Currency)
      "form-5471.2.schedule_c.1c_net_receipts_functional_currency": 2400000,
      // Schedule C, line 1c — Subtract line 1b from line 1a (U.S. Dollars)
      "form-5471.2.schedule_c.1c_net_receipts_us_dollars": 2596800,
      // Schedule C, line 2 — Cost of goods sold (Functional Currency)
      "form-5471.2.schedule_c.2_cost_of_goods_sold_functional_currency": 1550000,
      // Schedule C, line 2 — Cost of goods sold (U.S. Dollars)
      "form-5471.2.schedule_c.2_cost_of_goods_sold_us_dollars": 1677100,
      // Schedule C, line 3 — Gross profit (subtract line 2 from line 1c) (Functional Currency)
      "form-5471.2.schedule_c.3_gross_profit_functional_currency": 850000,
      // Schedule C, line 3 — Gross profit (subtract line 2 from line 1c) (U.S. Dollars)
      "form-5471.2.schedule_c.3_gross_profit_us_dollars": 919700,
      // Schedule C, line 5 — Interest (Functional Currency)
      "form-5471.2.schedule_c.5_interest_income_functional_currency": 4000,
      // Schedule C, line 5 — Interest (U.S. Dollars)
      "form-5471.2.schedule_c.5_interest_income_us_dollars": 4328,
      // Schedule C, line 10 — Total income (add lines 3 through 9) (Functional Currency)
      "form-5471.2.schedule_c.10_total_income_functional_currency": 854000,
      // Schedule C, line 10 — Total income (add lines 3 through 9) (U.S. Dollars)
      "form-5471.2.schedule_c.10_total_income_us_dollars": 924028,
      // Schedule C, line 11 — Compensation not deducted elsewhere (Functional Currency)
      "form-5471.2.schedule_c.11_compensation_not_deducted_elsewhere_functional_currency": 420000,
      // Schedule C, line 11 — Compensation not deducted elsewhere (U.S. Dollars)
      "form-5471.2.schedule_c.11_compensation_not_deducted_elsewhere_us_dollars": 454440,
      // Schedule C, line 14 — Depreciation not deducted elsewhere (Functional Currency)
      "form-5471.2.schedule_c.14_depreciation_not_deducted_elsewhere_functional_currency": 95000,
      // Schedule C, line 14 — Depreciation not deducted elsewhere (U.S. Dollars)
      "form-5471.2.schedule_c.14_depreciation_not_deducted_elsewhere_us_dollars": 102790,
      // Schedule C, line 17 — Other deductions (attach statement—exclude income tax expense (benef
      "form-5471.2.schedule_c.17_other_deductions_functional_currency": 120000,
      // Schedule C, line 17 — Other deductions (attach statement—exclude income tax expense (benef
      "form-5471.2.schedule_c.17_other_deductions_us_dollars": 129840,
      // Schedule C, line 18 — Total deductions (add lines 11 through 17) (Functional Currency)
      "form-5471.2.schedule_c.18_total_deductions_functional_currency": 635000,
      // Schedule C, line 18 — Total deductions (add lines 11 through 17) (U.S. Dollars)
      "form-5471.2.schedule_c.18_total_deductions_us_dollars": 687070,
      // Schedule C, line 19 — Net income or (loss) before unusual or infrequently occurring items,
      "form-5471.2.schedule_c.19_net_income_before_unusual_items_functional_currency": 219000,
      // Schedule C, line 19 — Net income or (loss) before unusual or infrequently occurring items,
      "form-5471.2.schedule_c.19_net_income_before_unusual_items_us_dollars": 236958,
      // Schedule C, line 21a — Income tax expense (benefit)—current (Functional Currency)
      "form-5471.2.schedule_c.21a_income_tax_expense_current_functional_currency": 44000,
      // Schedule C, line 21a — Income tax expense (benefit)—current (U.S. Dollars)
      "form-5471.2.schedule_c.21a_income_tax_expense_current_us_dollars": 47608,
      // Schedule C, line 22 — Current year net income or (loss) per books (combine lines 19 throug
      "form-5471.2.schedule_c.22_net_income_per_books_functional_currency": 175000,
      // Schedule C, line 22 — Current year net income or (loss) per books (combine lines 19 throug
      "form-5471.2.schedule_c.22_net_income_per_books_us_dollars": 189350,
      // Schedule F, Line 1 — Cash — (a) Beginning of annual accounting period
      "form-5471.3.schedule_f.1_cash_col_a": 310000,
      // Schedule F, Line 1 — Cash — (b) End of annual accounting period
      "form-5471.3.schedule_f.1_cash_col_b": 365200,
      // Schedule F, Line 2a — Trade notes and accounts receivable — (a) Beginning of annual accoun
      "form-5471.3.schedule_f.2a_trade_notes_accounts_receivable_col_a": 420000,
      // Schedule F, Line 2a — Trade notes and accounts receivable — (b) End of annual accounting p
      "form-5471.3.schedule_f.2a_trade_notes_accounts_receivable_col_b": 455000,
      // Schedule F, Line 4 — Inventories — (a) Beginning of annual accounting period
      "form-5471.3.schedule_f.4_inventories_col_a": 380000,
      // Schedule F, Line 4 — Inventories — (b) End of annual accounting period
      "form-5471.3.schedule_f.4_inventories_col_b": 402500,
      // Schedule F, Line 9a — Buildings and other depreciable assets — (a) Beginning of annual acc
      "form-5471.3.schedule_f.9a_buildings_depreciable_assets_col_a": 900000,
      // Schedule F, Line 9a — Buildings and other depreciable assets — (b) End of annual accountin
      "form-5471.3.schedule_f.9a_buildings_depreciable_assets_col_b": 1440000,
      // Schedule F, Line 9b — Less accumulated depreciation — (a) Beginning of annual accounting p
      "form-5471.3.schedule_f.9b_accumulated_depreciation_col_a": 310000,
      // Schedule F, Line 9b — Less accumulated depreciation — (b) End of annual accounting period
      "form-5471.3.schedule_f.9b_accumulated_depreciation_col_b": 412790,
      // Schedule F, Line 11 — Land (net of any amortization) — (a) Beginning of annual accounting
      "form-5471.3.schedule_f.11_land_col_a": 150000,
      // Schedule F, Line 11 — Land (net of any amortization) — (b) End of annual accounting period
      "form-5471.3.schedule_f.11_land_col_b": 150000,
      // Schedule F, Line 14 — Total assets — (a) Beginning of annual accounting period
      "form-5471.3.schedule_f.14_total_assets_col_a": 1850000,
      // Schedule F, Line 14 — Total assets — (b) End of annual accounting period
      "form-5471.3.schedule_f.14_total_assets_col_b": 2399910,
      // Schedule F, Line 15 — Accounts payable — (a) Beginning of annual accounting period
      "form-5471.3.schedule_f.15_accounts_payable_col_a": 260000,
      // Schedule F, Line 15 — Accounts payable — (b) End of annual accounting period
      "form-5471.3.schedule_f.15_accounts_payable_col_b": 281400,
      // Schedule F, Line 19 — Other liabilities (attach statement) — (a) Beginning of annual accou
      "form-5471.3.schedule_f.19_other_liabilities_col_a": 140000,
      // Schedule F, Line 19 — Other liabilities (attach statement) — (b) End of annual accounting
      "form-5471.3.schedule_f.19_other_liabilities_col_b": 120000,
      // Schedule F, Line 20b — Capital stock: Common stock — (a) Beginning of annual accounting pe
      "form-5471.3.schedule_f.20b_common_stock_col_a": 1000000,
      // Schedule F, Line 20b — Capital stock: Common stock — (b) End of annual accounting period
      "form-5471.3.schedule_f.20b_common_stock_col_b": 1100000,
      // Schedule F, Line 21 — Paid-in or capital surplus (attach reconciliation) — (a) Beginning o
      "form-5471.3.schedule_f.21_paid_in_capital_surplus_col_a": 150000,
      // Schedule F, Line 21 — Paid-in or capital surplus (attach reconciliation) — (b) End of annu
      "form-5471.3.schedule_f.21_paid_in_capital_surplus_col_b": 554000,
      // Schedule F, Line 22 — Retained earnings — (a) Beginning of annual accounting period
      "form-5471.3.schedule_f.22_retained_earnings_col_a": 300000,
      // Schedule F, Line 22 — Retained earnings — (b) End of annual accounting period
      "form-5471.3.schedule_f.22_retained_earnings_col_b": 344510,
      // Schedule F, Line 24 — Total liabilities and shareholders' equity — (a) Beginning of annual
      "form-5471.3.schedule_f.24_total_liabilities_shareholders_equity_col_a": 1850000,
      // Schedule F, Line 24 — Total liabilities and shareholders' equity — (b) End of annual accou
      "form-5471.3.schedule_f.24_total_liabilities_shareholders_equity_col_b": 2399910,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 148000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 148000,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 148000,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 148000,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 148000,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 15750,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 132250,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 24587,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 24587,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 24587,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 24587,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 24600,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 24600,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 24600,
      // Line 34 — If line 33 is more than line 24, the amount you overpaid
      "form-1040.line.34": 13,
      // Line 35a — Amount of line 34 you want refunded to you
      "form-1040.line.35a": 13,
    },
  },
};

export function tallanvorExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
