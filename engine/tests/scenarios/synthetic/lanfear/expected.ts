/*
 * lanfear — LOCKED expected values, drafted from the engine's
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
      "form-5471-schedule-i-1.0.line.1_gross_income_col_functional_currency": 2520000,
      // Line 2b — Exclusions: Subpart F income
      "form-5471-schedule-i-1.0.line.2b_subpart_f_income": 272368,
      // Line 3, Functional currency column — Total exclusions (combine lines 2a through 2e)
      "form-5471-schedule-i-1.0.line.3_total_exclusions_col_functional_currency": 272368,
      // Line 4, Functional currency column — Gross income less total exclusions (line 1 minus line
      "form-5471-schedule-i-1.0.line.4_gross_income_less_exclusions_col_functional_currency": 2247632,
      // Line 5, Functional currency column — Deductions properly allocable to amount on line 4
      "form-5471-schedule-i-1.0.line.5_allocable_deductions_col_functional_currency": 923909,
      // Line 6, Functional currency column — Tested income (loss) (line 4 minus line 5)
      "form-5471-schedule-i-1.0.line.6_tested_income_loss_col_functional_currency": 1323723,
      // Line 6, U.S. dollars column — Tested income (loss) (line 4 minus line 5)
      "form-5471-schedule-i-1.0.line.6_tested_income_loss_col_us_dollars": 1494044,
      // Line 7, Functional currency column — Tested foreign income taxes
      "form-5471-schedule-i-1.0.line.7_tested_foreign_income_taxes_col_functional_currency": 382400,
      // Line 7, U.S. dollars column — Tested foreign income taxes
      "form-5471-schedule-i-1.0.line.7_tested_foreign_income_taxes_col_us_dollars": 431603,
      // Line 8, Functional currency column — Qualified business asset investment (QBAI)
      "form-5471-schedule-i-1.0.line.8_qbai_col_functional_currency": 338016,
      // Line 8, U.S. dollars column — Qualified business asset investment (QBAI)
      "form-5471-schedule-i-1.0.line.8_qbai_col_us_dollars": 381508,
    },
  },
  "form-8992-schedule-a": {
    engineFields: {
      // Row 1, column (c) — Tested Income
      "form-8992-schedule-a.0.line.row_1_col_c": 1494044,
      // Row 1, column (e) — Pro Rata Share of Tested Income
      "form-8992-schedule-a.0.line.row_1_col_e": 1494044,
      // Row 1, column (g) — Pro Rata Share of Qualified Business Asset Investment (QBAI)
      "form-8992-schedule-a.0.line.row_1_col_g": 381508,
      // Row 1, column (l) — GILTI Allocated to Tested Income CFCs (Multiply Form 8992, Part II, Li
      "form-8992-schedule-a.0.line.row_1_col_l": 1455893,
      // Line 1, column (c) — Totals: Tested Income
      "form-8992-schedule-a.0.line.total_col_c": 1494044,
      // Line 1, column (e) — Totals: Pro Rata Share of Tested Income
      "form-8992-schedule-a.0.line.total_col_e": 1494044,
      // Line 1, column (g) — Totals: Pro Rata Share of Qualified Business Asset Investment (QBAI)
      "form-8992-schedule-a.0.line.total_col_g": 381508,
      // Line 1, column (l) — Totals: GILTI Allocated to Tested Income CFCs (Multiply Form 8992, Pa
      "form-8992-schedule-a.0.line.total_col_l": 1455893,
    },
  },
  "form-8992": {
    engineFields: {
      // Part I, Line 1 — Sum of Pro Rata Share of Net Tested Income
      "form-8992.0.part1.1_sum_net_tested_income": 1494044,
      // Part I, Line 3 — Net CFC Tested Income. Combine lines 1 and 2. If zero or less, stop here
      "form-8992.0.part1.3_net_cfc_tested_income": 1494044,
      // Part II, Line 1 — Net CFC Tested Income. Enter amount from Part I, line 3
      "form-8992.0.part2.1_net_cfc_tested_income": 1494044,
      // Part II, Line 2 — Deemed Tangible Income Return (DTIR)
      "form-8992.0.part2.2_deemed_tangible_income_return": 38151,
      // Part II, Line 4 — Net DTIR. Subtract line 3c from line 2. If zero or less, enter -0-
      "form-8992.0.part2.4_net_dtir": 38151,
      // Part II, Line 5 — GILTI. Subtract line 4 from line 1. If zero or less, enter -0-
      "form-8992.0.part2.5_gilti": 1455893,
    },
  },
  "form-5471-schedule-e": {
    engineFields: {
      // Line 1, column (g) — Income Subject to Tax in the Foreign Jurisdiction
      "form-5471-schedule-e.0.part1_section1.1_col_g": 1840000,
      // Line 1, column (j) — Tax Paid or Accrued (in local currency in which the tax is payable)
      "form-5471-schedule-e.0.part1_section1.1_col_j": 382400,
      // Line 1, column (l) — Tax Paid or Accrued in U.S. Dollars (divide column (j) by column (k))
      "form-5471-schedule-e.0.part1_section1.1_col_l": 431603,
      // Line 1, column (m) — Tax Paid or Accrued in Functional Currency of Foreign Corporation
      "form-5471-schedule-e.0.part1_section1.1_col_m": 382400,
      // Line 2, column (g) — Income Subject to Tax in the Foreign Jurisdiction
      "form-5471-schedule-e.0.part1_section1.2_col_g": 60000,
      // Line 2, column (j) — Tax Paid or Accrued (in local currency in which the tax is payable)
      "form-5471-schedule-e.0.part1_section1.2_col_j": 21000,
      // Line 2, column (l) — Tax Paid or Accrued in U.S. Dollars (divide column (j) by column (k))
      "form-5471-schedule-e.0.part1_section1.2_col_l": 25271,
      // Line 2, column (m) — Tax Paid or Accrued in Functional Currency of Foreign Corporation
      "form-5471-schedule-e.0.part1_section1.2_col_m": 22350,
      // Line 3, column (g) — Income Subject to Tax in the Foreign Jurisdiction
      "form-5471-schedule-e.0.part1_section1.3_col_g": 30000,
      // Line 3, column (j) — Tax Paid or Accrued (in local currency in which the tax is payable)
      "form-5471-schedule-e.0.part1_section1.3_col_j": 7500,
      // Line 3, column (l) — Tax Paid or Accrued in U.S. Dollars (divide column (j) by column (k))
      "form-5471-schedule-e.0.part1_section1.3_col_l": 7500,
      // Line 3, column (m) — Tax Paid or Accrued in Functional Currency of Foreign Corporation
      "form-5471-schedule-e.0.part1_section1.3_col_m": 6800,
      // Line 5 — Total (combine lines 1 through 4 of column (l)). Also report amount on Schedule E
      "form-5471-schedule-e.0.part1_section1.5_col_l": 464374,
      // Line 6 — Total (combine lines 1 through 4 of column (m))
      "form-5471-schedule-e.0.part1_section1.6_col_m": 411550,
      // Line 1, column (f) — PTEP Distributed (enter amount in functional currency)
      "form-5471-schedule-e.0.part1_section2.1_col_f": 450000,
      // Line 1, column (g) — Total Amount of PTEP in the PTEP Group (in functional currency)
      "form-5471-schedule-e.0.part1_section2.1_col_g": 1200000,
      // Line 1, column (h) — Total Amount of the PTEP Group Taxes With Respect to PTEP Group (USD)
      "form-5471-schedule-e.0.part1_section2.1_col_h": 36000,
      // Line 1, column (i) — Foreign Income Taxes Properly Attributable to PTEP and not Previously
      "form-5471-schedule-e.0.part1_section2.1_col_i": 13500,
      // Line 2, column (f) — PTEP Distributed (enter amount in functional currency)
      "form-5471-schedule-e.0.part1_section2.2_col_f": 150000,
      // Line 2, column (g) — Total Amount of PTEP in the PTEP Group (in functional currency)
      "form-5471-schedule-e.0.part1_section2.2_col_g": 600000,
      // Line 2, column (h) — Total Amount of the PTEP Group Taxes With Respect to PTEP Group (USD)
      "form-5471-schedule-e.0.part1_section2.2_col_h": 22000,
      // Line 2, column (i) — Foreign Income Taxes Properly Attributable to PTEP and not Previously
      "form-5471-schedule-e.0.part1_section2.2_col_i": 5500,
      // Line 5 — Total (combine lines 1 through 4 of column (i)). Also report amount on Schedule E
      "form-5471-schedule-e.0.part1_section2.5_col_i": 19000,
      // Line 1, column (d) — Section 901(k) and (l)
      "form-5471-schedule-e.1.part3.1_col_d": 1200,
      // Line 1, column (f) — U.S. Taxes
      "form-5471-schedule-e.1.part3.1_col_f": 3400,
      // Line 1, column (g) — Suspended Taxes
      "form-5471-schedule-e.1.part3.1_col_g": 2600,
      // Line 1, column (h) — Other
      "form-5471-schedule-e.1.part3.1_col_h": 900,
      // Line 1, column (i) — Total
      "form-5471-schedule-e.1.part3.1_col_i": 8100,
      // Line 2, column (e) — Section 901(m)
      "form-5471-schedule-e.1.part3.2_col_e": 1500,
      // Line 2, column (i) — Total
      "form-5471-schedule-e.1.part3.2_col_i": 1500,
      // Line 3 — In functional currency (combine lines 1 and 2), column (i) Total
      "form-5471-schedule-e.1.part3.3_col_i": 9600,
      // Line 4 — In U.S. dollars (translated at the average exchange rate, as defined in section 9
      "form-5471-schedule-e.1.part3.4_col_i": 10835,
      // Schedule E-1, line 1a, column (d) — Balance at beginning of year (as reported in prior yea
      "form-5471-schedule-e.1.sched_e1.1a_col_d": 7500,
      // Schedule E-1, line 1c, column (d) — Adjusted beginning balance (combine lines 1a and 1b) (
      "form-5471-schedule-e.1.sched_e1.1c_col_d": 7500,
      // Schedule E-1, line 3a, column (a) — Taxes unsuspended under anti-splitter rules (Subpart F
      "form-5471-schedule-e.1.sched_e1.3a_col_a": 7500,
      // Schedule E-1, line 3a, column (d) — Taxes unsuspended under anti-splitter rules (Suspended
      "form-5471-schedule-e.1.sched_e1.3a_col_d": -7500,
      // Schedule E-1, line 3b, column (d) — Taxes suspended under anti-splitter rules (Suspended T
      "form-5471-schedule-e.1.sched_e1.3b_col_d": 2935,
      // Schedule E-1, line 4, column (b) — Taxes reported on Schedule E, Part I, Section 1, line 5
      "form-5471-schedule-e.1.sched_e1.4_col_b": 431603,
      // Schedule E-1, line 5, column (c) — Taxes carried over in nonrecognition transactions (Resi
      "form-5471-schedule-e.1.sched_e1.5_col_c": 750,
      // Schedule E-1, line 8, column (a) — Taxes paid or accrued on current income/E&P or accumula
      "form-5471-schedule-e.1.sched_e1.8_col_a": 7500,
      // Schedule E-1, line 8, column (b) — Taxes paid or accrued on current income/E&P or accumula
      "form-5471-schedule-e.1.sched_e1.8_col_b": 431603,
      // Schedule E-1, line 8, column (c) — Taxes paid or accrued on current income/E&P or accumula
      "form-5471-schedule-e.1.sched_e1.8_col_c": 750,
      // Schedule E-1, line 8, column (d) — Taxes paid or accrued on current income/E&P or accumula
      "form-5471-schedule-e.1.sched_e1.8_col_d": 2935,
      // Schedule E-1, line 13, column (a) — Balance of taxes paid or accrued (combine lines 8 thro
      "form-5471-schedule-e.1.sched_e1.13_col_a": 7500,
      // Schedule E-1, line 13, column (b) — Balance of taxes paid or accrued (combine lines 8 thro
      "form-5471-schedule-e.1.sched_e1.13_col_b": 431603,
      // Schedule E-1, line 13, column (c) — Balance of taxes paid or accrued (combine lines 8 thro
      "form-5471-schedule-e.1.sched_e1.13_col_c": 750,
      // Schedule E-1, line 15, column (a) — Reduction for other taxes not deemed paid (Subpart F I
      "form-5471-schedule-e.1.sched_e1.15_col_a": -7500,
      // Schedule E-1, line 15, column (b) — Reduction for other taxes not deemed paid (Tested Inco
      "form-5471-schedule-e.1.sched_e1.15_col_b": -431603,
      // Schedule E-1, line 15, column (c) — Reduction for other taxes not deemed paid (Residual In
      "form-5471-schedule-e.1.sched_e1.15_col_c": -750,
      // Schedule E-1, line 16, column (d) — Balance of taxes paid or accrued at the beginning of t
      "form-5471-schedule-e.1.sched_e1.16_col_d": 2935,
      // Schedule E-1, line 1a, column (e)(viii) — Balance at beginning of year (as reported in pri
      "form-5471-schedule-e.2.sched_e1.1a_col_e_viii": 2100,
      // Schedule E-1, line 1a, column (e)(x) — Balance at beginning of year (as reported in prior
      "form-5471-schedule-e.2.sched_e1.1a_col_e_x": 4200,
      // Schedule E-1, line 1b, column (e)(x) — Beginning balance adjustments (attach statement) (S
      "form-5471-schedule-e.2.sched_e1.1b_col_e_x": 300,
      // Schedule E-1, line 1c, column (e)(viii) — Adjusted beginning balance (combine lines 1a and
      "form-5471-schedule-e.2.sched_e1.1c_col_e_viii": 2100,
      // Schedule E-1, line 1c, column (e)(x) — Adjusted beginning balance (combine lines 1a and 1b
      "form-5471-schedule-e.2.sched_e1.1c_col_e_x": 4500,
      // Schedule E-1, line 2, column (e)(viii) — Adjustment for foreign tax redetermination (Secti
      "form-5471-schedule-e.2.sched_e1.2_col_e_viii": -150,
      // Schedule E-1, line 4, column (e)(x) — Taxes reported on Schedule E, Part I, Section 1, lin
      "form-5471-schedule-e.2.sched_e1.4_col_e_x": 25271,
      // Schedule E-1, line 6, column (e)(viii) — Taxes reported on Schedule E, Part I, Section 2,
      "form-5471-schedule-e.2.sched_e1.6_col_e_viii": 5500,
      // Schedule E-1, line 6, column (e)(x) — Taxes reported on Schedule E, Part I, Section 2, lin
      "form-5471-schedule-e.2.sched_e1.6_col_e_x": 13500,
      // Schedule E-1, line 7, column (e)(x) — Other adjustments (attach statement) (Section 951(a)
      "form-5471-schedule-e.2.sched_e1.7_col_e_x": 200,
      // Schedule E-1, line 8, column (e)(viii) — Taxes paid or accrued on current income/E&P or ac
      "form-5471-schedule-e.2.sched_e1.8_col_e_viii": 7450,
      // Schedule E-1, line 8, column (e)(x) — Taxes paid or accrued on current income/E&P or accum
      "form-5471-schedule-e.2.sched_e1.8_col_e_x": 43471,
      // Schedule E-1, line 11, column (e)(iii) — Taxes on amounts reclassified to section 959(c)(1
      "form-5471-schedule-e.2.sched_e1.11_col_e_iii": 1000,
      // Schedule E-1, line 11, column (e)(x) — Taxes on amounts reclassified to section 959(c)(1)
      "form-5471-schedule-e.2.sched_e1.11_col_e_x": -1000,
      // Schedule E-1, line 12, column (e)(x) — Other (attach statement) (Section 951(a)(1)(A) PTEP
      "form-5471-schedule-e.2.sched_e1.12_col_e_x": -3100,
      // Schedule E-1, line 16, column (e)(iii) — Balance of taxes paid or accrued at the beginning
      "form-5471-schedule-e.2.sched_e1.16_col_e_iii": 1000,
      // Schedule E-1, line 16, column (e)(viii) — Balance of taxes paid or accrued at the beginnin
      "form-5471-schedule-e.2.sched_e1.16_col_e_viii": 7450,
      // Schedule E-1, line 16, column (e)(x) — Balance of taxes paid or accrued at the beginning o
      "form-5471-schedule-e.2.sched_e1.16_col_e_x": 39371,
    },
  },
  "form-5471": {
    engineFields: {
      // Schedule A, row 1 — (b)(i) Number of shares issued and outstanding: Beginning of annual ac
      "form-5471.0.schedule_a.row1_shares_beginning_col_b_i": 200000,
      // Schedule A, row 1 — (b)(ii) Number of shares issued and outstanding: End of annual account
      "form-5471.0.schedule_a.row1_shares_end_col_b_ii": 200000,
      // Schedule B, Part I, shareholder 1, stock class 1 — (c) Number of shares held at beginning
      "form-5471.1.sch_b_part1.row1_shareholder_class1_col_c": 200000,
      // Schedule B, Part I, shareholder 1, stock class 1 — (d) Number of shares held at end of ann
      "form-5471.1.sch_b_part1.row1_shareholder_class1_col_d": 200000,
      // Schedule B, Part II, shareholder 1, stock class 1 — (c) Number of shares held at beginning
      "form-5471.1.sch_b_part2.row1_shareholder_class1_col_c": 200000,
      // Schedule B, Part II, shareholder 1, stock class 1 — (d) Number of shares held at end of an
      "form-5471.1.sch_b_part2.row1_shareholder_class1_col_d": 200000,
      // Schedule C, line 1a — Gross receipts or sales (Functional Currency)
      "form-5471.2.schedule_c.1a_gross_receipts_sales_functional_currency": 3924000,
      // Schedule C, line 1a — Gross receipts or sales (U.S. Dollars)
      "form-5471.2.schedule_c.1a_gross_receipts_sales_us_dollars": 4428890,
      // Schedule C, line 1c — Subtract line 1b from line 1a (Functional Currency)
      "form-5471.2.schedule_c.1c_net_receipts_functional_currency": 3924000,
      // Schedule C, line 1c — Subtract line 1b from line 1a (U.S. Dollars)
      "form-5471.2.schedule_c.1c_net_receipts_us_dollars": 4428890,
      // Schedule C, line 2 — Cost of goods sold (Functional Currency)
      "form-5471.2.schedule_c.2_cost_of_goods_sold_functional_currency": 1500000,
      // Schedule C, line 2 — Cost of goods sold (U.S. Dollars)
      "form-5471.2.schedule_c.2_cost_of_goods_sold_us_dollars": 1693000,
      // Schedule C, line 3 — Gross profit (subtract line 2 from line 1c) (Functional Currency)
      "form-5471.2.schedule_c.3_gross_profit_functional_currency": 2424000,
      // Schedule C, line 3 — Gross profit (subtract line 2 from line 1c) (U.S. Dollars)
      "form-5471.2.schedule_c.3_gross_profit_us_dollars": 2735890,
      // Schedule C, line 5 — Interest (Functional Currency)
      "form-5471.2.schedule_c.5_interest_income_functional_currency": 96000,
      // Schedule C, line 5 — Interest (U.S. Dollars)
      "form-5471.2.schedule_c.5_interest_income_us_dollars": 108350,
      // Schedule C, line 10 — Total income (add lines 3 through 9) (Functional Currency)
      "form-5471.2.schedule_c.10_total_income_functional_currency": 2520000,
      // Schedule C, line 10 — Total income (add lines 3 through 9) (U.S. Dollars)
      "form-5471.2.schedule_c.10_total_income_us_dollars": 2844240,
      // Schedule C, line 11 — Compensation not deducted elsewhere (Functional Currency)
      "form-5471.2.schedule_c.11_compensation_not_deducted_elsewhere_functional_currency": 410000,
      // Schedule C, line 11 — Compensation not deducted elsewhere (U.S. Dollars)
      "form-5471.2.schedule_c.11_compensation_not_deducted_elsewhere_us_dollars": 462750,
      // Schedule C, line 12a — Rents (Functional Currency)
      "form-5471.2.schedule_c.12a_rents_expense_functional_currency": 84000,
      // Schedule C, line 12a — Rents (U.S. Dollars)
      "form-5471.2.schedule_c.12a_rents_expense_us_dollars": 94810,
      // Schedule C, line 14 — Depreciation not deducted elsewhere (Functional Currency)
      "form-5471.2.schedule_c.14_depreciation_not_deducted_elsewhere_functional_currency": 52000,
      // Schedule C, line 14 — Depreciation not deducted elsewhere (U.S. Dollars)
      "form-5471.2.schedule_c.14_depreciation_not_deducted_elsewhere_us_dollars": 58690,
      // Schedule C, line 17 — Other deductions (attach statement—exclude income tax expense (benef
      "form-5471.2.schedule_c.17_other_deductions_functional_currency": 38000,
      // Schedule C, line 17 — Other deductions (attach statement—exclude income tax expense (benef
      "form-5471.2.schedule_c.17_other_deductions_us_dollars": 42890,
      // Schedule C, line 18 — Total deductions (add lines 11 through 17) (Functional Currency)
      "form-5471.2.schedule_c.18_total_deductions_functional_currency": 584000,
      // Schedule C, line 18 — Total deductions (add lines 11 through 17) (U.S. Dollars)
      "form-5471.2.schedule_c.18_total_deductions_us_dollars": 659140,
      // Schedule C, line 19 — Net income or (loss) before unusual or infrequently occurring items,
      "form-5471.2.schedule_c.19_net_income_before_unusual_items_functional_currency": 1936000,
      // Schedule C, line 19 — Net income or (loss) before unusual or infrequently occurring items,
      "form-5471.2.schedule_c.19_net_income_before_unusual_items_us_dollars": 2185100,
      // Schedule C, line 21a — Income tax expense (benefit)—current (Functional Currency)
      "form-5471.2.schedule_c.21a_income_tax_expense_current_functional_currency": 452000,
      // Schedule C, line 21a — Income tax expense (benefit)—current (U.S. Dollars)
      "form-5471.2.schedule_c.21a_income_tax_expense_current_us_dollars": 510160,
      // Schedule C, line 22 — Current year net income or (loss) per books (combine lines 19 throug
      "form-5471.2.schedule_c.22_net_income_per_books_functional_currency": 1484000,
      // Schedule C, line 22 — Current year net income or (loss) per books (combine lines 19 throug
      "form-5471.2.schedule_c.22_net_income_per_books_us_dollars": 1674940,
      // Schedule F, Line 1 — Cash — (a) Beginning of annual accounting period
      "form-5471.3.schedule_f.1_cash_col_a": 640000,
      // Schedule F, Line 1 — Cash — (b) End of annual accounting period
      "form-5471.3.schedule_f.1_cash_col_b": 1962430,
      // Schedule F, Line 2a — Trade notes and accounts receivable — (a) Beginning of annual accoun
      "form-5471.3.schedule_f.2a_trade_notes_accounts_receivable_col_a": 410000,
      // Schedule F, Line 2a — Trade notes and accounts receivable — (b) End of annual accounting p
      "form-5471.3.schedule_f.2a_trade_notes_accounts_receivable_col_b": 436800,
      // Schedule F, Line 4 — Inventories — (a) Beginning of annual accounting period
      "form-5471.3.schedule_f.4_inventories_col_a": 520000,
      // Schedule F, Line 4 — Inventories — (b) End of annual accounting period
      "form-5471.3.schedule_f.4_inventories_col_b": 548900,
      // Schedule F, Line 7 — Investment in subsidiaries (attach statement) — (a) Beginning of annu
      "form-5471.3.schedule_f.7_investment_in_subsidiaries_col_a": 380000,
      // Schedule F, Line 7 — Investment in subsidiaries (attach statement) — (b) End of annual acc
      "form-5471.3.schedule_f.7_investment_in_subsidiaries_col_b": 380000,
      // Schedule F, Line 9a — Buildings and other depreciable assets — (a) Beginning of annual acc
      "form-5471.3.schedule_f.9a_buildings_depreciable_assets_col_a": 610000,
      // Schedule F, Line 9a — Buildings and other depreciable assets — (b) End of annual accountin
      "form-5471.3.schedule_f.9a_buildings_depreciable_assets_col_b": 655000,
      // Schedule F, Line 9b — Less accumulated depreciation — (a) Beginning of annual accounting p
      "form-5471.3.schedule_f.9b_accumulated_depreciation_col_a": 190000,
      // Schedule F, Line 9b — Less accumulated depreciation — (b) End of annual accounting period
      "form-5471.3.schedule_f.9b_accumulated_depreciation_col_b": 248690,
      // Schedule F, Line 14 — Total assets — (a) Beginning of annual accounting period
      "form-5471.3.schedule_f.14_total_assets_col_a": 2370000,
      // Schedule F, Line 14 — Total assets — (b) End of annual accounting period
      "form-5471.3.schedule_f.14_total_assets_col_b": 3734440,
      // Schedule F, Line 15 — Accounts payable — (a) Beginning of annual accounting period
      "form-5471.3.schedule_f.15_accounts_payable_col_a": 330000,
      // Schedule F, Line 15 — Accounts payable — (b) End of annual accounting period
      "form-5471.3.schedule_f.15_accounts_payable_col_b": 351200,
      // Schedule F, Line 16 — Other current liabilities (attach statement) — (a) Beginning of annu
      "form-5471.3.schedule_f.16_other_current_liabilities_col_a": 96000,
      // Schedule F, Line 16 — Other current liabilities (attach statement) — (b) End of annual acc
      "form-5471.3.schedule_f.16_other_current_liabilities_col_b": 104300,
      // Schedule F, Line 20b — Capital stock: Common stock — (a) Beginning of annual accounting pe
      "form-5471.3.schedule_f.20b_common_stock_col_a": 200000,
      // Schedule F, Line 20b — Capital stock: Common stock — (b) End of annual accounting period
      "form-5471.3.schedule_f.20b_common_stock_col_b": 200000,
      // Schedule F, Line 22 — Retained earnings — (a) Beginning of annual accounting period
      "form-5471.3.schedule_f.22_retained_earnings_col_a": 1744000,
      // Schedule F, Line 22 — Retained earnings — (b) End of annual accounting period
      "form-5471.3.schedule_f.22_retained_earnings_col_b": 3078940,
      // Schedule F, Line 24 — Total liabilities and shareholders' equity — (a) Beginning of annual
      "form-5471.3.schedule_f.24_total_liabilities_shareholders_equity_col_a": 2370000,
      // Schedule F, Line 24 — Total liabilities and shareholders' equity — (b) End of annual accou
      "form-5471.3.schedule_f.24_total_liabilities_shareholders_equity_col_b": 3734440,
      // Line 1e — Section 954(c) Subpart F Foreign Personal Holding Company Income (enter result f
      "form-5471.5.schedule_i.1e_foreign_personal_holding_income": 68500,
      // Line 1f — Section 954(d) Subpart F Foreign Base Company Sales Income (enter result from Wo
      "form-5471.5.schedule_i.1f_foreign_base_sales_income": 112400,
    },
  },
  "schedule-1": {
    engineFields: {
      // Line 8n — Section 951(a) inclusion (see instructions)
      "schedule-1.0.line.8n": 180900,
      // Line 8o — Section 951A(a) inclusion (see instructions)
      "schedule-1.0.line.8o": 1455893,
      // Line 9 — Total other income. Add lines 8a through 8z
      "schedule-1.0.line.9": 1636793,
      // Line 10 — Combine lines 1 through 7 and 9. This is your additional income
      "schedule-1.0.line.10": 1636793,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 142000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 142000,
      // Line 8 — Additional income from Schedule 1, line 10
      "form-1040.line.8": 1636793,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 1778793,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 1778793,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 1778793,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 15750,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 1763043,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 609346,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 609346,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 609346,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 609346,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 24800,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 24800,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 24800,
      // Line 37 — Amount you owe
      "form-1040.line.37": 584546,
    },
  },
};

export function lanfearExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
