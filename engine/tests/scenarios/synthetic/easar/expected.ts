/*
 * easar — LOCKED expected values, drafted from the engine's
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
  "form-8843": {
    engineFields: {
      // Line 4a — Actual number of days you were present in the United States during 2025
      "form-8843.0.line.4a_days_present_2025": 358,
      // Line 4a — Actual number of days you were present in the United States during 2024
      "form-8843.0.line.4a_days_present_2024": 352,
      // Line 4a — Actual number of days you were present in the United States during 2023
      "form-8843.0.line.4a_days_present_2023": 361,
      // Line 4b — Number of days in 2025 you claim you can exclude for purposes of the substantial
      "form-8843.0.line.4b_days_excluded_2025": 214,
    },
    renderedText: {
      "form-8843.0.header.first_name": "Easar T",
      "form-8843.0.header.last_name": "Kandiyar",
      "form-8843.0.header.tin": "400-00-8843",
      "form-8843.0.line.1a_visa_type_entry_date": "H-1B, 03/16/2025",
      "form-8843.0.line.1b_current_nonimmigrant_status": "F-1, changed 06/01/2025 from H-1B",
      "form-8843.0.line.2_citizenship_countries": "Republic of Korea",
      "form-8843.0.line.3a_passport_countries": "Republic of Korea",
      "form-8843.0.line.3b_passport_numbers": "M00008843",
      "form-8843.0.line.11_visa_type_2019": "F",
      "form-8843.0.line.11_visa_type_2022": "F",
    },
    // A resident all year files the form with Form 1040: no addresses. Only Part III applies.
    renderedBlank: [
      "form-8843.0.header.address_country_of_residence",
      "form-8843.0.header.address_united_states",
      "form-8843.0.line.5_teacher_institution",
      "form-8843.0.line.11_visa_type_2023",
      "form-8843.1.part4.15_sports_events_and_dates",
      "form-8843.1.part5.17a_medical_condition",
    ],
    renderedChecked: [
      "form-8843.0.line.12_exempt_more_than_5_years_no",
      "form-8843.0.line.13_applied_for_residency_yes",
    ],
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 61250,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 61250,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 61250,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 61250,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 61250,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 15750,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 45500,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 5225,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 5225,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 5225,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 5225,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 7480,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 7480,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 7480,
      // Line 34 — If line 33 is more than line 24, the amount you overpaid
      "form-1040.line.34": 2255,
      // Line 35a — Amount of line 34 you want refunded to you
      "form-1040.line.35a": 2255,
    },
  },
};

export function easarExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
