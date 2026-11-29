/*
 * The lines of each schedule, laid out as the catalog's short field ids. Each
 * table is data (its prefix, its row names, its columns); one function lays
 * out every table.
 */

import type { Form1118CategoryValue, Form1118FilerValue } from "../../facts/index.js";
import { ROW_LETTERS, type Cell, type Row } from "./lines.js";

export type Cells = Record<string, Cell>;

/* Lines A to C of a table whose fields read `<prefix>.<letter>_col_<column>`, and its totals line. */
export function letteredCells(prefix: string, lines: readonly Row[], totals: Row): Cells {
  const cells: Cells = {};
  lines.forEach((line, index) => {
    for (const [column, value] of Object.entries(line)) {
      cells[`${prefix}.${ROW_LETTERS[index]}_col_${column}`] = value;
    }
  });
  for (const [column, value] of Object.entries(totals))
    cells[`${prefix}.total_col_${column}`] = value;
  return cells;
}

/* Numbered lines of a table whose fields read `<prefix>.row_<n>_col_<column>`, and its totals. */
export function numberedCells(prefix: string, lines: readonly Row[], totals: Row = {}): Cells {
  const cells: Cells = {};
  lines.forEach((line, index) => {
    for (const [column, value] of Object.entries(line)) {
      cells[`${prefix}.row_${index + 1}_col_${column}`] = value;
    }
  });
  for (const [column, value] of Object.entries(totals)) {
    const name = column.startsWith("cols_") ? `total_${column}` : `total_col_${column}`;
    cells[`${prefix}.${name}`] = value;
  }
  return cells;
}

/* Lines keyed by their line number, each with its own field id. */
export function namedCells(ids: Readonly<Record<string, string>>, lines: Row): Cells {
  const cells: Cells = {};
  for (const [line, fieldId] of Object.entries(ids)) cells[fieldId] = lines[line];
  return cells;
}

export const PART_II_IDS: Readonly<Record<string, string>> = {
  "1a": "1.sched_b_part2.1a_total_foreign_taxes",
  "1b": "1.sched_b_part2.1b_suspended_section_909_taxes",
  "2": "1.sched_b_part2.2_total_taxes_deemed_paid",
  "3": "1.sched_b_part2.3_reductions_of_taxes",
  "4": "1.sched_b_part2.4_taxes_reclassified_high_tax",
  "5": "1.sched_b_part2.5_carryover_of_foreign_taxes",
  "6": "1.sched_b_part2.6_total_foreign_taxes",
  "7": "1.sched_b_part2.7_schedule_j_or_a_income",
  "8a": "1.sched_b_part2.8a_total_taxable_income",
  "8b": "1.sched_b_part2.8b_adjustments_to_8a",
  "8c": "1.sched_b_part2.8c_line_8a_minus_8b",
  "9": "1.sched_b_part2.9_fraction_line_7_by_8c",
  "10": "1.sched_b_part2.10_total_us_tax_liability",
  "11": "1.sched_b_part2.11_line_9_times_10",
  "12": "1.sched_b_part2.12_increase_in_limitation",
  "13": "1.sched_b_part2.13_credit_limitation",
  "14": "1.sched_b_part2.14_separate_foreign_tax_credit",
};

export const PART_III_IDS: Readonly<Record<string, string>> = {
  "1": "2.sched_b_part3.1_credit_951a_category_income",
  "2": "2.sched_b_part3.2_credit_foreign_branch_income",
  "3": "2.sched_b_part3.3_credit_passive_income",
  "4": "2.sched_b_part3.4_credit_general_income",
  "5": "2.sched_b_part3.5_credit_901j_income",
  "6": "2.sched_b_part3.6_credit_treaty_resourced_income",
  "7": "2.sched_b_part3.7_total_credits",
  "8": "2.sched_b_part3.8_smaller_of_part2_line10_or_part3_line7",
  "9": "2.sched_b_part3.9_boycott_reduction",
  "10": "2.sched_b_part3.10_total_foreign_tax_credit",
};

export const SCHEDULE_G_IDS: Readonly<Record<string, string>> = {
  A: "6.sched_g_part1.a_reduction_901e",
  B: "6.sched_g_part1.b_foreign_oil_gas_taxes",
  C: "6.sched_g_part1.c_boycott_reduction",
  D: "6.sched_g_part1.d_section_6038c_penalty",
  E: "6.sched_g_part1.e_section_909_suspended",
  F: "6.sched_g_part1.f_section_965g_disallowed",
  G: "6.sched_g_part1.g_section_245a_disallowed",
  H: "6.sched_g_part1.h_section_960d4_disallowed",
  I: "6.sched_g_part1.i_other_reductions",
  total: "6.sched_g_part1.total_reductions",
  J: "6.sched_g_part2.j_disqualified_901m",
  K: "6.sched_g_part2.k_disqualified_901jkl",
};

/* "MM/DD" and "YY" of a "YYYY-MM-DD" date. */
const monthDay = (date: string) => `${date.slice(5, 7)}/${date.slice(8, 10)}`;
const twoDigitYear = (date: string) => date.slice(2, 4);
const CALENDAR_YEAR = "25";

/*
 * The header: the tax year, the name and number, and lines a to c. "If you
 * enter code '901j' or one of the 'RBT' codes in item a, also complete item b
 * or item c" (irs-1118-inst-2025::sec::code-category-of-income::b01).
 */
export function headerCells(filer: Form1118FilerValue, category: Form1118CategoryValue): Cells {
  const fiscal = filer.fiscalYear;
  return {
    "0.header.tax_year_start_20_year": fiscal === undefined ? CALENDAR_YEAR : undefined,
    "0.header.tax_year_beginning_date": fiscal && monthDay(fiscal.beginning),
    "0.header.tax_year_beginning_20_year": fiscal && twoDigitYear(fiscal.beginning),
    "0.header.tax_year_ending_date": fiscal && monthDay(fiscal.ending),
    "0.header.tax_year_ending_20_year": fiscal && twoDigitYear(fiscal.ending),
    "0.header.corporation_name": filer.name.trim(),
    "0.header.ein": filer.identifyingNumber.trim(),
    "0.header.a_separate_category_code": category.code,
    "0.header.b_sanctioned_country_code": category.code === "901j" ? category.country : undefined,
    "0.header.c_treaty_country_code": category.code.startsWith("RBT")
      ? category.country
      : undefined,
  };
}
