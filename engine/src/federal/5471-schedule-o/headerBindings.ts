/*
 * The header and Part I. The header names the filer and the corporation of
 * this copy, from Form 5471's own fact: "Use the reference ID number shown on
 * Form 5471, page 1, item 1b(2)" (irs-5471-inst-2025::sec::schedule-o::b01).
 * Part I is completed by a Category 2 filer, a U.S. officer or director of a
 * corporation in which a U.S. person acquired 10% or more of the stock, or an
 * additional 10% or more (::category-2-filer::b01, ::part-i-2::b01).
 */

import type { ScheduleOOfficerReport } from "../../facts/index.js";
import { filerName, filerSsn, usDate } from "../5471/printed.js";
import { fromCopy, tableBindings, type Bindings, type Table } from "./copy.js";
import { PART_I_ROWS } from "./lines.js";
import { printedPerson } from "./people.js";

export const headerBindings: Bindings = {
  // "The name of the person filing Form 5471 is generally the name of the U.S. person described in the applicable category" (::schedule-o::b01).
  "0.header.filer_name": fromCopy((copy, info) => filerName(copy.corporation, info)),
  "0.header.filer_identifying_number": fromCopy((copy, info) => filerSsn(copy.corporation, info)),
  "0.header.foreign_corporation_name": fromCopy((copy) => copy.corporation.fact.name),
  "0.header.foreign_corporation_ein": fromCopy((copy) => copy.corporation.fact.ein),
  "0.header.reference_id_number": fromCopy((copy) => copy.corporation.fact.referenceId),
};

const PART_I: Table<ScheduleOOfficerReport> = {
  part: "partI",
  rowsOf: (answers) => answers.officerReports,
  printed: PART_I_ROWS,
  what: "shareholders in Part I",
};

/*
 * Column (d): "the date the shareholder first acquired 10% or more (in value
 * or voting power)"; column (e): "the date the shareholder acquired (whether
 * in one or more transactions) an additional 10% or more" (::part-i-2::b01).
 */
export const partIBindings: Bindings = tableBindings(PART_I, {
  "0.part1.row_#_col_a": (entry, copy, info) => printedPerson(entry.shareholder, copy, info).name,
  "0.part1.row_#_col_b": (entry, copy, info) =>
    printedPerson(entry.shareholder, copy, info).address,
  "0.part1.row_#_col_c": (entry, copy, info) =>
    printedPerson(entry.shareholder, copy, info).identifyingNumber,
  "0.part1.row_#_col_d": (entry) => usDate(entry.originalAcquisitionDate),
  "0.part1.row_#_col_e": (entry) => usDate(entry.additionalAcquisitionDate),
});
