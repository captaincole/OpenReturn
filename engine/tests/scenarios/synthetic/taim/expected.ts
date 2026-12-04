/*
 * taim — LOCKED expected values, drafted from the engine's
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
  // Form 4547 has no amounts: every field is text or a box, checked by hand (README.md).
  "form-4547": {
    renderedText: {
      "form-4547.0.header.parent_first_name": "Taim",
      "form-4547.0.header.parent_middle_name": "Rowan",
      "form-4547.0.header.parent_last_name": "Brenwick",
      "form-4547.0.header.parent_ssn": "400-00-4547",
      "form-4547.0.header.parent_home_address": "4120 Cottonwood Ridge Road",
      "form-4547.0.header.parent_apartment_number": "Apt 12",
      "form-4547.0.header.parent_date_of_birth": "05/21/1988",
      "form-4547.0.header.parent_city": "Waco",
      "form-4547.0.header.parent_county": "McLennan",
      "form-4547.0.header.parent_state": "TX",
      "form-4547.0.header.parent_zip": "76710",
      "form-4547.0.header.parent_phone": "254-555-0147",
      "form-4547.0.header.parent_email": "taim.brenwick@example.com",
      "form-4547.0.line.1a_child_first_name_col_a": "Nell",
      "form-4547.0.line.1a_child_first_name_col_b": "Corin",
      "form-4547.0.line.1b_child_middle_name_col_a": "Avery",
      "form-4547.0.line.1b_child_middle_name_col_b": "Ashford",
      "form-4547.0.line.1c_child_last_name_col_a": "Brenwick",
      "form-4547.0.line.1c_child_last_name_col_b": "Brenwick",
      "form-4547.0.line.2_child_ssn_col_a": "400-00-4548",
      "form-4547.0.line.2_child_ssn_col_b": "400-00-4549",
      "form-4547.0.line.3_child_date_of_birth_col_a": "04/17/2025",
      "form-4547.0.line.3_child_date_of_birth_col_b": "08/09/2013",
      "form-4547.0.line.4_child_relationship_col_a": "Daughter",
      "form-4547.0.line.4_child_relationship_col_b": "Son",
      "form-4547.0.line.5a_child_street_col_b": "88 Larkspur Court",
      "form-4547.0.line.5b_child_apartment_col_b": "Unit 3",
      "form-4547.0.line.5c_child_city_col_b": "Temple",
      "form-4547.0.line.5d_child_county_col_b": "Bell",
      "form-4547.0.line.5e_child_state_col_b": "TX",
      "form-4547.0.line.5f_child_zip_col_b": "76502",
    },
    renderedBlank: [
      "form-4547.0.header.parent_foreign_country",
      "form-4547.0.line.5_child_address_same_col_b",
      "form-4547.0.line.5a_child_street_col_a",
      "form-4547.0.line.5g_child_foreign_country_col_b",
      "form-4547.0.line.7_pilot_program_contribution_col_b",
    ],
    renderedChecked: [
      "form-4547.0.line.5_child_address_same_col_a",
      "form-4547.0.line.6_authorized_to_open_account_col_a",
      "form-4547.0.line.6_authorized_to_open_account_col_b",
      "form-4547.0.line.7_pilot_program_contribution_col_a",
    ],
  },
  "schedule-8812": {
    engineFields: {
      // Line 1 — Enter the amount from line 11a of your Form 1040, 1040-SR, or 1040-NR
      "schedule-8812.0.line.1_form_1040_line_11a": 110000,
      // Line 3 — Add lines 1 and 2d
      "schedule-8812.0.line.3_modified_agi": 110000,
      // Line 4 — Number of qualifying children under age 17 with the required social security numb
      "schedule-8812.0.line.4_qualifying_children_under_17": 1,
      // Line 5 — Multiply line 4 by $2,200
      "schedule-8812.0.line.5_qualifying_children_times_2200": 2200,
      // Line 8 — Add lines 5 and 7
      "schedule-8812.0.line.8_total_credit_before_limit": 2200,
      // Line 9 — Enter the amount shown below for your filing status. Married filing jointly—$400,
      "schedule-8812.0.line.9_filing_status_threshold": 400000,
      // Line 12 — Is the amount on line 8 more than the amount on line 11? Yes. Subtract line 11 f
      "schedule-8812.0.line.12_credit_after_phaseout": 2200,
      // Line 13 — Enter the amount from Credit Limit Worksheet A
      "schedule-8812.0.line.13_credit_limit_worksheet_a": 8946,
      // Line 14 — Enter the smaller of line 12 or line 13. This is your child tax credit and credi
      "schedule-8812.0.line.14_child_tax_credit_and_other_dependents": 2200,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 110000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 110000,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 110000,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 110000,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 110000,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 31500,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 31500,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 78500,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 8946,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 8946,
      // Line 19 — Child tax credit or credit for other dependents from Schedule 8812
      "form-1040.line.19": 2200,
      // Line 21 — Add lines 19 and 20
      "form-1040.line.21": 2200,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 6746,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 6746,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 7000,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 7000,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 7000,
      // Line 34 — If line 33 is more than line 24, the amount you overpaid
      "form-1040.line.34": 254,
      // Line 35a — Amount of line 34 you want refunded to you
      "form-1040.line.35a": 254,
    },
  },
};

export function taimExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
