/*
 * The Schedule E copy being printed and the helpers its bindings share. While
 * the corporation's Schedule E fact is missing, the header prints and every
 * line is blank; the fact key is in the form's missingInputs (resolveInfo.ts).
 */

import type { BindingFn } from "../../defineForm.js";
import { isIsoDate } from "../../facts/index.js";
import { unsupported, type Unsupported } from "../../types.js";
import { printedCell, type Cell } from "./cells.js";
import type { ScheduleECopy } from "./copies.js";
import type { ScheduleEFigures } from "./figures.js";
import type { Form5471ScheduleEFilingInfo } from "./filingInfo.js";
import type { Form5471ScheduleE } from "./types.js";

export type Fn = BindingFn<Form5471ScheduleE, Form5471ScheduleEFilingInfo, keyof Form5471ScheduleE>;
/* A part's bindings by field key; bindings.ts types the whole set once for defineForm. */
export type Bindings = Record<string, Fn>;
export type FormBindings = Partial<{
  [K in keyof Form5471ScheduleE]: BindingFn<Form5471ScheduleE, Form5471ScheduleEFilingInfo, K>;
}>;

export function copyOf(info: Form5471ScheduleEFilingInfo): ScheduleECopy | undefined {
  return info.form5471ScheduleE?.copies[info.form5471ScheduleECopyIndex ?? 0];
}

/* A field of the copy: blank with no copy. */
export const fromCopy =
  (pick: (copy: ScheduleECopy, info: Form5471ScheduleEFilingInfo) => unknown): Fn =>
  (_, info) => {
    const copy = copyOf(info);
    return copy === undefined ? undefined : (pick(copy, info) as never);
  };

/* A field of the figured lines: blank while the fact is missing. */
export const fromFigures = (
  pick: (figures: ScheduleEFigures, copy: ScheduleECopy) => unknown,
): Fn => fromCopy((copy) => (copy.figures === undefined ? undefined : pick(copy.figures, copy)));

/* An amount box. */
export const cellOf = (cell: Cell) => printedCell(cell);

/* A checkbox that is checked or blank. */
export const checked = (answer: boolean | undefined) => (answer === true ? true : undefined);

/*
 * A table with more rows than the form prints: "complete all entry spaces in
 * the section and attach the remaining information on additional sheets"
 * (irs-5471-inst-2025::sec::specific-instructions::b01). The engine writes no
 * sheets, so each box of the last printed row names the gap; the totals
 * still add every row.
 */
export function overflowGap(what: string, count: number, printed: number): Unsupported {
  return unsupported(
    `${count} ${what} do not fit the ${printed} rows the form prints; the rest go on an attached sheet, which the engine does not write.`,
  );
}

/* A row of a printed table: the row's value, the gap on the last row when rows overflow, blank past the end. */
export function tableRow<T>(
  rows: readonly T[],
  index: number,
  printed: number,
  what: string,
  pick: (row: T) => unknown,
): unknown {
  if (index === printed - 1 && rows.length > printed) {
    return overflowGap(what, rows.length, printed);
  }
  const row = rows[index];
  return row === undefined ? undefined : pick(row);
}

/* A Part I or III date, "Year/Month/Day" (form face): 2025/12/31. */
export function yearMonthDay(isoDate: string | undefined): string | undefined {
  if (!isIsoDate(isoDate)) return undefined;
  const [year, month, day] = isoDate.split("-");
  return `${year}/${month}/${day}`;
}
