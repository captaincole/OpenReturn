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
      // Line 12e — Standard deduction: one line 12d box (Vilnar is blind), MFJ: 31,500 + 1,600
      "form-1040.line.12e": 33100,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 33100,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 49900,
      // Line 16 — Tax (see instructions): tax table, 49,900–49,950, married filing jointly
      "form-1040.line.16": 5514,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 5514,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 5514,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 5514,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 5600,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 5600,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 5600,
      // Line 34 — Subtract line 24 from line 33. Overpaid
      "form-1040.line.34": 86,
      // Line 35a — Amount of line 34 refunded
      "form-1040.line.35a": 86,
    },
    renderedChecked: ["form-1040.line.12d_you_blind"],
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
