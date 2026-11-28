/*
 * samitsu — LOCKED expected values, drafted from the engine's
 * output on 2026-11-28 (scripts/draftExpected.ts).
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
  /*
   * Copy 1, Samitsu's own request (copy 2, Benedita's, checks 008 Portuguese and
   * carries her name and SSN). The golden PDF holds copy 1 only; the rendered
   * return appends copy 2.
   */
  "schedule-lep": {
    engineFields: {},
    renderedText: {
      "schedule-lep.0.header.requester_name": "Samitsu Okadera",
      "schedule-lep.0.header.requester_ssn": "400-00-6101",
    },
    // Line 1 — 012 Japanese, "Check only one".
    renderedChecked: ["schedule-lep.0.line.1_language_japanese"],
    renderedBlank: [
      "schedule-lep.0.line.1_cancel_previous_election",
      "schedule-lep.0.line.1_language_portuguese",
      "schedule-lep.0.line.1_language_spanish",
      "schedule-lep.0.line.1_language_chinese_simplified",
    ],
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 69800,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 69800,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 69800,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 69800,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 69800,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 31500,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 31500,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 38300,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 4122,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 4122,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 4122,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 4122,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 3450,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 3450,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 3450,
      // Line 37 — Amount you owe
      "form-1040.line.37": 672,
    },
  },
};

export function samitsuExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
