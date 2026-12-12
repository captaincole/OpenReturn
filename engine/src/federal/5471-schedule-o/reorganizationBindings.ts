/*
 * Part II, Sections E and F: the transfers to the corporation in its
 * organization or reorganization, and item (b) of Section F, the date of an
 * earlier reorganization. Items (a) and (c) of Section F are attachments
 * with no entry space (irs-5471-scho-face-2025::sec::face-part-ii::b03):
 * the return lists them (requiredAttachments.ts). A Section E row is split
 * in two tables: columns (a) to (c) above, (d) and (e) below.
 */

import type { ScheduleOTransfer } from "../../facts/index.js";
import { roundDollars } from "../../money.js";
import { usDate } from "../5471/printed.js";
import { fromCopy, tableBindings, type Bindings, type Table } from "./copy.js";
import { reorganizationDateToList, SECTION_ROWS, wholeDollars } from "./lines.js";

const SECTION_E: Table<ScheduleOTransfer> = {
  part: "partII",
  rowsOf: (answers) => answers.transfers,
  printed: SECTION_ROWS,
  what: "transfers in Section E",
};

export const sectionEBindings: Bindings = tableBindings(SECTION_E, {
  "1.part2_section_e.row_#_col_a": (entry) => entry.transferor,
  "1.part2_section_e.row_#_col_b": (entry) => entry.transferorIdentifyingNumber,
  "1.part2_section_e.row_#_col_c": (entry) => usDate(entry.date),
  "1.part2_section_e.row_#_col_d_1": (entry) => entry.assetsDescription,
  "1.part2_section_e.row_#_col_d_2": (entry) =>
    wholeDollars(entry.fairMarketValue, entry.currency, entry.date),
  // Column (d)(3): "Adjusted basis (if transferor was U.S. person)": a U.S. person's basis is in dollars.
  "1.part2_section_e.row_#_col_d_3": (entry) => roundDollars(entry.adjustedBasis),
  "1.part2_section_e.row_#_col_e": (entry) => entry.consideration,
});

/*
 * Section F item (b) (lines.ts reorganizationDateToList); blank while Section E
 * waits. Items (a) and (c) are statements to attach, with no entry space
 * (requiredAttachments.ts).
 */
export const sectionFBindings: Bindings = {
  "1.part2_section_f.b_reorganization_date": fromCopy((copy) => {
    const answers = copy.answers;
    if (!copy.partII || answers === undefined) return undefined;
    if (answers.transfers === undefined) return undefined;
    const sectionEDates = answers.transfers.map((transfer) => transfer.date);
    const date = reorganizationDateToList(
      answers.reorganizationDates ?? [],
      sectionEDates,
      copy.corporation.fact.periodEnding,
    );
    return usDate(date);
  }),
};
