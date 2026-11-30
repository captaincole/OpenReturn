/*
 * conail — LOCKED expected values, drafted from the engine's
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
  "form-8992-schedule-a": {
    engineFields: {
      // Row 1, column (c) — Tested Income
      "form-8992-schedule-a.0.line.row_1_col_c": 900000,
      // Row 1, column (e) — Pro Rata Share of Tested Income
      "form-8992-schedule-a.0.line.row_1_col_e": 540000,
      // Row 1, column (g) — Pro Rata Share of Qualified Business Asset Investment (QBAI)
      "form-8992-schedule-a.0.line.row_1_col_g": 1200000,
      // Row 1, column (i) — Pro Rata Share of Tested Interest Income
      "form-8992-schedule-a.0.line.row_1_col_i": 5000,
      // Row 1, column (j) — Pro Rata Share of Tested Interest Expense
      "form-8992-schedule-a.0.line.row_1_col_j": 30000,
      // Row 1, column (l) — GILTI Allocated to Tested Income CFCs (Multiply Form 8992, Part II, Li
      "form-8992-schedule-a.0.line.row_1_col_l": 414543,
      // Row 2, column (c) — Tested Income
      "form-8992-schedule-a.0.line.row_2_col_c": 250000,
      // Row 2, column (e) — Pro Rata Share of Tested Income
      "form-8992-schedule-a.0.line.row_2_col_e": 250000,
      // Row 2, column (g) — Pro Rata Share of Qualified Business Asset Investment (QBAI)
      "form-8992-schedule-a.0.line.row_2_col_g": 300000,
      // Row 2, column (i) — Pro Rata Share of Tested Interest Income
      "form-8992-schedule-a.0.line.row_2_col_i": 2500,
      // Row 2, column (l) — GILTI Allocated to Tested Income CFCs (Multiply Form 8992, Part II, Li
      "form-8992-schedule-a.0.line.row_2_col_l": 191957,
      // Row 3, column (d) — Tested Loss
      "form-8992-schedule-a.0.line.row_3_col_d": 120000,
      // Row 3, column (f) — Pro Rata Share of Tested Loss
      "form-8992-schedule-a.0.line.row_3_col_f": 60000,
      // Row 3, column (h) — Pro Rata Share of Tested Loss QBAI Amount
      "form-8992-schedule-a.0.line.row_3_col_h": 8000,
      // Row 3, column (j) — Pro Rata Share of Tested Interest Expense
      "form-8992-schedule-a.0.line.row_3_col_j": 4000,
      // Line 1, column (c) — Totals: Tested Income
      "form-8992-schedule-a.0.line.total_col_c": 1150000,
      // Line 1, column (d) — Totals: Tested Loss
      "form-8992-schedule-a.0.line.total_col_d": 120000,
      // Line 1, column (e) — Totals: Pro Rata Share of Tested Income
      "form-8992-schedule-a.0.line.total_col_e": 790000,
      // Line 1, column (f) — Totals: Pro Rata Share of Tested Loss
      "form-8992-schedule-a.0.line.total_col_f": 60000,
      // Line 1, column (g) — Totals: Pro Rata Share of Qualified Business Asset Investment (QBAI)
      "form-8992-schedule-a.0.line.total_col_g": 1500000,
      // Line 1, column (h) — Totals: Pro Rata Share of Tested Loss QBAI Amount
      "form-8992-schedule-a.0.line.total_col_h": 8000,
      // Line 1, column (i) — Totals: Pro Rata Share of Tested Interest Income
      "form-8992-schedule-a.0.line.total_col_i": 7500,
      // Line 1, column (j) — Totals: Pro Rata Share of Tested Interest Expense
      "form-8992-schedule-a.0.line.total_col_j": 34000,
      // Line 1, column (l) — Totals: GILTI Allocated to Tested Income CFCs (Multiply Form 8992, Pa
      "form-8992-schedule-a.0.line.total_col_l": 606500,
    },
  },
  "form-8992": {
    engineFields: {
      // Part I, Line 1 — Sum of Pro Rata Share of Net Tested Income
      "form-8992.0.part1.1_sum_net_tested_income": 790000,
      // Part I, Line 2 — Sum of Pro Rata Share of Net Tested Loss
      "form-8992.0.part1.2_sum_net_tested_loss": 60000,
      // Part I, Line 3 — Net CFC Tested Income. Combine lines 1 and 2. If zero or less, stop here
      "form-8992.0.part1.3_net_cfc_tested_income": 730000,
      // Part II, Line 1 — Net CFC Tested Income. Enter amount from Part I, line 3
      "form-8992.0.part2.1_net_cfc_tested_income": 730000,
      // Part II, Line 2 — Deemed Tangible Income Return (DTIR)
      "form-8992.0.part2.2_deemed_tangible_income_return": 150000,
      // Part II, Line 3a — Sum of Pro Rata Share of Tested Interest Expense
      "form-8992.0.part2.3a_sum_tested_interest_expense": 34000,
      // Part II, Line 3b — Sum of Pro Rata Share of Tested Interest Income
      "form-8992.0.part2.3b_sum_tested_interest_income": 7500,
      // Part II, Line 3c — Specified Interest Expense
      "form-8992.0.part2.3c_specified_interest_expense": 26500,
      // Part II, Line 4 — Net DTIR. Subtract line 3c from line 2. If zero or less, enter -0-
      "form-8992.0.part2.4_net_dtir": 123500,
      // Part II, Line 5 — GILTI. Subtract line 4 from line 1. If zero or less, enter -0-
      "form-8992.0.part2.5_gilti": 606500,
    },
    // Added by hand: the header. Ilyena owns the stock, so she is the U.S. shareholder (item B).
    renderedText: {
      "form-8992.0.header.filer_name": "Conail Dunmoor & Ilyena Dunmoor",
      "form-8992.0.header.a_filer_identifying_number": "400-00-8996",
      "form-8992.0.header.us_shareholder_name": "Ilyena Dunmoor",
      "form-8992.0.header.b_us_shareholder_identifying_number": "400-00-8997",
    },
  },
  "schedule-1": {
    engineFields: {
      // Line 8o — Section 951A(a) inclusion (see instructions)
      "schedule-1.0.line.8o": 606500,
      // Line 9 — Total other income. Add lines 8a through 8z
      "schedule-1.0.line.9": 606500,
      // Line 10 — Combine lines 1 through 7 and 9. This is your additional income
      "schedule-1.0.line.10": 606500,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 190000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 190000,
      // Line 8 — Additional income from Schedule 1, line 10
      "form-1040.line.8": 606500,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 796500,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 796500,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 796500,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 31500,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 31500,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 765000,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 207113,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 207113,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 207113,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 207113,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 42000,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 42000,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 42000,
      // Line 37 — Amount you owe
      "form-1040.line.37": 165113,
    },
  },
};

export function conailExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
