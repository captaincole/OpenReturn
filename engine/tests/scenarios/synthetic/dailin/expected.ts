/*
 * dailin — LOCKED expected values, drafted from the engine's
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
   * Form 970 has no amounts: every line is a stated answer of the one LIFO
   * election (facts.ts), laid out by federal/970/lines.ts. Checked by hand
   * against the rendered PDF (README.md).
   */
  "form-970": {
    renderedText: {
      "form-970.0.header.filer_name": "Dailin Thornquist",
      "form-970.0.header.filer_identification_number": "400-00-0970",
      "form-970.0.part1.1_tax_year_ending_1": "December",
      "form-970.0.part1.1_tax_year_ending_2": "31, 2025",
      "form-970.0.part1.1_lifo_goods": "Hardware, fasteners and hand tools",
      "form-970.0.part1.5_excluded_goods_1": "Seasonal",
      "form-970.0.part1.5_excluded_goods_2":
        "garden plants and live nursery stock (first-in, first-out at cost)",
      "form-970.1.line.16_lifo_value_method_1": "Inventory price",
      "form-970.1.line.16_lifo_value_method_2": "index computation (IPIC) method",
      "form-970.1.line.21_representative_month": "December (one pool: general hardware)",
    },
    renderedChecked: [
      "form-970.0.part1.3a_already_using_lifo_no",
      "form-970.0.part1.4a_ever_used_lifo_no",
      "form-970.0.part2.6a_closing_inventories_at_cost_no",
      "form-970.0.part2.6b_beginning_inventories_at_cost_yes",
      "form-970.0.part2.6c_adjustment_over_3_years_yes",
      "form-970.0.part2.7a_goods_unit_cost_average_yes",
      "form-970.0.part2.8a_credit_statements_issued_yes",
      "form-970.0.part2.9a_inventories_at_cost_yes",
      "form-970.0.part2.10a_agree_to_adjustments_yes",
      "form-970.1.line.12_closing_cost_most_recent",
      "form-970.1.line.14a_below_market_no",
      "form-970.1.line.17_current_year_cost_average",
      "form-970.1.line.18_ipic_double_extension",
      "form-970.1.line.19_bls_table_cpi_3",
      "form-970.1.line.20_ten_percent_method_no",
      "form-970.1.line.23_irs_consent_no",
    ],
    // The applicant line (she files her own election), and the other box of each question.
    renderedBlank: [
      "form-970.0.header.applicant_name_and_id",
      "form-970.0.part1.3a_already_using_lifo_yes",
      "form-970.0.part1.4a_ever_used_lifo_yes",
      "form-970.0.part2.6a_closing_inventories_at_cost_yes",
      "form-970.0.part2.6b_beginning_inventories_at_cost_no",
      "form-970.0.part2.6c_adjustment_over_3_years_no",
      "form-970.0.part2.7a_goods_unit_cost_average_no",
      "form-970.0.part2.8a_credit_statements_issued_no",
      "form-970.0.part2.9a_inventories_at_cost_no",
      "form-970.0.part2.10a_agree_to_adjustments_no",
      "form-970.1.line.12_closing_cost_average",
      "form-970.1.line.12_closing_cost_order_acquired",
      "form-970.1.line.12_closing_cost_other",
      "form-970.1.line.14a_below_market_yes",
      "form-970.1.line.17_current_year_cost_most_recent",
      "form-970.1.line.17_current_year_cost_order_acquired",
      "form-970.1.line.17_current_year_cost_other",
      "form-970.1.line.18_ipic_link_chain",
      "form-970.1.line.19_bls_table_ppi_6",
      "form-970.1.line.19_bls_table_ppi_other",
      "form-970.1.line.20_ten_percent_method_yes",
      "form-970.1.line.23_irs_consent_yes",
    ],
  },
  "form-1040": {
    engineFields: {
      // Line 1a — Total amount from Form(s) W-2, box 1
      "form-1040.line.1a": 58200,
      // Line 1z — Add lines 1a through 1h
      "form-1040.line.1z": 58200,
      // Line 9 — Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7a, and 8. This is your total income
      "form-1040.line.9": 58200,
      // Line 11a — Subtract line 10 from line 9. This is your adjusted gross income
      "form-1040.line.11a": 58200,
      // Line 11b — Amount from line 11a (adjusted gross income)
      "form-1040.line.11b": 58200,
      // Line 12e — Standard deduction or itemized deductions (from Schedule A)
      "form-1040.line.12e": 15750,
      // Line 14 — Add lines 12e, 13a, and 13b
      "form-1040.line.14": 15750,
      // Line 15 — Subtract line 14 from line 11b. Taxable income
      "form-1040.line.15": 42450,
      // Line 16 — Tax (see instructions)
      "form-1040.line.16": 4859,
      // Line 18 — Add lines 16 and 17
      "form-1040.line.18": 4859,
      // Line 22 — Subtract line 21 from line 18. If zero or less, enter -0-
      "form-1040.line.22": 4859,
      // Line 24 — Add lines 22 and 23. Total tax
      "form-1040.line.24": 4859,
      // Line 25a — Federal income tax withheld from Form(s) W-2
      "form-1040.line.25a": 5140,
      // Line 25d — Add lines 25a through 25c
      "form-1040.line.25d": 5140,
      // Line 33 — Add lines 25d, 26, and 32. Total payments
      "form-1040.line.33": 5140,
      // Line 34 — If line 33 is more than line 24, the amount you overpaid
      "form-1040.line.34": 281,
      // Line 35a — Amount of line 34 you want refunded to you
      "form-1040.line.35a": 281,
    },
  },
};

export function dailinExpected(formId: string): ExpectedResults {
  const expected = EXPECTED[formId] ?? {};
  return {
    engineFields: expected.engineFields ?? {},
    renderedText: expected.renderedText ?? {},
    renderedBlank: expected.renderedBlank ?? [],
    renderedChecked: expected.renderedChecked ?? [],
  };
}
