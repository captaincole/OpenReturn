/*
 * demira — LOCKED expected values, drafted from the engine's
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
  // The first copy: Demira's. The second copy (Oren's) is checked in tests/unit/federal/1310/form.test.ts.
  "form-1310": {
    renderedText: {
      "form-1310.0.header.calendar_year": "2025",
      "form-1310.0.header.decedent_name": "Demira Talvane",
      "form-1310.0.header.date_of_death": "06/14/2025",
      "form-1310.0.header.decedent_ssn": "400-00-1310",
      "form-1310.0.header.claimant_name": "Saria J Pike",
      "form-1310.0.header.claimant_ssn": "400-00-1312",
      "form-1310.0.header.claimant_street_address": "715 Northeast Brandon Lane",
      "form-1310.0.header.claimant_apt_no": "3C",
      "form-1310.0.header.claimant_city_state_zip": "Pullman, WA 99163",
      // The engine writes 509-555-0131; the phone widget keeps the digits only.
      "form-1310.0.signing.claimant_phone": "5095550131",
    },
    /*
     * Line C: no surviving spouse, no court-appointed representative. Part II: a will, no
     * representative now or to come, the refund paid out under Washington law.
     */
    renderedChecked: [
      "form-1310.0.part1.line_c_other_person_for_estate",
      "form-1310.0.part2.1_decedent_left_will_yes",
      "form-1310.0.part2.2a_court_appointed_representative_no",
      "form-1310.0.part2.2b_representative_will_be_appointed_no",
      "form-1310.0.part2.3_pay_refund_per_state_law_yes",
    ],
    // A calendar-year return: the other-tax-year spaces stay blank.
    renderedBlank: [
      "form-1310.0.part1.line_a_surviving_spouse_reissue",
      "form-1310.0.part1.line_b_personal_representative",
      "form-1310.0.part2.1_decedent_left_will_no",
      "form-1310.0.part2.2a_court_appointed_representative_yes",
      "form-1310.0.part2.2b_representative_will_be_appointed_yes",
      "form-1310.0.part2.3_pay_refund_per_state_law_no",
      "form-1310.0.header.tax_year_beginning",
      "form-1310.0.header.tax_year_beginning_year",
      "form-1310.0.header.tax_year_ending",
      "form-1310.0.header.tax_year_ending_year",
    ],
  },
  "form-1040": {
    // Both spouses died in 2025: the "Deceased" box and both dates.
    renderedChecked: ["form-1040.header.taxpayer_deceased_checkbox"],
    renderedText: {
      "form-1040.header.taxpayer_deceased_month": "06",
      "form-1040.header.taxpayer_deceased_day": "14",
      "form-1040.header.taxpayer_deceased_year": "2025",
      "form-1040.header.spouse_deceased_month": "10",
      "form-1040.header.spouse_deceased_day": "03",
      "form-1040.header.spouse_deceased_year": "2025",
      // Saria's phone: she files the return.
      "form-1040.signing.taxpayer_phone": "5095550131",
    },
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 45500,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 45500,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 45500,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 45500,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 45500,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 31500,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 31500,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 14000,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 1403,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 1403,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 1403,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 1403,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 4650,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 4650,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 4650,
      // Line 34 — If line 33 is more than line 24, the amount you overpaid
      "form-1040.line.34": 3247,
      // Line 35a — Amount of line 34 you want refunded to you
      "form-1040.line.35a": 3247,
    },
  },
};

export function demiraExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
