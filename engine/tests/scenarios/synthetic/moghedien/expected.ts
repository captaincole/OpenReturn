/*
 * moghedien — LOCKED expected values, drafted from the engine's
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
    // Copy 1 of 2: Kestrel Instruments (tested income). Copy 2, Brightwater, is in the golden PDF and the unit tests.
    renderedText: {
      // Header (added by hand: the draft leaves out text fields)
      "form-5471-schedule-i-1.0.header.filer_name": "Moghedien Ashgrove",
      "form-5471-schedule-i-1.0.header.filer_identifying_number": "400-00-5472",
      "form-5471-schedule-i-1.0.header.foreign_corporation_name": "Kestrel Instruments Pte. Ltd.",
      "form-5471-schedule-i-1.0.header.foreign_corporation_ein": "00-0054711",
      "form-5471-schedule-i-1.0.header.separate_category_code": "GEN",
      // Conversion rate column: the H.10 2025 business-day average for SGD, 1.3065, to four places (added by hand)
      "form-5471-schedule-i-1.0.line.6_tested_income_loss_col_conversion_rate": "1.3065",
      "form-5471-schedule-i-1.0.line.7_tested_foreign_income_taxes_col_conversion_rate": "1.3065",
      "form-5471-schedule-i-1.0.line.8_qbai_col_conversion_rate": "1.3065",
      "form-5471-schedule-i-1.0.line.9d_tested_interest_expense_col_conversion_rate": "1.3065",
      "form-5471-schedule-i-1.0.line.10c_tested_interest_income_col_conversion_rate": "1.3065",
    },
    engineFields: {
      // Line 9c — a tested income CFC has no tested loss QBAI amount (added by hand: the draft leaves out zeros)
      "form-5471-schedule-i-1.0.line.9c_tested_loss_qbai_amount": 0,
      // Line 1, Functional currency column — Gross income
      "form-5471-schedule-i-1.0.line.1_gross_income_col_functional_currency": 2860000,
      // Line 2a — Exclusions: Effectively connected income
      "form-5471-schedule-i-1.0.line.2a_effectively_connected_income": 120000,
      // Line 2b — Exclusions: Subpart F income
      "form-5471-schedule-i-1.0.line.2b_subpart_f_income": 210000,
      // Line 2c — Exclusions: High-tax exception income per section 954(b)(4)
      "form-5471-schedule-i-1.0.line.2c_high_tax_exception_income": 95000,
      // Line 3, Functional currency column — Total exclusions (combine lines 2a through 2e)
      "form-5471-schedule-i-1.0.line.3_total_exclusions_col_functional_currency": 425000,
      // Line 4, Functional currency column — Gross income less total exclusions (line 1 minus line
      "form-5471-schedule-i-1.0.line.4_gross_income_less_exclusions_col_functional_currency": 2435000,
      // Line 5, Functional currency column — Deductions properly allocable to amount on line 4
      "form-5471-schedule-i-1.0.line.5_allocable_deductions_col_functional_currency": 1965000,
      // Line 6, Functional currency column — Tested income (loss) (line 4 minus line 5)
      "form-5471-schedule-i-1.0.line.6_tested_income_loss_col_functional_currency": 470000,
      // Line 6, U.S. dollars column — Tested income (loss) (line 4 minus line 5)
      "form-5471-schedule-i-1.0.line.6_tested_income_loss_col_us_dollars": 359740,
      // Line 7, Functional currency column — Tested foreign income taxes
      "form-5471-schedule-i-1.0.line.7_tested_foreign_income_taxes_col_functional_currency": 79900,
      // Line 7, U.S. dollars column — Tested foreign income taxes
      "form-5471-schedule-i-1.0.line.7_tested_foreign_income_taxes_col_us_dollars": 61156,
      // Line 8, Functional currency column — Qualified business asset investment (QBAI)
      "form-5471-schedule-i-1.0.line.8_qbai_col_functional_currency": 1250000,
      // Line 8, U.S. dollars column — Qualified business asset investment (QBAI)
      "form-5471-schedule-i-1.0.line.8_qbai_col_us_dollars": 956755,
      // Line 9a — Interest expense included on line 5
      "form-5471-schedule-i-1.0.line.9a_interest_expense_on_line_5": 64000,
      // Line 9d, Functional currency column — Tested interest expense (line 9a minus the sum of li
      "form-5471-schedule-i-1.0.line.9d_tested_interest_expense_col_functional_currency": 64000,
      // Line 9d, U.S. dollars column — Tested interest expense (line 9a minus the sum of line 9b a
      "form-5471-schedule-i-1.0.line.9d_tested_interest_expense_col_us_dollars": 48986,
      // Line 10a — Interest income included in line 4
      "form-5471-schedule-i-1.0.line.10a_interest_income_on_line_4": 18500,
      // Line 10c, Functional currency column — Tested interest income (line 10a minus line 10b). I
      "form-5471-schedule-i-1.0.line.10c_tested_interest_income_col_functional_currency": 18500,
      // Line 10c, U.S. dollars column — Tested interest income (line 10a minus line 10b). If zero
      "form-5471-schedule-i-1.0.line.10c_tested_interest_income_col_us_dollars": 14160,
    },
  },
  "form-5471": {
    engineFields: {
      // Line 2b(i) — If a U.S. income tax return was filed, enter: Taxable income or (loss)
      "form-5471.0.line.2b_i_us_taxable_income_or_loss": 61000,
      // Line 2b(ii) — If a U.S. income tax return was filed, enter: U.S. income tax paid (after al
      "form-5471.0.line.2b_ii_us_income_tax_paid": 12810,
      // Schedule A, row 1 — (b)(i) Number of shares issued and outstanding: Beginning of annual ac
      "form-5471.0.schedule_a.row1_shares_beginning_col_b_i": 500000,
      // Schedule A, row 1 — (b)(ii) Number of shares issued and outstanding: End of annual account
      "form-5471.0.schedule_a.row1_shares_end_col_b_ii": 500000,
      // Schedule B, Part I, shareholder 1, stock class 1 — (c) Number of shares held at beginning
      "form-5471.1.sch_b_part1.row1_shareholder_class1_col_c": 500000,
      // Schedule B, Part I, shareholder 1, stock class 1 — (d) Number of shares held at end of ann
      "form-5471.1.sch_b_part1.row1_shareholder_class1_col_d": 500000,
      // Schedule B, Part II, shareholder 1, stock class 1 — (c) Number of shares held at beginning
      "form-5471.1.sch_b_part2.row1_shareholder_class1_col_c": 500000,
      // Schedule B, Part II, shareholder 1, stock class 1 — (d) Number of shares held at end of an
      "form-5471.1.sch_b_part2.row1_shareholder_class1_col_d": 500000,
      // Schedule C, line 1a — Gross receipts or sales (Functional Currency)
      "form-5471.2.schedule_c.1a_gross_receipts_sales_functional_currency": 8950000,
      // Schedule C, line 1a — Gross receipts or sales (U.S. Dollars)
      "form-5471.2.schedule_c.1a_gross_receipts_sales_us_dollars": 6847743,
      // Schedule C, line 1b — Returns and allowances (Functional Currency)
      "form-5471.2.schedule_c.1b_returns_allowances_functional_currency": 50000,
      // Schedule C, line 1b — Returns and allowances (U.S. Dollars)
      "form-5471.2.schedule_c.1b_returns_allowances_us_dollars": 38256,
      // Schedule C, line 1c — Subtract line 1b from line 1a (Functional Currency)
      "form-5471.2.schedule_c.1c_net_receipts_functional_currency": 8900000,
      // Schedule C, line 1c — Subtract line 1b from line 1a (U.S. Dollars)
      "form-5471.2.schedule_c.1c_net_receipts_us_dollars": 6809487,
      // Schedule C, line 2 — Cost of goods sold (Functional Currency)
      "form-5471.2.schedule_c.2_cost_of_goods_sold_functional_currency": 6330000,
      // Schedule C, line 2 — Cost of goods sold (U.S. Dollars)
      "form-5471.2.schedule_c.2_cost_of_goods_sold_us_dollars": 4843152,
      // Schedule C, line 3 — Gross profit (subtract line 2 from line 1c) (Functional Currency)
      "form-5471.2.schedule_c.3_gross_profit_functional_currency": 2570000,
      // Schedule C, line 3 — Gross profit (subtract line 2 from line 1c) (U.S. Dollars)
      "form-5471.2.schedule_c.3_gross_profit_us_dollars": 1966335,
      // Schedule C, line 5 — Interest (Functional Currency)
      "form-5471.2.schedule_c.5_interest_income_functional_currency": 18500,
      // Schedule C, line 5 — Interest (U.S. Dollars)
      "form-5471.2.schedule_c.5_interest_income_us_dollars": 14155,
      // Schedule C, line 6a — Gross rents (Functional Currency)
      "form-5471.2.schedule_c.6a_gross_rents_functional_currency": 120000,
      // Schedule C, line 6a — Gross rents (U.S. Dollars)
      "form-5471.2.schedule_c.6a_gross_rents_us_dollars": 91813,
      // Schedule C, line 6b — Gross royalties and license fees (Functional Currency)
      "form-5471.2.schedule_c.6b_gross_royalties_license_fees_functional_currency": 95000,
      // Schedule C, line 6b — Gross royalties and license fees (U.S. Dollars)
      "form-5471.2.schedule_c.6b_gross_royalties_license_fees_us_dollars": 72686,
      // Schedule C, line 9 — Other income (attach statement) (Functional Currency)
      "form-5471.2.schedule_c.9_other_income_functional_currency": 56500,
      // Schedule C, line 9 — Other income (attach statement) (U.S. Dollars)
      "form-5471.2.schedule_c.9_other_income_us_dollars": 43229,
      // Schedule C, line 10 — Total income (add lines 3 through 9) (Functional Currency)
      "form-5471.2.schedule_c.10_total_income_functional_currency": 2860000,
      // Schedule C, line 10 — Total income (add lines 3 through 9) (U.S. Dollars)
      "form-5471.2.schedule_c.10_total_income_us_dollars": 2188218,
      // Schedule C, line 11 — Compensation not deducted elsewhere (Functional Currency)
      "form-5471.2.schedule_c.11_compensation_not_deducted_elsewhere_functional_currency": 1100000,
      // Schedule C, line 11 — Compensation not deducted elsewhere (U.S. Dollars)
      "form-5471.2.schedule_c.11_compensation_not_deducted_elsewhere_us_dollars": 841622,
      // Schedule C, line 12a — Rents (Functional Currency)
      "form-5471.2.schedule_c.12a_rents_expense_functional_currency": 180000,
      // Schedule C, line 12a — Rents (U.S. Dollars)
      "form-5471.2.schedule_c.12a_rents_expense_us_dollars": 137720,
      // Schedule C, line 13 — Interest (Functional Currency)
      "form-5471.2.schedule_c.13_interest_expense_functional_currency": 64000,
      // Schedule C, line 13 — Interest (U.S. Dollars)
      "form-5471.2.schedule_c.13_interest_expense_us_dollars": 48967,
      // Schedule C, line 14 — Depreciation not deducted elsewhere (Functional Currency)
      "form-5471.2.schedule_c.14_depreciation_not_deducted_elsewhere_functional_currency": 150000,
      // Schedule C, line 14 — Depreciation not deducted elsewhere (U.S. Dollars)
      "form-5471.2.schedule_c.14_depreciation_not_deducted_elsewhere_us_dollars": 114767,
      // Schedule C, line 16 — Taxes (exclude income tax expense (benefit)) (Functional Currency)
      "form-5471.2.schedule_c.16_taxes_functional_currency": 41000,
      // Schedule C, line 16 — Taxes (exclude income tax expense (benefit)) (U.S. Dollars)
      "form-5471.2.schedule_c.16_taxes_us_dollars": 31370,
      // Schedule C, line 17 — Other deductions (attach statement—exclude income tax expense (benef
      "form-5471.2.schedule_c.17_other_deductions_functional_currency": 560000,
      // Schedule C, line 17 — Other deductions (attach statement—exclude income tax expense (benef
      "form-5471.2.schedule_c.17_other_deductions_us_dollars": 428462,
      // Schedule C, line 18 — Total deductions (add lines 11 through 17) (Functional Currency)
      "form-5471.2.schedule_c.18_total_deductions_functional_currency": 2095000,
      // Schedule C, line 18 — Total deductions (add lines 11 through 17) (U.S. Dollars)
      "form-5471.2.schedule_c.18_total_deductions_us_dollars": 1602908,
      // Schedule C, line 19 — Net income or (loss) before unusual or infrequently occurring items,
      "form-5471.2.schedule_c.19_net_income_before_unusual_items_functional_currency": 765000,
      // Schedule C, line 19 — Net income or (loss) before unusual or infrequently occurring items,
      "form-5471.2.schedule_c.19_net_income_before_unusual_items_us_dollars": 585310,
      // Schedule C, line 21a — Income tax expense (benefit)—current (Functional Currency)
      "form-5471.2.schedule_c.21a_income_tax_expense_current_functional_currency": 120000,
      // Schedule C, line 21a — Income tax expense (benefit)—current (U.S. Dollars)
      "form-5471.2.schedule_c.21a_income_tax_expense_current_us_dollars": 91813,
      // Schedule C, line 22 — Current year net income or (loss) per books (combine lines 19 throug
      "form-5471.2.schedule_c.22_net_income_per_books_functional_currency": 645000,
      // Schedule C, line 22 — Current year net income or (loss) per books (combine lines 19 throug
      "form-5471.2.schedule_c.22_net_income_per_books_us_dollars": 493497,
      // Schedule F, Line 1 — Cash — (a) Beginning of annual accounting period
      "form-5471.3.schedule_f.1_cash_col_a": 410000,
      // Schedule F, Line 1 — Cash — (b) End of annual accounting period
      "form-5471.3.schedule_f.1_cash_col_b": 753497,
      // Schedule F, Line 2a — Trade notes and accounts receivable — (a) Beginning of annual accoun
      "form-5471.3.schedule_f.2a_trade_notes_accounts_receivable_col_a": 620000,
      // Schedule F, Line 2a — Trade notes and accounts receivable — (b) End of annual accounting p
      "form-5471.3.schedule_f.2a_trade_notes_accounts_receivable_col_b": 690000,
      // Schedule F, Line 4 — Inventories — (a) Beginning of annual accounting period
      "form-5471.3.schedule_f.4_inventories_col_a": 880000,
      // Schedule F, Line 4 — Inventories — (b) End of annual accounting period
      "form-5471.3.schedule_f.4_inventories_col_b": 910000,
      // Schedule F, Line 6 — Loans to shareholders and other related persons — (a) Beginning of an
      "form-5471.3.schedule_f.6_loans_to_shareholders_col_a": 150000,
      // Schedule F, Line 6 — Loans to shareholders and other related persons — (b) End of annual a
      "form-5471.3.schedule_f.6_loans_to_shareholders_col_b": 230000,
      // Schedule F, Line 9a — Buildings and other depreciable assets — (a) Beginning of annual acc
      "form-5471.3.schedule_f.9a_buildings_depreciable_assets_col_a": 1300000,
      // Schedule F, Line 9a — Buildings and other depreciable assets — (b) End of annual accountin
      "form-5471.3.schedule_f.9a_buildings_depreciable_assets_col_b": 1390000,
      // Schedule F, Line 9b — Less accumulated depreciation — (a) Beginning of annual accounting p
      "form-5471.3.schedule_f.9b_accumulated_depreciation_col_a": 340000,
      // Schedule F, Line 9b — Less accumulated depreciation — (b) End of annual accounting period
      "form-5471.3.schedule_f.9b_accumulated_depreciation_col_b": 455000,
      // Schedule F, Line 11 — Land (net of any amortization) — (a) Beginning of annual accounting
      "form-5471.3.schedule_f.11_land_col_a": 210000,
      // Schedule F, Line 11 — Land (net of any amortization) — (b) End of annual accounting period
      "form-5471.3.schedule_f.11_land_col_b": 210000,
      // Schedule F, Line 14 — Total assets — (a) Beginning of annual accounting period
      "form-5471.3.schedule_f.14_total_assets_col_a": 3230000,
      // Schedule F, Line 14 — Total assets — (b) End of annual accounting period
      "form-5471.3.schedule_f.14_total_assets_col_b": 3728497,
      // Schedule F, Line 15 — Accounts payable — (a) Beginning of annual accounting period
      "form-5471.3.schedule_f.15_accounts_payable_col_a": 540000,
      // Schedule F, Line 15 — Accounts payable — (b) End of annual accounting period
      "form-5471.3.schedule_f.15_accounts_payable_col_b": 575000,
      // Schedule F, Line 16 — Other current liabilities (attach statement) — (a) Beginning of annu
      "form-5471.3.schedule_f.16_other_current_liabilities_col_a": 160000,
      // Schedule F, Line 16 — Other current liabilities (attach statement) — (b) End of annual acc
      "form-5471.3.schedule_f.16_other_current_liabilities_col_b": 170000,
      // Schedule F, Line 19 — Other liabilities (attach statement) — (a) Beginning of annual accou
      "form-5471.3.schedule_f.19_other_liabilities_col_a": 900000,
      // Schedule F, Line 19 — Other liabilities (attach statement) — (b) End of annual accounting
      "form-5471.3.schedule_f.19_other_liabilities_col_b": 860000,
      // Schedule F, Line 20b — Capital stock: Common stock — (a) Beginning of annual accounting pe
      "form-5471.3.schedule_f.20b_common_stock_col_a": 500000,
      // Schedule F, Line 20b — Capital stock: Common stock — (b) End of annual accounting period
      "form-5471.3.schedule_f.20b_common_stock_col_b": 500000,
      // Schedule F, Line 22 — Retained earnings — (a) Beginning of annual accounting period
      "form-5471.3.schedule_f.22_retained_earnings_col_a": 1130000,
      // Schedule F, Line 22 — Retained earnings — (b) End of annual accounting period
      "form-5471.3.schedule_f.22_retained_earnings_col_b": 1623497,
      // Schedule F, Line 24 — Total liabilities and shareholders' equity — (a) Beginning of annual
      "form-5471.3.schedule_f.24_total_liabilities_shareholders_equity_col_a": 3230000,
      // Schedule F, Line 24 — Total liabilities and shareholders' equity — (b) End of annual accou
      "form-5471.3.schedule_f.24_total_liabilities_shareholders_equity_col_b": 3728497,
      // Line 1f — Section 954(d) Subpart F Foreign Base Company Sales Income (enter result from Wo
      "form-5471.5.schedule_i.1f_foreign_base_sales_income": 114767,
    },
  },
  "form-8992-schedule-a": {
    engineFields: {
      // Row 1, column (c) — Tested Income
      "form-8992-schedule-a.0.line.row_1_col_c": 359740,
      // Row 1, column (e) — Pro Rata Share of Tested Income
      "form-8992-schedule-a.0.line.row_1_col_e": 359602,
      // Row 1, column (g) — Pro Rata Share of Qualified Business Asset Investment (QBAI)
      "form-8992-schedule-a.0.line.row_1_col_g": 956389,
      // Row 1, column (i) — Pro Rata Share of Tested Interest Income
      "form-8992-schedule-a.0.line.row_1_col_i": 14155,
      // Row 1, column (j) — Pro Rata Share of Tested Interest Expense
      "form-8992-schedule-a.0.line.row_1_col_j": 48967,
      // Row 1, column (l) — GILTI Allocated to Tested Income CFCs (Multiply Form 8992, Part II, Li
      "form-8992-schedule-a.0.line.row_1_col_l": 158854,
      // Row 2, column (d) — Tested Loss
      "form-8992-schedule-a.0.line.row_2_col_d": 151575,
      // Row 2, column (f) — Pro Rata Share of Tested Loss
      "form-8992-schedule-a.0.line.row_2_col_f": 151515,
      // Row 2, column (h) — Pro Rata Share of Tested Loss QBAI Amount
      "form-8992-schedule-a.0.line.row_2_col_h": 43478,
      // Row 2, column (i) — Pro Rata Share of Tested Interest Income
      "form-8992-schedule-a.0.line.row_2_col_i": 4216,
      // Row 2, column (j) — Pro Rata Share of Tested Interest Expense
      "form-8992-schedule-a.0.line.row_2_col_j": 15810,
      // Line 1, column (c) — Totals: Tested Income
      "form-8992-schedule-a.0.line.total_col_c": 359740,
      // Line 1, column (d) — Totals: Tested Loss
      "form-8992-schedule-a.0.line.total_col_d": 151575,
      // Line 1, column (e) — Totals: Pro Rata Share of Tested Income
      "form-8992-schedule-a.0.line.total_col_e": 359602,
      // Line 1, column (f) — Totals: Pro Rata Share of Tested Loss
      "form-8992-schedule-a.0.line.total_col_f": 151515,
      // Line 1, column (g) — Totals: Pro Rata Share of Qualified Business Asset Investment (QBAI)
      "form-8992-schedule-a.0.line.total_col_g": 956389,
      // Line 1, column (h) — Totals: Pro Rata Share of Tested Loss QBAI Amount
      "form-8992-schedule-a.0.line.total_col_h": 43478,
      // Line 1, column (i) — Totals: Pro Rata Share of Tested Interest Income
      "form-8992-schedule-a.0.line.total_col_i": 18371,
      // Line 1, column (j) — Totals: Pro Rata Share of Tested Interest Expense
      "form-8992-schedule-a.0.line.total_col_j": 64777,
      // Line 1, column (l) — Totals: GILTI Allocated to Tested Income CFCs (Multiply Form 8992, Pa
      "form-8992-schedule-a.0.line.total_col_l": 158854,
    },
  },
  "form-8992": {
    engineFields: {
      // Part I, Line 1 — Sum of Pro Rata Share of Net Tested Income
      "form-8992.0.part1.1_sum_net_tested_income": 359602,
      // Part I, Line 2 — Sum of Pro Rata Share of Net Tested Loss
      "form-8992.0.part1.2_sum_net_tested_loss": 151515,
      // Part I, Line 3 — Net CFC Tested Income. Combine lines 1 and 2. If zero or less, stop here
      "form-8992.0.part1.3_net_cfc_tested_income": 208087,
      // Part II, Line 1 — Net CFC Tested Income. Enter amount from Part I, line 3
      "form-8992.0.part2.1_net_cfc_tested_income": 208087,
      // Part II, Line 2 — Deemed Tangible Income Return (DTIR)
      "form-8992.0.part2.2_deemed_tangible_income_return": 95639,
      // Part II, Line 3a — Sum of Pro Rata Share of Tested Interest Expense
      "form-8992.0.part2.3a_sum_tested_interest_expense": 64777,
      // Part II, Line 3b — Sum of Pro Rata Share of Tested Interest Income
      "form-8992.0.part2.3b_sum_tested_interest_income": 18371,
      // Part II, Line 3c — Specified Interest Expense
      "form-8992.0.part2.3c_specified_interest_expense": 46406,
      // Part II, Line 4 — Net DTIR. Subtract line 3c from line 2. If zero or less, enter -0-
      "form-8992.0.part2.4_net_dtir": 49233,
      // Part II, Line 5 — GILTI. Subtract line 4 from line 1. If zero or less, enter -0-
      "form-8992.0.part2.5_gilti": 158854,
    },
  },
  "schedule-1": {
    engineFields: {
      // Line 8n — Section 951(a) inclusion (see instructions)
      "schedule-1.0.line.8n": 114767,
      // Line 8o — Section 951A(a) inclusion (see instructions)
      "schedule-1.0.line.8o": 158854,
      // Line 9 — Total other income. Add lines 8a through 8z
      "schedule-1.0.line.9": 273621,
      // Line 10 — Combine lines 1 through 7 and 9. This is your additional income
      "schedule-1.0.line.10": 273621,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 148000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 148000,
      // Line 8 — Additional income from Schedule 1, line 10
      "form-1040.line.8": 273621,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 421621,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 421621,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 421621,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 15750,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 405871,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 111602,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 111602,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 111602,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 111602,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 24600,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 24600,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 24600,
      // Line 37 — Amount you owe
      "form-1040.line.37": 87002,
    },
  },
};

export function moghedienExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
