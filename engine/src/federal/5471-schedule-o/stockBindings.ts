/*
 * Part II, Sections C and D: the acquisitions and dispositions of the
 * corporation's stock. Section C "is completed by shareholders who are
 * completing Schedule O because they have acquired sufficient stock ... If
 * the shareholder acquired the stock in more than one transaction, use a
 * separate line to report each transaction"
 * (irs-5471-inst-2025::sec::section-c-acquisition-of-stock::b01). Section D
 * "must be completed by shareholders who dispose of their interest (in whole
 * or in part)" (::section-d-disposition-of-stock::b01). A Section C row is
 * split across the two pages: columns (a) to (e) on page 1, (f) and (g) on
 * page 2.
 */

import type {
  ScheduleOShares,
  ScheduleOStockAcquisition,
  ScheduleOStockDisposition,
} from "../../facts/index.js";
import { formatDollars } from "../../money.js";
import { usDate } from "../5471/printed.js";
import { tableBindings, type Bindings, type RowPick, type Table } from "./copy.js";
import { SECTION_ROWS, wholeDollars, wholeShares } from "./lines.js";
import { printedPerson } from "./people.js";
import type { Form5471ScheduleO } from "./types.js";

type StockRow = ScheduleOStockAcquisition | ScheduleOStockDisposition;

/* Columns (a) to (e), the same in both sections; the field ids differ by section and page. */
function sharedColumns<Row extends StockRow>(prefix: string): Record<string, RowPick<Row>> {
  const shares = (pick: (shares: ScheduleOShares) => number | undefined): RowPick<Row> => {
    return (entry) => wholeShares(pick(entry.shares));
  };
  return {
    [`${prefix}_col_a`]: (entry, copy, info) => printedPerson(entry.shareholder, copy, info).name,
    [`${prefix}_col_b`]: (entry) => entry.stockClass,
    [`${prefix}_col_c`]: (entry) => usDate(entry.date),
    [`${prefix}_col_d`]: (entry) => entry.method,
    // Column (e)(2) "indirectly (within the meaning of section 958(a)(2))"; (e)(3) "constructively owned (within the meaning of section 958(b))".
    [`${prefix}_col_e_1`]: shares((counts) => counts.direct),
    [`${prefix}_col_e_2`]: shares((counts) => counts.indirect),
    [`${prefix}_col_e_3`]: shares((counts) => counts.constructive),
  };
}

const SECTION_C: Table<ScheduleOStockAcquisition> = {
  part: "partII",
  rowsOf: (answers) => answers.acquisitions,
  printed: SECTION_ROWS,
  what: "acquisitions in Section C",
};

export const sectionCBindings: Bindings = tableBindings(SECTION_C, {
  ...sharedColumns<ScheduleOStockAcquisition>("0.part2_section_c.row_#"),
  "1.part2_section_c.row_#_col_f": (entry) =>
    wholeDollars(entry.amountPaid, entry.currency, entry.date),
  "1.part2_section_c.row_#_col_g": (entry) => entry.acquiredFrom,
});

const SECTION_D: Table<ScheduleOStockDisposition> = {
  part: "partII",
  rowsOf: (answers) => answers.dispositions,
  printed: SECTION_ROWS,
  what: "dispositions in Section D",
};

/*
 * The example: Alex gives 5,000 shares to his child and "Enters '-0-' in
 * column (f) because the disposition was by gift"
 * (::section-d-disposition-of-stock::b02).
 */
export const sectionDBindings: Bindings = tableBindings(SECTION_D, {
  ...sharedColumns<ScheduleOStockDisposition>("1.part2_section_d.row_#"),
  "1.part2_section_d.row_#_col_f": (entry) =>
    wholeDollars(entry.amountReceived, entry.currency, entry.date),
  "1.part2_section_d.row_#_col_g": (entry) => entry.disposedTo,
});

/* Column (f) of both sections prints a zero as the gift example does: "-0-". */
export const ZERO_AMOUNT = "-0-";

const zeroAsDash = (value: number) => (value === 0 ? ZERO_AMOUNT : formatDollars(value));

export const amountFormatters = {
  "1.part2_section_c.row_1_col_f": zeroAsDash,
  "1.part2_section_c.row_2_col_f": zeroAsDash,
  "1.part2_section_c.row_3_col_f": zeroAsDash,
  "1.part2_section_d.row_1_col_f": zeroAsDash,
  "1.part2_section_d.row_2_col_f": zeroAsDash,
  "1.part2_section_d.row_3_col_f": zeroAsDash,
} satisfies Partial<Record<keyof Form5471ScheduleO, (value: number) => string>>;
