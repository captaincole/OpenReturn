/*
 * laras — LOCKED expected values, drafted from the engine's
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
  "form-5713": {
    engineFields: {
      // Line 1 — Individuals: Enter adjusted gross income from your tax return
      "form-5713.0.line.1_individual_agi": 149420,
      // Line 6a — Foreign tax credit
      "form-5713.0.line.6a_foreign_tax_credit": 42,
      // Line 6b — Deferral of earnings of controlled foreign corporations
      "form-5713.0.line.6b_cfc_deferral": 18413,
      // Line 6c — Deferral of IC-DISC income
      "form-5713.0.line.6c_ic_disc_deferral": 2750,
      // Line 13b, row a, column (6) — Number of requests — Total
      "form-5713.3.part2.13b_a_col_6": 3,
      // Line 13b, row a, column (8) — Number of agreements — Total
      "form-5713.3.part2.13b_a_col_8": 1,
      // Line 13b, row b, column (6) — Number of requests — Total
      "form-5713.3.part2.13b_b_col_6": 2,
      // Line 13b, row b, column (8) — no agreement of type 05: a verified 0
      "form-5713.3.part2.13b_b_col_8": 0,
      // Line 13b, row c, column (6) — Number of requests — Total
      "form-5713.3.part2.13b_c_col_6": 1,
      // Line 13b, row c, column (8) — no agreement of type 02: a verified 0
      "form-5713.3.part2.13b_c_col_8": 0,
      // Line 13b, row d, column (6) — Number of requests — Total
      "form-5713.3.part2.13b_d_col_6": 1,
      // Line 13b, row d, column (8) — Number of agreements — Total
      "form-5713.3.part2.13b_d_col_8": 1,
    },
    // Checked by hand: the header, and each table's first row (README.md).
    renderedText: {
      "form-5713.0.header.tax_year_beginning": "January 1",
      "form-5713.0.header.tax_year_beginning_year": "25",
      "form-5713.0.header.tax_year_ending": "December 31",
      "form-5713.0.header.tax_year_ending_year": "25",
      "form-5713.0.header.name": "Laras Corrigan",
      "form-5713.0.header.identifying_number": "400-00-5713",
      "form-5713.0.header.address_street": "2208 Bayshore Palms Court",
      "form-5713.0.header.address_city_state_zip": "Tampa, FL 33629",
      "form-5713.0.header.service_center_address": "e-file",
      // Two Saudi Arabia operations of Harborlight are one row (line-8::b01).
      "form-5713.1.part1.a_col_1": "Saudi Arabia",
      "form-5713.1.part1.a_col_2": "400-00-5713 (Harborlight Trading Ltd, 98-0005713)",
      "form-5713.1.part1.a_col_3": "423800",
      "form-5713.1.part1.c_col_1": "Kuwait",
      "form-5713.1.part1.c_col_2": "400-00-5713 (Dunmore Logistics Partners LP, 00-0025713)",
      "form-5713.2.part1.9_a_col_1": "Oman",
      "form-5713.2.part1.9_a_col_2": "400-00-5713 (Corrigan Family Grantor Trust)",
      "form-5713.2.part1.10_a_col_1": "Azerbaijan",
      "form-5713.3.part2.13b_a_col_7": "01",
      "form-5713.3.part2.13b_a_col_9": "01",
      "form-5713.3.part2.13b_b_col_7": "05",
      // Row b has no agreement: column (8) prints 0 and column (9) no code (QUESTIONS.md).
      "form-5713.3.part2.13b_b_col_8": "0",
      "form-5713.3.part2.13b_c_col_7": "02",
      // Qatar: a request and an agreement of type 01, recorded apart, are one row (line-13b::b01).
      "form-5713.3.part2.13b_d_col_1": "Qatar",
      "form-5713.3.part2.13b_d_col_9": "01",
    },
    renderedBlank: [
      "form-5713.1.part1.a_col_5",
      "form-5713.1.part1.d_col_1",
      "form-5713.3.part2.13b_b_col_9",
      "form-5713.3.part2.13b_e_col_1",
      "form-5713.0.line.5_estates_trusts_total_income",
      "form-5713.0.signing.title",
    ],
    renderedChecked: [
      "form-5713.0.header.filer_type_individual",
      "form-5713.1.line.7a_us_shareholder_foreign_corp",
      "form-5713.1.line.7b_controlled_foreign_corp",
      "form-5713.1.line.7c_ic_disc_stock",
      "form-5713.1.line.7d_foreign_tax_credit",
      "form-5713.1.line.7e_controlled_304c_corp",
      "form-5713.1.line.7e_controlled_corp_boycott",
      "form-5713.1.line.7g_trust_owner_671",
      "form-5713.1.line.7h_partner_reportable_ops",
      "form-5713.1.part1.8_boycott_of_israel",
      "form-5713.2.part1.9_nonlisted_boycott_ops",
      "form-5713.2.part1.10_other_boycott_ops",
      "form-5713.2.part1.11_requested_to_participate",
      "form-5713.2.part1.12_participated_in_boycott",
      "form-5713.3.part2.13a_1a_requests",
      "form-5713.3.part2.13a_1a_agreements",
      "form-5713.3.part2.13a_1b_requests",
      "form-5713.3.part2.13a_2_requests",
    ],
  },
  "schedule-3": {
    engineFields: {
      // Line 1 — Foreign tax credit. Attach Form 1116 if required
      "schedule-3.0.line.1": 42,
      // Line 8 — Add lines 1 through 4, 5a, 5b, and 7. Enter here and on Form 1040, line 20
      "schedule-3.0.line.8": 42,
    },
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 148000,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 148000,
      // Line 3a — Qualified dividends
      "form-1040.line.3a": 1100,
      // Line 3b — Ordinary dividends
      "form-1040.line.3b": 1420,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 149420,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 149420,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 149420,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 15750,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 133670,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 24829,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 24829,
      // Line 20 — Amount from Schedule 3, line 8
      "form-1040.line.20": 42,
      // Line 21 — Add lines 19 and 20
      "form-1040.line.21": 42,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 24787,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 24787,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 24600,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 24600,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 24600,
      // Line 37 — Amount you owe
      "form-1040.line.37": 187,
    },
  },
};

export function larasExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
