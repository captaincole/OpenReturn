/*
 * haman — LOCKED expected values, drafted from the engine's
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
   * Form 2120 has no amounts: every field is text, checked by hand (README.md).
   * The four siblings over 10% fill the four rows in the order recorded; Pell
   * (5%) is not listed. The SSN widgets hold 9 digits, no dashes.
   */
  "form-2120": {
    renderedText: {
      "form-2120.0.header.taxpayer_name": "Haman Tallowmere",
      "form-2120.0.header.ssn": "400002120",
      "form-2120.0.header.calendar_year": "2025",
      "form-2120.0.header.qualifying_relative_name": "Ilsabet Tallowmere",
      "form-2120.0.line.eligible_person1_name": "Brenna Tallowmere",
      "form-2120.0.line.eligible_person1_ssn": "400002122",
      "form-2120.0.line.eligible_person1_address": "77 Larkspur Way, Apt 4, Boise, ID 83702",
      "form-2120.0.line.eligible_person2_name": "Osric Tallowmere",
      "form-2120.0.line.eligible_person2_ssn": "400002123",
      "form-2120.0.line.eligible_person2_address": "902 Quarry Street, Missoula, MT 59801",
      "form-2120.0.line.eligible_person3_name": "Mirelle Danforth",
      "form-2120.0.line.eligible_person3_ssn": "400002124",
      "form-2120.0.line.eligible_person3_address": "18 Heron Point Drive, Tacoma, WA 98407",
      "form-2120.0.line.eligible_person4_name": "Corin Tallowmere",
      "form-2120.0.line.eligible_person4_ssn": "400002125",
      "form-2120.0.line.eligible_person4_address": "4410 Aspen Ridge Road, Bend, OR 97701",
    },
  },
  "schedule-8812": {
    engineFields: {
      // Line 1 — Enter the amount from line 11a of your Form 1040, 1040-SR, or 1040-NR
      "schedule-8812.0.line.1_form_1040_line_11a": 64000,
      // Line 3 — Add lines 1 and 2d
      "schedule-8812.0.line.3_modified_agi": 64000,
      // Line 6 — Number of other dependents, including any qualifying children who are not under a
      "schedule-8812.0.line.6_other_dependents": 1,
      // Line 7 — Multiply line 6 by $500
      "schedule-8812.0.line.7_other_dependents_times_500": 500,
      // Line 8 — Add lines 5 and 7
      "schedule-8812.0.line.8_total_credit_before_limit": 500,
      // Line 9 — Enter the amount shown below for your filing status. Married filing jointly—$400,
      "schedule-8812.0.line.9_filing_status_threshold": 200000,
      // Line 12 — Is the amount on line 8 more than the amount on line 11? Yes. Subtract line 11 f
      "schedule-8812.0.line.12_credit_after_phaseout": 500,
      // Line 13 — Enter the amount from Credit Limit Worksheet A
      "schedule-8812.0.line.13_credit_limit_worksheet_a": 5555,
      // Line 14 — Enter the smaller of line 12 or line 13. This is your child tax credit and credi
      "schedule-8812.0.line.14_child_tax_credit_and_other_dependents": 500,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 64000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 64000,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 64000,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 64000,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 64000,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 15750,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 48250,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 5555,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 5555,
      // Line 19 — Child tax credit or credit for other dependents from Schedule 8812
      "form-1040.line.19": 500,
      // Line 21 — Add lines 19 and 20
      "form-1040.line.21": 500,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 5055,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 5055,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 5900,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 5900,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 5900,
      // Line 34 — If line 33 is more than line 24, the amount you overpaid
      "form-1040.line.34": 845,
      // Line 35a — Amount of line 34 you want refunded to you
      "form-1040.line.35a": 845,
    },
  },
};

export function hamanExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
