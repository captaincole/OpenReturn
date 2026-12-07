/*
 * breane — LOCKED expected values, drafted from the engine's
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
      "form-5471-schedule-i-1.0.line.1_gross_income_col_functional_currency": 276000,
      // Line 2b — Exclusions: Subpart F income
      "form-5471-schedule-i-1.0.line.2b_subpart_f_income": 170762,
      // Line 3, Functional currency column — Total exclusions (combine lines 2a through 2e)
      "form-5471-schedule-i-1.0.line.3_total_exclusions_col_functional_currency": 170762,
      // Line 4, Functional currency column — Gross income less total exclusions (line 1 minus line
      "form-5471-schedule-i-1.0.line.4_gross_income_less_exclusions_col_functional_currency": 105238,
      // Line 5, Functional currency column — Deductions properly allocable to amount on line 4
      "form-5471-schedule-i-1.0.line.5_allocable_deductions_col_functional_currency": 71238,
      // Line 6, Functional currency column — Tested income (loss) (line 4 minus line 5)
      "form-5471-schedule-i-1.0.line.6_tested_income_loss_col_functional_currency": 34000,
      // Line 6, U.S. dollars column — Tested income (loss) (line 4 minus line 5)
      "form-5471-schedule-i-1.0.line.6_tested_income_loss_col_us_dollars": 44814,
      // Line 7, Functional currency column — Tested foreign income taxes
      "form-5471-schedule-i-1.0.line.7_tested_foreign_income_taxes_col_functional_currency": 10119,
      // Line 7, U.S. dollars column — Tested foreign income taxes
      "form-5471-schedule-i-1.0.line.7_tested_foreign_income_taxes_col_us_dollars": 13337,
      // Line 8, Functional currency column — Qualified business asset investment (QBAI)
      "form-5471-schedule-i-1.0.line.8_qbai_col_functional_currency": 32680,
      // Line 8, U.S. dollars column — Qualified business asset investment (QBAI)
      "form-5471-schedule-i-1.0.line.8_qbai_col_us_dollars": 43074,
    },
  },
  "form-8992-schedule-a": {
    engineFields: {
      // Row 1, column (c) — Tested Income
      "form-8992-schedule-a.0.line.row_1_col_c": 44814,
      // Row 1, column (e) — Pro Rata Share of Tested Income
      "form-8992-schedule-a.0.line.row_1_col_e": 44796,
      // Row 1, column (g) — Pro Rata Share of Qualified Business Asset Investment (QBAI)
      "form-8992-schedule-a.0.line.row_1_col_g": 43057,
      // Row 1, column (l) — GILTI Allocated to Tested Income CFCs (Multiply Form 8992, Part II, Li
      "form-8992-schedule-a.0.line.row_1_col_l": 40490,
      // Line 1, column (c) — Totals: Tested Income
      "form-8992-schedule-a.0.line.total_col_c": 44814,
      // Line 1, column (e) — Totals: Pro Rata Share of Tested Income
      "form-8992-schedule-a.0.line.total_col_e": 44796,
      // Line 1, column (g) — Totals: Pro Rata Share of Qualified Business Asset Investment (QBAI)
      "form-8992-schedule-a.0.line.total_col_g": 43057,
      // Line 1, column (l) — Totals: GILTI Allocated to Tested Income CFCs (Multiply Form 8992, Pa
      "form-8992-schedule-a.0.line.total_col_l": 40490,
    },
  },
  "form-8992": {
    engineFields: {
      // Part I, Line 1 — Sum of Pro Rata Share of Net Tested Income
      "form-8992.0.part1.1_sum_net_tested_income": 44796,
      // Part I, Line 3 — Net CFC Tested Income. Combine lines 1 and 2. If zero or less, stop here
      "form-8992.0.part1.3_net_cfc_tested_income": 44796,
      // Part II, Line 1 — Net CFC Tested Income. Enter amount from Part I, line 3
      "form-8992.0.part2.1_net_cfc_tested_income": 44796,
      // Part II, Line 2 — Deemed Tangible Income Return (DTIR)
      "form-8992.0.part2.2_deemed_tangible_income_return": 4306,
      // Part II, Line 4 — Net DTIR. Subtract line 3c from line 2. If zero or less, enter -0-
      "form-8992.0.part2.4_net_dtir": 4306,
      // Part II, Line 5 — GILTI. Subtract line 4 from line 1. If zero or less, enter -0-
      "form-8992.0.part2.5_gilti": 40490,
    },
  },
  "form-5471-schedule-p": {
    engineFields: {
      // Line 1a, column (a) — Balance at beginning of year (Reclassified section 965(a) PTEP)
      "form-5471-schedule-p.0.part1.1a_col_a": 6000,
      // Line 1a, column (b) — Balance at beginning of year (Reclassified section 965(b) PTEP)
      "form-5471-schedule-p.0.part1.1a_col_b": 2000,
      // Line 1a, column (c) — Balance at beginning of year (General section 959(c)(1) PTEP)
      "form-5471-schedule-p.0.part1.1a_col_c": 9000,
      // Line 1c, column (a) — Adjusted beginning balance (combine lines 1a and 1b) (Reclassified s
      "form-5471-schedule-p.0.part1.1c_col_a": 6000,
      // Line 1c, column (b) — Adjusted beginning balance (combine lines 1a and 1b) (Reclassified s
      "form-5471-schedule-p.0.part1.1c_col_b": 2000,
      // Line 1c, column (c) — Adjusted beginning balance (combine lines 1a and 1b) (General sectio
      "form-5471-schedule-p.0.part1.1c_col_c": 9000,
      // Line 6, column (a) — Total previously taxed E&P (combine lines 1c through 5) (Reclassified
      "form-5471-schedule-p.0.part1.6_col_a": 6000,
      // Line 6, column (b) — Total previously taxed E&P (combine lines 1c through 5) (Reclassified
      "form-5471-schedule-p.0.part1.6_col_b": 2000,
      // Line 6, column (c) — Total previously taxed E&P (combine lines 1c through 5) (General sect
      "form-5471-schedule-p.0.part1.6_col_c": 9000,
      // Line 8, column (a) — Actual distributions of previously taxed E&P (Reclassified section 96
      "form-5471-schedule-p.0.part1.8_col_a": -6000,
      // Line 8, column (b) — Actual distributions of previously taxed E&P (Reclassified section 96
      "form-5471-schedule-p.0.part1.8_col_b": -2000,
      // Line 8, column (c) — Actual distributions of previously taxed E&P (General section 959(c)(
      "form-5471-schedule-p.0.part1.8_col_c": -9000,
      // Line 9, column (a) — Amounts reclassified to section 959(c)(1) E&P from section 959(c)(2)
      "form-5471-schedule-p.0.part1.9_col_a": 8000,
      // Line 12, column (a) — Balance at beginning of next year (combine lines 6 through 11) (Recl
      "form-5471-schedule-p.0.part1.12_col_a": 8000,
      // MANUAL EDIT: line 12, column (c): the distribution empties the group, and 0 prints.
      "form-5471-schedule-p.0.part1.12_col_c": 0,
      // Line 1a, column (d) — Balance at beginning of year (Reclassified section 951A PTEP)
      "form-5471-schedule-p.1.part1.1a_col_d": 3000,
      // Line 1a, column (f) — Balance at beginning of year (Section 965(a) PTEP)
      "form-5471-schedule-p.1.part1.1a_col_f": 30000,
      // Line 1a, column (g) — Balance at beginning of year (Section 965(b) PTEP)
      "form-5471-schedule-p.1.part1.1a_col_g": 12000,
      // Line 1a, column (h) — Balance at beginning of year (Section 951A PTEP)
      "form-5471-schedule-p.1.part1.1a_col_h": 25000,
      // Line 1a, column (j) — Balance at beginning of year (Section 951(a)(1)(A) PTEP)
      "form-5471-schedule-p.1.part1.1a_col_j": 70000,
      // Line 1a, column (k) — Balance at beginning of year (Total)
      "form-5471-schedule-p.1.part1.1a_col_k": 157000,
      // Line 1b, column (j) — Beginning balance adjustments (attach statement) (Section 951(a)(1)(
      "form-5471-schedule-p.1.part1.1b_col_j": -500,
      // Line 1b, column (k) — Beginning balance adjustments (attach statement) (Total)
      "form-5471-schedule-p.1.part1.1b_col_k": -500,
      // Line 1c, column (d) — Adjusted beginning balance (combine lines 1a and 1b) (Reclassified s
      "form-5471-schedule-p.1.part1.1c_col_d": 3000,
      // Line 1c, column (f) — Adjusted beginning balance (combine lines 1a and 1b) (Section 965(a)
      "form-5471-schedule-p.1.part1.1c_col_f": 30000,
      // Line 1c, column (g) — Adjusted beginning balance (combine lines 1a and 1b) (Section 965(b)
      "form-5471-schedule-p.1.part1.1c_col_g": 12000,
      // Line 1c, column (h) — Adjusted beginning balance (combine lines 1a and 1b) (Section 951A P
      "form-5471-schedule-p.1.part1.1c_col_h": 25000,
      // Line 1c, column (j) — Adjusted beginning balance (combine lines 1a and 1b) (Section 951(a)
      "form-5471-schedule-p.1.part1.1c_col_j": 69500,
      // Line 1c, column (k) — Adjusted beginning balance (combine lines 1a and 1b) (Total)
      "form-5471-schedule-p.1.part1.1c_col_k": 156500,
      // Line 6, column (d) — Total previously taxed E&P (combine lines 1c through 5) (Reclassified
      "form-5471-schedule-p.1.part1.6_col_d": 3000,
      // Line 6, column (f) — Total previously taxed E&P (combine lines 1c through 5) (Section 965(
      "form-5471-schedule-p.1.part1.6_col_f": 30000,
      // Line 6, column (g) — Total previously taxed E&P (combine lines 1c through 5) (Section 965(
      "form-5471-schedule-p.1.part1.6_col_g": 12000,
      // Line 6, column (h) — Total previously taxed E&P (combine lines 1c through 5) (Section 951A
      "form-5471-schedule-p.1.part1.6_col_h": 25000,
      // Line 6, column (j) — Total previously taxed E&P (combine lines 1c through 5) (Section 951(
      "form-5471-schedule-p.1.part1.6_col_j": 69500,
      // Line 6, column (k) — Total previously taxed E&P (combine lines 1c through 5) (Total)
      "form-5471-schedule-p.1.part1.6_col_k": 156500,
      // Line 7, column (j) — Amounts reclassified to section 959(c)(2) E&P from section 959(c)(3)
      "form-5471-schedule-p.1.part1.7_col_j": 50000,
      // Line 7, column (k) — Amounts reclassified to section 959(c)(2) E&P from section 959(c)(3)
      "form-5471-schedule-p.1.part1.7_col_k": 50000,
      // Line 8, column (d) — Actual distributions of previously taxed E&P (Reclassified section 95
      "form-5471-schedule-p.1.part1.8_col_d": -3000,
      // Line 8, column (f) — Actual distributions of previously taxed E&P (Section 965(a) PTEP)
      "form-5471-schedule-p.1.part1.8_col_f": -10000,
      // Line 8, column (k) — Actual distributions of previously taxed E&P (Total)
      "form-5471-schedule-p.1.part1.8_col_k": -30000,
      // Line 9, column (f) — Amounts reclassified to section 959(c)(1) E&P from section 959(c)(2)
      "form-5471-schedule-p.1.part1.9_col_f": -8000,
      // MANUAL EDIT: line 9, column (k): the reclassification out of (f) and into (a) nets to 0.
      "form-5471-schedule-p.1.part1.9_col_k": 0,
      // Line 11, column (h) — Other adjustments (attach statement) (Section 951A PTEP)
      "form-5471-schedule-p.1.part1.11_col_h": -300,
      // Line 11, column (k) — Other adjustments (attach statement) (Total)
      "form-5471-schedule-p.1.part1.11_col_k": -300,
      // Line 12, column (f) — Balance at beginning of next year (combine lines 6 through 11) (Sect
      "form-5471-schedule-p.1.part1.12_col_f": 12000,
      // Line 12, column (g) — Balance at beginning of next year (combine lines 6 through 11) (Sect
      "form-5471-schedule-p.1.part1.12_col_g": 12000,
      // Line 12, column (h) — Balance at beginning of next year (combine lines 6 through 11) (Sect
      "form-5471-schedule-p.1.part1.12_col_h": 24700,
      // Line 12, column (j) — Balance at beginning of next year (combine lines 6 through 11) (Sect
      "form-5471-schedule-p.1.part1.12_col_j": 119500,
      // Line 12, column (k) — Balance at beginning of next year (combine lines 6 through 11) (Tota
      "form-5471-schedule-p.1.part1.12_col_k": 176200,
      // Line 1a, column (a) — Balance at beginning of year (Reclassified section 965(a) PTEP)
      "form-5471-schedule-p.2.part2.1a_col_a": 8110,
      // Line 1a, column (b) — Balance at beginning of year (Reclassified section 965(b) PTEP)
      "form-5471-schedule-p.2.part2.1a_col_b": 2703,
      // Line 1a, column (c) — Balance at beginning of year (General section 959(c)(1) PTEP)
      "form-5471-schedule-p.2.part2.1a_col_c": 11700,
      // Line 1c, column (a) — Adjusted beginning balance (combine lines 1a and 1b) (Reclassified s
      "form-5471-schedule-p.2.part2.1c_col_a": 8110,
      // Line 1c, column (b) — Adjusted beginning balance (combine lines 1a and 1b) (Reclassified s
      "form-5471-schedule-p.2.part2.1c_col_b": 2703,
      // Line 1c, column (c) — Adjusted beginning balance (combine lines 1a and 1b) (General sectio
      "form-5471-schedule-p.2.part2.1c_col_c": 11700,
      // Line 6, column (a) — Total previously taxed E&P (combine lines 1c through 5) (Reclassified
      "form-5471-schedule-p.2.part2.6_col_a": 8110,
      // Line 6, column (b) — Total previously taxed E&P (combine lines 1c through 5) (Reclassified
      "form-5471-schedule-p.2.part2.6_col_b": 2703,
      // Line 6, column (c) — Total previously taxed E&P (combine lines 1c through 5) (General sect
      "form-5471-schedule-p.2.part2.6_col_c": 11700,
      // Line 8, column (a) — Actual distributions of previously taxed E&P (Reclassified section 96
      "form-5471-schedule-p.2.part2.8_col_a": -8110,
      // Line 8, column (b) — Actual distributions of previously taxed E&P (Reclassified section 96
      "form-5471-schedule-p.2.part2.8_col_b": -2703,
      // Line 8, column (c) — Actual distributions of previously taxed E&P (General section 959(c)(
      "form-5471-schedule-p.2.part2.8_col_c": -11700,
      // Line 9, column (a) — Amounts reclassified to section 959(c)(1) E&P from section 959(c)(2)
      "form-5471-schedule-p.2.part2.9_col_a": 10814,
      // Line 12, column (a) — Balance at beginning of next year (combine lines 6 through 11) (Recl
      "form-5471-schedule-p.2.part2.12_col_a": 10814,
      // Line 1a, column (d) — Balance at beginning of year (Reclassified section 951A PTEP)
      "form-5471-schedule-p.3.part2.1a_col_d": 3780,
      // Line 1a, column (f) — Balance at beginning of year (Section 965(a) PTEP)
      "form-5471-schedule-p.3.part2.1a_col_f": 40551,
      // Line 1a, column (g) — Balance at beginning of year (Section 965(b) PTEP)
      "form-5471-schedule-p.3.part2.1a_col_g": 16220,
      // Line 1a, column (h) — Balance at beginning of year (Section 951A PTEP)
      "form-5471-schedule-p.3.part2.1a_col_h": 31750,
      // Line 1a, column (j) — Balance at beginning of year (Section 951(a)(1)(A) PTEP)
      "form-5471-schedule-p.3.part2.1a_col_j": 89600,
      // Line 1a, column (k) — Balance at beginning of year (Total)
      "form-5471-schedule-p.3.part2.1a_col_k": 204414,
      // Line 1b, column (j) — Beginning balance adjustments (attach statement) (Section 951(a)(1)(
      "form-5471-schedule-p.3.part2.1b_col_j": -640,
      // Line 1b, column (k) — Beginning balance adjustments (attach statement) (Total)
      "form-5471-schedule-p.3.part2.1b_col_k": -640,
      // Line 1c, column (d) — Adjusted beginning balance (combine lines 1a and 1b) (Reclassified s
      "form-5471-schedule-p.3.part2.1c_col_d": 3780,
      // Line 1c, column (f) — Adjusted beginning balance (combine lines 1a and 1b) (Section 965(a)
      "form-5471-schedule-p.3.part2.1c_col_f": 40551,
      // Line 1c, column (g) — Adjusted beginning balance (combine lines 1a and 1b) (Section 965(b)
      "form-5471-schedule-p.3.part2.1c_col_g": 16220,
      // Line 1c, column (h) — Adjusted beginning balance (combine lines 1a and 1b) (Section 951A P
      "form-5471-schedule-p.3.part2.1c_col_h": 31750,
      // Line 1c, column (j) — Adjusted beginning balance (combine lines 1a and 1b) (Section 951(a)
      "form-5471-schedule-p.3.part2.1c_col_j": 88960,
      // Line 1c, column (k) — Adjusted beginning balance (combine lines 1a and 1b) (Total)
      "form-5471-schedule-p.3.part2.1c_col_k": 203774,
      // Line 6, column (d) — Total previously taxed E&P (combine lines 1c through 5) (Reclassified
      "form-5471-schedule-p.3.part2.6_col_d": 3780,
      // Line 6, column (f) — Total previously taxed E&P (combine lines 1c through 5) (Section 965(
      "form-5471-schedule-p.3.part2.6_col_f": 40551,
      // Line 6, column (g) — Total previously taxed E&P (combine lines 1c through 5) (Section 965(
      "form-5471-schedule-p.3.part2.6_col_g": 16220,
      // Line 6, column (h) — Total previously taxed E&P (combine lines 1c through 5) (Section 951A
      "form-5471-schedule-p.3.part2.6_col_h": 31750,
      // Line 6, column (j) — Total previously taxed E&P (combine lines 1c through 5) (Section 951(
      "form-5471-schedule-p.3.part2.6_col_j": 88960,
      // Line 6, column (k) — Total previously taxed E&P (combine lines 1c through 5) (Total)
      "form-5471-schedule-p.3.part2.6_col_k": 203774,
      // Line 7, column (j) — Amounts reclassified to section 959(c)(2) E&P from section 959(c)(3)
      "form-5471-schedule-p.3.part2.7_col_j": 65876,
      // Line 7, column (k) — Amounts reclassified to section 959(c)(2) E&P from section 959(c)(3)
      "form-5471-schedule-p.3.part2.7_col_k": 65876,
      // Line 8, column (d) — Actual distributions of previously taxed E&P (Reclassified section 95
      "form-5471-schedule-p.3.part2.8_col_d": -3780,
      // Line 8, column (f) — Actual distributions of previously taxed E&P (Section 965(a) PTEP)
      "form-5471-schedule-p.3.part2.8_col_f": -13517,
      // Line 8, column (k) — Actual distributions of previously taxed E&P (Total)
      "form-5471-schedule-p.3.part2.8_col_k": -39810,
      // Line 9, column (f) — Amounts reclassified to section 959(c)(1) E&P from section 959(c)(2)
      "form-5471-schedule-p.3.part2.9_col_f": -10814,
      // MANUAL EDIT: line 9, column (k): the reclassification out of (f) and into (a) nets to 0.
      "form-5471-schedule-p.3.part2.9_col_k": 0,
      // Line 11, column (h) — Other adjustments (attach statement) (Section 951A PTEP)
      "form-5471-schedule-p.3.part2.11_col_h": -381,
      // Line 11, column (k) — Other adjustments (attach statement) (Total)
      "form-5471-schedule-p.3.part2.11_col_k": -381,
      // Line 12, column (f) — Balance at beginning of next year (combine lines 6 through 11) (Sect
      "form-5471-schedule-p.3.part2.12_col_f": 16220,
      // Line 12, column (g) — Balance at beginning of next year (combine lines 6 through 11) (Sect
      "form-5471-schedule-p.3.part2.12_col_g": 16220,
      // Line 12, column (h) — Balance at beginning of next year (combine lines 6 through 11) (Sect
      "form-5471-schedule-p.3.part2.12_col_h": 31369,
      // Line 12, column (j) — Balance at beginning of next year (combine lines 6 through 11) (Sect
      "form-5471-schedule-p.3.part2.12_col_j": 154836,
      // Line 12, column (k) — Balance at beginning of next year (combine lines 6 through 11) (Tota
      "form-5471-schedule-p.3.part2.12_col_k": 229459,
    },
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
      "form-5471.2.schedule_c.1a_gross_receipts_sales_us_dollars": 1080000,
      // Schedule C, line 1c — Subtract line 1b from line 1a (Functional Currency)
      "form-5471.2.schedule_c.1c_net_receipts_functional_currency": 820000,
      // Schedule C, line 1c — Subtract line 1b from line 1a (U.S. Dollars)
      "form-5471.2.schedule_c.1c_net_receipts_us_dollars": 1080000,
      // Schedule C, line 2 — Cost of goods sold (Functional Currency)
      "form-5471.2.schedule_c.2_cost_of_goods_sold_functional_currency": 560000,
      // Schedule C, line 2 — Cost of goods sold (U.S. Dollars)
      "form-5471.2.schedule_c.2_cost_of_goods_sold_us_dollars": 737600,
      // Schedule C, line 3 — Gross profit (subtract line 2 from line 1c) (Functional Currency)
      "form-5471.2.schedule_c.3_gross_profit_functional_currency": 260000,
      // Schedule C, line 3 — Gross profit (subtract line 2 from line 1c) (U.S. Dollars)
      "form-5471.2.schedule_c.3_gross_profit_us_dollars": 342400,
      // Schedule C, line 5 — Interest (Functional Currency)
      "form-5471.2.schedule_c.5_interest_income_functional_currency": 16000,
      // Schedule C, line 5 — Interest (U.S. Dollars)
      "form-5471.2.schedule_c.5_interest_income_us_dollars": 21080,
      // Schedule C, line 10 — Total income (add lines 3 through 9) (Functional Currency)
      "form-5471.2.schedule_c.10_total_income_functional_currency": 276000,
      // Schedule C, line 10 — Total income (add lines 3 through 9) (U.S. Dollars)
      "form-5471.2.schedule_c.10_total_income_us_dollars": 363480,
      // Schedule C, line 11 — Compensation not deducted elsewhere (Functional Currency)
      "form-5471.2.schedule_c.11_compensation_not_deducted_elsewhere_functional_currency": 98000,
      // Schedule C, line 11 — Compensation not deducted elsewhere (U.S. Dollars)
      "form-5471.2.schedule_c.11_compensation_not_deducted_elsewhere_us_dollars": 129100,
      // Schedule C, line 14 — Depreciation not deducted elsewhere (Functional Currency)
      "form-5471.2.schedule_c.14_depreciation_not_deducted_elsewhere_functional_currency": 12000,
      // Schedule C, line 14 — Depreciation not deducted elsewhere (U.S. Dollars)
      "form-5471.2.schedule_c.14_depreciation_not_deducted_elsewhere_us_dollars": 15800,
      // Schedule C, line 17 — Other deductions (attach statement—exclude income tax expense (benef
      "form-5471.2.schedule_c.17_other_deductions_functional_currency": 41000,
      // Schedule C, line 17 — Other deductions (attach statement—exclude income tax expense (benef
      "form-5471.2.schedule_c.17_other_deductions_us_dollars": 54000,
      // Schedule C, line 18 — Total deductions (add lines 11 through 17) (Functional Currency)
      "form-5471.2.schedule_c.18_total_deductions_functional_currency": 151000,
      // Schedule C, line 18 — Total deductions (add lines 11 through 17) (U.S. Dollars)
      "form-5471.2.schedule_c.18_total_deductions_us_dollars": 198900,
      // Schedule C, line 19 — Net income or (loss) before unusual or infrequently occurring items,
      "form-5471.2.schedule_c.19_net_income_before_unusual_items_functional_currency": 125000,
      // Schedule C, line 19 — Net income or (loss) before unusual or infrequently occurring items,
      "form-5471.2.schedule_c.19_net_income_before_unusual_items_us_dollars": 164580,
      // Schedule C, line 21a — Income tax expense (benefit)—current (Functional Currency)
      "form-5471.2.schedule_c.21a_income_tax_expense_current_functional_currency": 25000,
      // Schedule C, line 21a — Income tax expense (benefit)—current (U.S. Dollars)
      "form-5471.2.schedule_c.21a_income_tax_expense_current_us_dollars": 32930,
      // Schedule C, line 22 — Current year net income or (loss) per books (combine lines 19 throug
      "form-5471.2.schedule_c.22_net_income_per_books_functional_currency": 100000,
      // Schedule C, line 22 — Current year net income or (loss) per books (combine lines 19 throug
      "form-5471.2.schedule_c.22_net_income_per_books_us_dollars": 131650,
      // Schedule F, Line 1 — Cash — (a) Beginning of annual accounting period
      "form-5471.3.schedule_f.1_cash_col_a": 260000,
      // Schedule F, Line 1 — Cash — (b) End of annual accounting period
      "form-5471.3.schedule_f.1_cash_col_b": 240300,
      // Schedule F, Line 2a — Trade notes and accounts receivable — (a) Beginning of annual accoun
      "form-5471.3.schedule_f.2a_trade_notes_accounts_receivable_col_a": 150000,
      // Schedule F, Line 2a — Trade notes and accounts receivable — (b) End of annual accounting p
      "form-5471.3.schedule_f.2a_trade_notes_accounts_receivable_col_b": 171000,
      // Schedule F, Line 4 — Inventories — (a) Beginning of annual accounting period
      "form-5471.3.schedule_f.4_inventories_col_a": 205000,
      // Schedule F, Line 4 — Inventories — (b) End of annual accounting period
      "form-5471.3.schedule_f.4_inventories_col_b": 223400,
      // Schedule F, Line 6 — Loans to shareholders and other related persons — (b) End of annual a
      "form-5471.3.schedule_f.6_loans_to_shareholders_col_b": 10978,
      // Schedule F, Line 8 — Other investments (attach statement) — (a) Beginning of annual accoun
      "form-5471.3.schedule_f.8_other_investments_col_a": 120000,
      // Schedule F, Line 8 — Other investments (attach statement) — (b) End of annual accounting p
      "form-5471.3.schedule_f.8_other_investments_col_b": 141000,
      // Schedule F, Line 9a — Buildings and other depreciable assets — (a) Beginning of annual acc
      "form-5471.3.schedule_f.9a_buildings_depreciable_assets_col_a": 180000,
      // Schedule F, Line 9a — Buildings and other depreciable assets — (b) End of annual accountin
      "form-5471.3.schedule_f.9a_buildings_depreciable_assets_col_b": 190000,
      // Schedule F, Line 9b — Less accumulated depreciation — (a) Beginning of annual accounting p
      "form-5471.3.schedule_f.9b_accumulated_depreciation_col_a": 70000,
      // Schedule F, Line 9b — Less accumulated depreciation — (b) End of annual accounting period
      "form-5471.3.schedule_f.9b_accumulated_depreciation_col_b": 85800,
      // Schedule F, Line 14 — Total assets — (a) Beginning of annual accounting period
      "form-5471.3.schedule_f.14_total_assets_col_a": 845000,
      // Schedule F, Line 14 — Total assets — (b) End of annual accounting period
      "form-5471.3.schedule_f.14_total_assets_col_b": 890878,
      // Schedule F, Line 15 — Accounts payable — (a) Beginning of annual accounting period
      "form-5471.3.schedule_f.15_accounts_payable_col_a": 95000,
      // Schedule F, Line 15 — Accounts payable — (b) End of annual accounting period
      "form-5471.3.schedule_f.15_accounts_payable_col_b": 102600,
      // Schedule F, Line 16 — Other current liabilities (attach statement) — (a) Beginning of annu
      "form-5471.3.schedule_f.16_other_current_liabilities_col_a": 30000,
      // Schedule F, Line 16 — Other current liabilities (attach statement) — (b) End of annual acc
      "form-5471.3.schedule_f.16_other_current_liabilities_col_b": 34500,
      // Schedule F, Line 20b — Capital stock: Common stock — (a) Beginning of annual accounting pe
      "form-5471.3.schedule_f.20b_common_stock_col_a": 50000,
      // Schedule F, Line 20b — Capital stock: Common stock — (b) End of annual accounting period
      "form-5471.3.schedule_f.20b_common_stock_col_b": 50000,
      // Schedule F, Line 22 — Retained earnings — (a) Beginning of annual accounting period
      "form-5471.3.schedule_f.22_retained_earnings_col_a": 670000,
      // Schedule F, Line 22 — Retained earnings — (b) End of annual accounting period
      "form-5471.3.schedule_f.22_retained_earnings_col_b": 703778,
      // Schedule F, Line 24 — Total liabilities and shareholders' equity — (a) Beginning of annual
      "form-5471.3.schedule_f.24_total_liabilities_shareholders_equity_col_a": 845000,
      // Schedule F, Line 24 — Total liabilities and shareholders' equity — (b) End of annual accou
      "form-5471.3.schedule_f.24_total_liabilities_shareholders_equity_col_b": 890878,
      // Line 1e — Section 954(c) Subpart F Foreign Personal Holding Company Income (enter result f
      "form-5471.5.schedule_i.1e_foreign_personal_holding_income": 21080,
      // Line 1f — Section 954(d) Subpart F Foreign Base Company Sales Income (enter result from Wo
      "form-5471.5.schedule_i.1f_foreign_base_sales_income": 65876,
      // Line 6 — Exchange gain or (loss) on a distribution of previously taxed earnings and profit
      "form-5471.5.schedule_i.6_exchange_gain_loss_ptep": 1260,
    },
  },
  "schedule-1": {
    engineFields: {
      // Line 8n — Section 951(a) inclusion (see instructions)
      "schedule-1.0.line.8n": 86956,
      // Line 8o — Section 951A(a) inclusion (see instructions)
      "schedule-1.0.line.8o": 40490,
      // Line 8z — Other income amount
      "schedule-1.0.line.8z": 1260,
      // Line 9 — Total other income. Add lines 8a through 8z
      "schedule-1.0.line.9": 128706,
      // Line 10 — Combine lines 1 through 7 and 9. This is your additional income
      "schedule-1.0.line.10": 128706,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 88000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 88000,
      // Line 8 — Additional income from Schedule 1, line 10
      "form-1040.line.8": 128706,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 216706,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 216706,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 216706,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 15750,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 200956,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 41369,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 41369,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 41369,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 41369,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 11200,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 11200,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 11200,
      // Line 37 — Amount you owe
      "form-1040.line.37": 30169,
    },
  },
};

export function breaneExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
