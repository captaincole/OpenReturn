/*
 * vilnar — LOCKED expected values, drafted from the engine's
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
   * Form 9000 has no amounts. The first copy is Vilnar's (braille); Maelis's copy
   * (audio MP3) renders as the second copy of the PDF. The address is filled only
   * when the form is filed by itself, so it stays blank with the return.
   */
  "form-9000": {
    engineFields: {},
    renderedText: {
      "form-9000.0.header.taxpayer_name": "Vilnar Thornquist",
      "form-9000.0.header.ssn": "400-00-9000",
    },
    renderedBlank: [
      "form-9000.0.header.street_address",
      "form-9000.0.header.apt_number",
      "form-9000.0.header.city_state_zip",
      "form-9000.0.header.foreign_country_name",
      "form-9000.0.header.foreign_province_state_county",
      "form-9000.0.header.foreign_postal_code",
    ],
    renderedChecked: ["form-9000.0.line.1_format_02_braille"],
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 83000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 83000,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 83000,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 83000,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 83000,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 31500,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 31500,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 51500,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 5706,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 5706,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 5706,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 5706,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 5600,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 5600,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 5600,
      // Line 37 — Amount you owe
      "form-1040.line.37": 106,
    },
  },
};

export function vilnarExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
