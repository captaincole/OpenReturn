/*
 * Part II, Sections A and B, completed by a Category 3 filer
 * (irs-5471-inst-2025::sec::schedule-o::b01): the shareholders filing this
 * schedule with their latest U.S. income tax return, and the U.S. persons
 * who are officers or directors of the corporation.
 */

import type { ScheduleOOfficerOrDirector, ScheduleOShareholderFiling } from "../../facts/index.js";
import { usDate } from "../5471/printed.js";
import { tableBindings, type Bindings, type Table } from "./copy.js";
import { SECTION_ROWS } from "./lines.js";
import { nameAddressAndNumber, printedPerson } from "./people.js";

/* Column (b)(3): "If the shareholder's latest tax return was filed electronically, enter 'e-filed'" (::part-ii-2::b01). */
export const E_FILED = "e-filed";

const SECTION_A: Table<ScheduleOShareholderFiling> = {
  part: "partII",
  rowsOf: (answers) => answers.shareholdersFiling,
  printed: SECTION_ROWS,
  what: "shareholders in Section A",
};

/* The Part II Note's list of shareholders who became U.S. persons is an attachment (requiredAttachments.ts). */
export const sectionABindings: Bindings = tableBindings(SECTION_A, {
  "0.part2_section_a.row_#_col_a": (entry, copy, info) =>
    nameAddressAndNumber(printedPerson(entry.shareholder, copy, info)),
  "0.part2_section_a.row_#_col_b_1": (entry) => entry.latestReturnForm,
  "0.part2_section_a.row_#_col_b_2": (entry) => usDate(entry.latestReturnFiledOn),
  "0.part2_section_a.row_#_col_b_3": (entry) =>
    entry.latestReturnEFiled ? E_FILED : entry.latestReturnServiceCenter,
  "0.part2_section_a.row_#_col_c": (entry) => usDate(entry.lastSection6046ReturnOn),
});

const SECTION_B: Table<ScheduleOOfficerOrDirector> = {
  part: "partII",
  rowsOf: (answers) => answers.officersAndDirectors,
  printed: SECTION_ROWS,
  what: "officers and directors in Section B",
};

const checked = (box: boolean | undefined) => (box === true ? true : undefined);

export const sectionBBindings: Bindings = tableBindings(SECTION_B, {
  "0.part2_section_b.row_#_col_a": (entry, copy, info) =>
    printedPerson(entry.person, copy, info).name,
  "0.part2_section_b.row_#_col_b": (entry, copy, info) =>
    printedPerson(entry.person, copy, info).address,
  "0.part2_section_b.row_#_col_c": (entry, copy, info) =>
    printedPerson(entry.person, copy, info).identifyingNumber,
  "0.part2_section_b.row_#_col_d_officer": (entry) => checked(entry.officer),
  "0.part2_section_b.row_#_col_d_director": (entry) => checked(entry.director),
});
