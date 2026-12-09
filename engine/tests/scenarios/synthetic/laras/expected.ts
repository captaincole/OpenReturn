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
      // Lines 6b and 6c: Harborlight is not a CFC, and she owns no IC-DISC stock.
      "form-5713.0.line.6b_cfc_deferral",
      "form-5713.0.line.6c_ic_disc_deferral",
      // Lines 7b and 7c are No, and the PDF's No box cannot be reached (a gap).
      "form-5713.1.line.7b_controlled_foreign_corp",
      "form-5713.1.line.7c_ic_disc_stock",
    ],
    renderedChecked: [
      "form-5713.0.header.filer_type_individual",
      "form-5713.1.line.7a_us_shareholder_foreign_corp",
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
  /*
   * Line 1 is a named gap: the boycott agreements (Form 5713 line 12) reduce
   * the $42 credit (irs-1116-inst-2025::sec::line-12-2::b04, b05), and she
   * states no method for Schedules A or B and C (Form 5713). Lines 1 and 8,
   * and Form 1040 lines 20 to 24 and 37, wait for it, so none is locked.
   */
  "schedule-3": {
    engineFields: {},
    renderedBlank: ["schedule-3.0.line.1", "schedule-3.0.line.8"],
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
      /* Lines 20 to 24 and 37 wait for the boycott reduction (Schedule 3 above). Line 25a — Federal income tax withheld from Form(s) W-2 */
      "form-1040.line.25a": 24600,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 24600,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 24600,
    },
    /*
     * Form 6251 files: line 7 is more than line 10 (who must file, statement 1), and its
     * line 11 is a gap because line 10 waits for the boycott reduction of the foreign tax
     * credit (Schedule 3 above). Line 17 shows that gap, and line 18 and the lines that add
     * it stay blank. Before Form 6251 filed: line 18 24,829.
     */
    renderedBlank: [
      "form-1040.line.17",
      "form-1040.line.18",
      "form-1040.line.20",
      "form-1040.line.21",
    ],
  },
  // Added by hand: Form 6251 files; lines 2 and 3 show the gap of its line 11.
  "schedule-2": {
    renderedBlank: [
      "schedule-2.0.line.2_alternative_minimum_tax",
      "schedule-2.0.line.3_total_lines_1z_and_2",
    ],
  },
  /*
   * Added by hand: Form 6251 files by its own lines (line 7 more than line 10).
   * Checked against the form: line 4 adds lines 1b to 3, line 6 less the exemption,
   * line 7 at the AMT rates (or Part III); the gap lines are blank.
   */
  "form-6251": {
    engineFields: {
      "form-6251.0.line.1a_deductions_less_schedule_1a": 15750,
      "form-6251.0.line.1b_taxable_income_start": 133670,
      "form-6251.0.line.2a_taxes_or_standard_deduction": 15750,
      "form-6251.0.line.4_alternative_minimum_taxable_income": 149420,
      "form-6251.0.line.5_exemption": 88100,
      "form-6251.0.line.6_amti_less_exemption": 61320,
      "form-6251.0.line.7_tax_on_line_6": 15822,
      "form-6251.0.line.9_tentative_minimum_tax": 15822,
      "form-6251.1.line.12_amount_from_line_6": 61320,
      "form-6251.1.line.13_qualified_dividends_gain_amount": 1100,
      "form-6251.1.line.15_adjusted_net_capital_gain": 1100,
      "form-6251.1.line.16_smaller_line_12_or_15": 1100,
      "form-6251.1.line.17_line_12_minus_16": 60220,
      "form-6251.1.line.18_tax_on_line_17": 15657,
      "form-6251.1.line.19_zero_rate_threshold": 48350,
      "form-6251.1.line.20_regular_tax_taxable_income": 132570,
      "form-6251.1.line.21_line_19_minus_20": 0,
      "form-6251.1.line.22_smaller_line_12_or_13": 1100,
      "form-6251.1.line.23_amount_taxed_at_zero": 0,
      "form-6251.1.line.24_line_22_minus_23": 1100,
      "form-6251.1.line.25_fifteen_rate_threshold": 533400,
      "form-6251.1.line.26_amount_from_line_21": 0,
      "form-6251.1.line.27_regular_tax_taxable_income": 132570,
      "form-6251.1.line.28_add_lines_26_27": 132570,
      "form-6251.1.line.29_line_25_minus_28": 400830,
      "form-6251.1.line.30_smaller_line_24_or_29": 1100,
      "form-6251.1.line.31_tax_at_fifteen_percent": 165,
      "form-6251.1.line.32_add_lines_23_30": 1100,
      "form-6251.1.line.33_line_22_minus_32": 0,
      "form-6251.1.line.34_tax_at_twenty_percent": 0,
      "form-6251.1.line.38_add_lines_18_31_34_37": 15822,
      "form-6251.1.line.39_tax_on_line_12": 15943,
      "form-6251.1.line.40_smaller_line_38_or_39": 15822,
    },
    renderedBlank: ["form-6251.0.line.10_regular_tax_less_credits", "form-6251.0.line.11_amt"],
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
