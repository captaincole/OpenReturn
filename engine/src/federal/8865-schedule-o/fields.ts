/*
 * Schedule O's fields below the header, by what fills them. The ids follow
 * catalog.json; a unit test checks that the header and this list hold every
 * catalog field once.
 */

import { PART_I_ROWS, PART_II_ROW_COUNT } from "./lines.js";
import { SUPPLEMENTAL_LINE_COUNT } from "./supplemental.js";

const pair = (prefix: string) => [`${prefix}_yes`, `${prefix}_no`];

const numbers = (count: number) => Array.from({ length: count }, (_, index) => index + 1);

export const HEADER_FIELDS = [
  "0.header.name_of_transferor",
  "0.header.filer_identifying_number",
  "0.header.name_of_foreign_partnership",
  "0.header.partnership_ein",
  "0.header.reference_id_number",
];

/* The cash row has columns (a) and (c) only: the others are shaded (irs-8865-scho-face-2025::sec::face-part-i::b01). */
const PART_I_ROW_FIELDS = Object.entries(PART_I_ROWS).flatMap(([kind, rows]) =>
  rows.flatMap((row) =>
    (kind === "cash" ? ["a", "c"] : ["a", "b", "c", "d", "e", "f", "g"]).map(
      (column) => `0.part1.row_${row}_col_${column}`,
    ),
  ),
);

const PART_II_ROW_FIELDS = numbers(PART_II_ROW_COUNT).flatMap((row) =>
  ["a", "b", "c", "d", "e", "f", "g", "h"].map((column) => `0.part2.row_${row}_col_${column}`),
);

export const CONTENT_FIELDS = [
  ...pair("0.header.1a_section_721c_partnership"),
  ...pair("0.header.1b_gain_deferral_method"),
  ...pair("0.header.2_platform_contribution"),
  ...PART_I_ROW_FIELDS,
  "0.part1.total_col_c",
  "0.part1.total_col_d",
  "0.part1.total_col_g",
  "0.part1.3a_percent_before_transfer",
  "0.part1.3b_percent_after_transfer",
  ...numbers(SUPPLEMENTAL_LINE_COUNT).map((line) => `0.part1.supplemental_info_line_${line}`),
  ...PART_II_ROW_FIELDS,
  ...pair("0.part3.904f3_gain_recognition"),
];
