/*
 * alliandre — LOCKED expected values, drafted from the engine's
 * output on 2026-11-30 (scripts/draftExpected.ts).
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
      "form-5471-schedule-i-1.0.line.1_gross_income_col_functional_currency": 4200000,
      // Line 4, Functional currency column — Gross income less total exclusions (line 1 minus line
      "form-5471-schedule-i-1.0.line.4_gross_income_less_exclusions_col_functional_currency": 4200000,
      // Line 5, Functional currency column — Deductions properly allocable to amount on line 4
      "form-5471-schedule-i-1.0.line.5_allocable_deductions_col_functional_currency": 3180000,
      // Line 6, Functional currency column — Tested income (loss) (line 4 minus line 5)
      "form-5471-schedule-i-1.0.line.6_tested_income_loss_col_functional_currency": 1020000,
      // Line 6, U.S. dollars column — Tested income (loss) (line 4 minus line 5)
      "form-5471-schedule-i-1.0.line.6_tested_income_loss_col_us_dollars": 1151242,
      // Line 7, Functional currency column — Tested foreign income taxes
      "form-5471-schedule-i-1.0.line.7_tested_foreign_income_taxes_col_functional_currency": 255000,
      // Line 7, U.S. dollars column — Tested foreign income taxes
      "form-5471-schedule-i-1.0.line.7_tested_foreign_income_taxes_col_us_dollars": 287810,
      // Line 8, Functional currency column — Qualified business asset investment (QBAI)
      "form-5471-schedule-i-1.0.line.8_qbai_col_functional_currency": 2160000,
      // Line 8, U.S. dollars column — Qualified business asset investment (QBAI)
      "form-5471-schedule-i-1.0.line.8_qbai_col_us_dollars": 2437923,
      // Line 9a — Interest expense included on line 5
      "form-5471-schedule-i-1.0.line.9a_interest_expense_on_line_5": 90000,
      // Line 9d, Functional currency column — Tested interest expense (line 9a minus the sum of li
      "form-5471-schedule-i-1.0.line.9d_tested_interest_expense_col_functional_currency": 90000,
      // Line 9d, U.S. dollars column — Tested interest expense (line 9a minus the sum of line 9b a
      "form-5471-schedule-i-1.0.line.9d_tested_interest_expense_col_us_dollars": 101580,
      // Line 10a — Interest income included in line 4
      "form-5471-schedule-i-1.0.line.10a_interest_income_on_line_4": 12000,
      // Line 10c, Functional currency column — Tested interest income (line 10a minus line 10b). I
      "form-5471-schedule-i-1.0.line.10c_tested_interest_income_col_functional_currency": 12000,
      // Line 10c, U.S. dollars column — Tested interest income (line 10a minus line 10b). If zero
      "form-5471-schedule-i-1.0.line.10c_tested_interest_income_col_us_dollars": 13544,
    },
  },
  "form-8992-schedule-a": {
    engineFields: {
      // Row 1, column (c) — Tested Income
      "form-8992-schedule-a.0.line.row_1_col_c": 1151242,
      // Row 1, column (e) — Pro Rata Share of Tested Income
      "form-8992-schedule-a.0.line.row_1_col_e": 172686,
      // Row 1, column (g) — Pro Rata Share of Qualified Business Asset Investment (QBAI)
      "form-8992-schedule-a.0.line.row_1_col_g": 365688,
      // Row 1, column (i) — Pro Rata Share of Tested Interest Income
      "form-8992-schedule-a.0.line.row_1_col_i": 2032,
      // Row 1, column (j) — Pro Rata Share of Tested Interest Expense
      "form-8992-schedule-a.0.line.row_1_col_j": 15237,
      // Row 1, column (l) — GILTI Allocated to Tested Income CFCs (Multiply Form 8992, Part II, Li
      "form-8992-schedule-a.0.line.row_1_col_l": 149322,
      // Line 1, column (c) — Totals: Tested Income
      "form-8992-schedule-a.0.line.total_col_c": 1151242,
      // Line 1, column (e) — Totals: Pro Rata Share of Tested Income
      "form-8992-schedule-a.0.line.total_col_e": 172686,
      // Line 1, column (g) — Totals: Pro Rata Share of Qualified Business Asset Investment (QBAI)
      "form-8992-schedule-a.0.line.total_col_g": 365688,
      // Line 1, column (i) — Totals: Pro Rata Share of Tested Interest Income
      "form-8992-schedule-a.0.line.total_col_i": 2032,
      // Line 1, column (j) — Totals: Pro Rata Share of Tested Interest Expense
      "form-8992-schedule-a.0.line.total_col_j": 15237,
      // Line 1, column (l) — Totals: GILTI Allocated to Tested Income CFCs (Multiply Form 8992, Pa
      "form-8992-schedule-a.0.line.total_col_l": 149322,
    },
  },
  "form-8992": {
    engineFields: {
      // Part I, Line 1 — Sum of Pro Rata Share of Net Tested Income
      "form-8992.0.part1.1_sum_net_tested_income": 172686,
      // Part I, Line 3 — Net CFC Tested Income. Combine lines 1 and 2. If zero or less, stop here
      "form-8992.0.part1.3_net_cfc_tested_income": 172686,
      // Part II, Line 1 — Net CFC Tested Income. Enter amount from Part I, line 3
      "form-8992.0.part2.1_net_cfc_tested_income": 172686,
      // Part II, Line 2 — Deemed Tangible Income Return (DTIR)
      "form-8992.0.part2.2_deemed_tangible_income_return": 36569,
      // Part II, Line 3a — Sum of Pro Rata Share of Tested Interest Expense
      "form-8992.0.part2.3a_sum_tested_interest_expense": 15237,
      // Part II, Line 3b — Sum of Pro Rata Share of Tested Interest Income
      "form-8992.0.part2.3b_sum_tested_interest_income": 2032,
      // Part II, Line 3c — Specified Interest Expense
      "form-8992.0.part2.3c_specified_interest_expense": 13205,
      // Part II, Line 4 — Net DTIR. Subtract line 3c from line 2. If zero or less, enter -0-
      "form-8992.0.part2.4_net_dtir": 23364,
      // Part II, Line 5 — GILTI. Subtract line 4 from line 1. If zero or less, enter -0-
      "form-8992.0.part2.5_gilti": 149322,
    },
  },
  "schedule-1": {
    engineFields: {
      // Line 8o — Section 951A(a) inclusion (see instructions)
      "schedule-1.0.line.8o": 149322,
      // Line 9 — Total other income. Add lines 8a through 8z
      "schedule-1.0.line.9": 149322,
      // Line 10 — Combine lines 1 through 7 and 9. This is your additional income
      "schedule-1.0.line.10": 149322,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 152000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 152000,
      // Line 8 — Additional income from Schedule 1, line 10
      "form-1040.line.8": 149322,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 301322,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 301322,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 301322,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 15750,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 285572,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 69497,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 69497,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 69497,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 69497,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 26400,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 26400,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 26400,
      // Line 37 — Amount you owe
      "form-1040.line.37": 43097,
    },
  },
};

export function alliandreExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
