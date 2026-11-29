/*
 * pelivar — LOCKED expected values, drafted from the engine's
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
  "form-5471-schedule-r": {
    engineFields: {
      // Line 1, column (c) — Amount of distribution in foreign corporation’s functional currency
      "form-5471-schedule-r.0.line.1_col_c": 60000,
      // Line 1, column (d) — Amount of E&P distribution in foreign corporation’s functional curren
      "form-5471-schedule-r.0.line.1_col_d": 60000,
      // Line 2, column (c) — Amount of distribution in foreign corporation’s functional currency
      "form-5471-schedule-r.0.line.2_col_c": 40000,
      // Line 2, column (d) — Amount of E&P distribution in foreign corporation’s functional curren
      "form-5471-schedule-r.0.line.2_col_d": 40000,
      // Line 3, column (c) — Amount of distribution in foreign corporation’s functional currency
      "form-5471-schedule-r.0.line.3_col_c": 30000,
      // Line 3, column (d) — Amount of E&P distribution in foreign corporation’s functional curren
      "form-5471-schedule-r.0.line.3_col_d": 30000,
      // Line 4, column (c) — Amount of distribution in foreign corporation’s functional currency
      "form-5471-schedule-r.0.line.4_col_c": 12000,
      // Line 4, column (d) — Amount of E&P distribution in foreign corporation’s functional curren
      "form-5471-schedule-r.0.line.4_col_d": 12000,
      // Line 5, column (c) — Amount of distribution in foreign corporation’s functional currency
      "form-5471-schedule-r.0.line.5_col_c": 8000,
      // Line 5, column (d) — Amount of E&P distribution in foreign corporation’s functional curren
      "form-5471-schedule-r.0.line.5_col_d": 8000,
      // Line 6, column (c) — Amount of distribution in foreign corporation’s functional currency
      "form-5471-schedule-r.0.line.6_col_c": 15000,
      // Line 6, column (d) — Amount of E&P distribution in foreign corporation’s functional curren
      "form-5471-schedule-r.0.line.6_col_d": 15000,
      // Line 7, column (c) — Amount of distribution in foreign corporation’s functional currency
      "form-5471-schedule-r.0.line.7_col_c": 10000,
      // Line 7, column (d) — Amount of E&P distribution in foreign corporation’s functional curren
      "form-5471-schedule-r.0.line.7_col_d": 10000,
      // Line 8, column (c) — Amount of distribution in foreign corporation’s functional currency
      "form-5471-schedule-r.0.line.8_col_c": 20000,
      // Line 8, column (d) — Amount of E&P distribution in foreign corporation’s functional curren
      "form-5471-schedule-r.0.line.8_col_d": 20000,
      // Line 9, column (c) — Amount of distribution in foreign corporation’s functional currency
      "form-5471-schedule-r.0.line.9_col_c": 48000,
      // MANUAL EDIT: a return of basis under section 301(c)(2) is not out of E&P (hand-checked zero).
      "form-5471-schedule-r.0.line.9_col_d": 0,
      // Line 10, column (c) — Amount of distribution in foreign corporation’s functional currency
      "form-5471-schedule-r.0.line.10_col_c": 12000,
      // MANUAL EDIT: gain under section 301(c)(3) is not out of E&P (hand-checked zero).
      "form-5471-schedule-r.0.line.10_col_d": 0,
    },
  },
  "schedule-1": {
    engineFields: {
      // Line 8z — Other income amount
      "schedule-1.0.line.8z": 1850,
      // Line 9 — Total other income. Add lines 8a through 8z
      "schedule-1.0.line.9": 1850,
      // Line 10 — Combine lines 1 through 7 and 9. This is your additional income
      "schedule-1.0.line.10": 1850,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 88000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 88000,
      // Line 8 — Additional income from Schedule 1, line 10
      "form-1040.line.8": 1850,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 89850,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 89850,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 89850,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 15750,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 74100,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 11222,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 11222,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 11222,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 11222,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 11200,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 11200,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 11200,
      // Line 37 — Amount you owe
      "form-1040.line.37": 22,
    },
  },
};

export function pelivarExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
