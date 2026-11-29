/*
 * Form 926's fields by what fills them: the header from the return, the lines
 * an individual leaves blank, and the content lines of one transfer (plan.ts).
 * The ids follow catalog.json; a unit test checks that the three lists hold
 * every catalog field once.
 */

import { SECTION_B_ROWS, SECTION_C_ROW_COUNT } from "./lines.js";
import { SUPPLEMENTAL_ROW_COUNT } from "./supplemental.js";

const pair = (prefix: string) => [`${prefix}_yes`, `${prefix}_no`];

const numbers = (count: number) => Array.from({ length: count }, (_, index) => index + 1);

export const HEADER_FIELDS = ["0.header.name_of_transferor", "0.header.identifying_number"];

/*
 * Lines that ask about a transferor that is a corporation: "If the transferor
 * was a corporation, complete questions 2a through 2d" (irs-926-face-2025::sec::face-part-i::b01);
 * line 12c and 12d ask about "the domestic corporation" (line-12c::b01); lines
 * 20b and 20c follow a "Yes" on line 20a, a distribution by a domestic
 * corporation (line-20a::b01). The filer is an individual, so they stay blank.
 */
export const BLANK_FOR_AN_INDIVIDUAL = [
  ...pair("0.part1.2a_controlled_five_or_fewer"),
  ...pair("0.part1.2b_transferor_remained"),
  ...numbers(6).flatMap((row) => [
    `0.part1.row_${row}_col_controlling_shareholder`,
    `0.part1.row_${row}_col_identifying_number`,
  ]),
  ...pair("0.part1.2c_parent_corporation"),
  "0.part1.2c_parent_corporation_name",
  "0.part1.2c_parent_corporation_ein",
  ...pair("0.part1.2d_basis_adjustments_367a4"),
  ...pair("1.part3_section_b.12c_us_shareholder"),
  "1.part3_section_b.12d_transferred_loss_amount",
  "2.part4.20b_gain_loss_recognized",
  ...pair("2.part4.20c_no_recognition_us_trade"),
];

const SECTION_B_ROW_FIELDS = Object.values(SECTION_B_ROWS)
  .flat()
  .flatMap((row) => {
    // A built-in loss row has no column (e): it is shaded on the form.
    const lossRow = SECTION_B_ROWS.built_in_loss.includes(row);
    const columns = lossRow ? ["a", "b", "c", "d"] : ["a", "b", "c", "d", "e"];
    return columns.map((column) => `1.part3_section_b.row_${row}_col_${column}`);
  });

const SECTION_C_ROW_FIELDS = numbers(SECTION_C_ROW_COUNT).flatMap((row) =>
  ["a", "b", "c", "d", "e", "f"].map((column) => `1.part3_section_c.row_${row}_col_${column}`),
);

export const SUPPLEMENTAL_FIELDS = numbers(SUPPLEMENTAL_ROW_COUNT).map(
  (row) => `2.part3.supplemental_row_${row}`,
);

export const CONTENT_FIELDS = [
  ...pair("0.part1.1_specified_10pct_not_cfc"),
  "0.part1.3a_partnership_name",
  "0.part1.3a_partnership_ein",
  ...pair("0.part1.3b_partner_pro_rata_gain"),
  ...pair("0.part1.3c_disposing_entire_interest"),
  ...pair("0.part1.3d_disposing_traded_lp_interest"),
  "0.part2.4_transferee_name",
  "0.part2.5a_identifying_number",
  "0.part2.5b_reference_id_number",
  "0.part2.6_transferee_address",
  "0.part2.7_country_code",
  "0.part2.8_foreign_law_characterization",
  ...pair("0.part1.9_transferee_is_cfc"),
  "1.part3_section_a.cash_col_a",
  "1.part3_section_a.cash_col_c",
  ...pair("1.part3_section_a.10_cash_only_property"),
  ...SECTION_B_ROW_FIELDS,
  "1.part3_section_b.total_col_c",
  "1.part3_section_b.total_col_d",
  "1.part3_section_b.total_col_e",
  ...pair("1.part3_section_b.11_gain_recognition_agreement"),
  ...pair("1.part3_section_b.12a_foreign_branch_assets"),
  ...pair("1.part3_section_b.12b_domestic_corp_branch_transfer"),
  ...pair("1.part3_section_b.13_property_367d4"),
  ...SECTION_C_ROW_FIELDS,
  "1.part3_section_c.total_col_d",
  "1.part3_section_c.total_col_e",
  "1.part3_section_c.total_col_f",
  ...pair("2.part3.14a_intangible_over_20_years"),
  ...pair("2.part3.14b_indefinite_useful_life"),
  ...pair("2.part3.14c_chose_20_year_period"),
  "2.part3.14d_income_beyond_20_years",
  ...pair("2.part3.15_platform_contribution"),
  ...SUPPLEMENTAL_FIELDS,
  "2.part4.16a_interest_before",
  "2.part4.16b_interest_after",
  "2.part4.17_nonrecognition_type",
  ...pair("2.part4.18a_gain_904f3"),
  ...pair("2.part4.18b_gain_904f5f"),
  ...pair("2.part4.18c_recapture_1503d"),
  ...pair("2.part4.18d_exchange_gain_987"),
  ...pair("2.part4.19_entity_classification_change"),
  ...pair("2.part4.20a_367e2_distribution"),
  ...pair("2.part4.21_355_distribution_cfc"),
];
