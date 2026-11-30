/* Drafted by the write-binding-rules skill. Mark hand edits with // MANUAL EDIT:. */

import { defineForm, type BindingFn, type FormatterFn } from "../../defineForm.js";
import { formatDollars } from "../../money.js";
import { unsupported, type Unsupported } from "../../types.js";
import { SSN } from "../../values.js";
import { namesOnReturn } from "../returnNames.js";
import type {
  Form8992ScheduleAFigures,
  Form8992ScheduleAFilingInfo,
  Form8992ScheduleAListedRow,
  Form8992ScheduleAListing,
} from "./filingInfo.js";
import { shareholderIdentifyingNumber, shareholderName } from "./header.js";
import { ratioText, ROWS_PER_PAGE, STATED_COLUMNS, type PrintedTotals } from "./lines.js";
import type { Form8992ScheduleA } from "./types.js";

/*
 * MANUAL EDIT: every field. Page 1 (catalog page 0) prints CFCs 1 to 10 and
 * line 1, the totals of every CFC; page 2, the continuation sheet, prints ten
 * more CFCs and the totals of its own rows ("Totals of columns (c) through (l)
 * should be included on line 1 Totals on page 1", the face). spec.ts adds a
 * page 2 copy for each ten CFCs past the twentieth. The amounts are in
 * lines.ts and schedule.ts. While a row waits for its shares, the header and
 * columns (a) to (d) print what is known (resolveInfo.ts); the other columns
 * and line 1 wait.
 */

type Bindings = Partial<{
  [K in keyof Form8992ScheduleA]: BindingFn<Form8992ScheduleA, Form8992ScheduleAFilingInfo, K>;
}>;
type Formatters = Partial<{
  [K in keyof Form8992ScheduleA]: FormatterFn<Form8992ScheduleA[K]>;
}>;
type Value = string | number | undefined | Unsupported;
type Fn = (form: unknown, info: Form8992ScheduleAFilingInfo) => Value;

const PAGES = [0, 1] as const;
const PAREN_COLUMNS = ["d", "f", "h"] as const;

/* The schedule's figures, or the gap that makes every line unsupported. */
const figured =
  (pick: (figures: Form8992ScheduleAFigures, info: Form8992ScheduleAFilingInfo) => Value): Fn =>
  (_, info) => {
    if (info.form8992ScheduleAGap !== undefined) return unsupported(info.form8992ScheduleAGap);
    return info.form8992ScheduleA === undefined ? undefined : pick(info.form8992ScheduleA, info);
  };

/* The header and the rows: the figures, or while the schedule waits, what is known of them. */
const listed =
  (pick: (listing: Form8992ScheduleAListing, info: Form8992ScheduleAFilingInfo) => Value): Fn =>
  (_, info) => {
    if (info.form8992ScheduleAGap !== undefined) return unsupported(info.form8992ScheduleAGap);
    const listing = info.form8992ScheduleA ?? info.form8992ScheduleAWaiting;
    return listing === undefined ? undefined : pick(listing, info);
  };

/* The first row of a page: page 1 holds rows 1–10; copy k's page 2 the ten after 10 + 10k. */
const pageStart = (page: number, info: Form8992ScheduleAFilingInfo) =>
  page === 0 ? 0 : ROWS_PER_PAGE * (1 + (info.form8992ScheduleACopyIndex ?? 0));

/* A continuation sheet prints only with a row on it ("Use only if you need additional space"). */
const pageInUse = (
  listing: Form8992ScheduleAListing,
  info: Form8992ScheduleAFilingInfo,
  page: number,
) => page === 0 || listing.rows.length > pageStart(page, info);

/*
 * Item A: "The identifying number of an individual is the individual's social
 * security number" (item-a-identifying-number::b01), the first SSN of the return.
 * The shareholder's name and item B are shared with Form 8992 (header.ts).
 */
function headerFields(page: number): Record<string, Fn> {
  const header = (
    pick: (listing: Form8992ScheduleAListing, info: Form8992ScheduleAFilingInfo) => Value,
  ): Fn =>
    listed((listing, info) => (pageInUse(listing, info, page) ? pick(listing, info) : undefined));
  return {
    [`${page}.header.name_person_filing`]: header((_, info) => namesOnReturn(info)),
    [`${page}.header.a_identifying_number`]: header((_, info) => info.taxpayerSSN),
    [`${page}.header.name_us_shareholder`]: header((figures, info) =>
      shareholderName(info, figures.shareholder),
    ),
    [`${page}.header.b_identifying_number`]: header((figures, info) =>
      shareholderIdentifyingNumber(info, figures.shareholder),
    ),
  };
}

/* Columns (a) to (l) of one row (schedule-a::b02 to ::b05). */
function rowFields(page: number, slot: number): Record<string, Fn> {
  const id = (column: string) => `${page}.line.row_${slot + 1}_col_${column}`;
  const of = (pick: (row: Form8992ScheduleAListedRow) => Value): Fn =>
    listed((listing, info) => {
      const row = listing.rows[pageStart(page, info) + slot];
      return row === undefined ? undefined : pick(row);
    });
  const fields: Record<string, Fn> = {
    [id("a")]: of((row) => row.name),
    [id("b")]: of((row) => row.identifier),
    [id("k")]: of((row) =>
      row.allocationRatio === undefined ? undefined : ratioText(row.allocationRatio),
    ),
    [id("l")]: of((row) => row.allocatedInclusion),
  };
  for (const column of STATED_COLUMNS) fields[id(column)] = of((row) => row.amounts[column]);
  return fields;
}

/* Line 1: page 1 holds every CFC's totals (line-1::b01); a continuation sheet its own rows'. */
function totalsFields(page: number): Record<string, Fn> {
  const id = (column: string) => `${page}.line.total_col_${column}`;
  const of = (pick: (totals: PrintedTotals) => Value): Fn =>
    figured((figures, info) => {
      if (!pageInUse(figures, info, page)) return undefined;
      const totals =
        page === 0 ? figures.totals : figures.sheetTotals[info.form8992ScheduleACopyIndex ?? 0];
      return totals === undefined ? undefined : pick(totals);
    });
  const fields: Record<string, Fn> = {
    [id("k")]: of((totals) =>
      totals.allocationRatio === undefined ? undefined : ratioText(totals.allocationRatio),
    ),
    [id("l")]: of((totals) => totals.allocatedInclusion),
  };
  for (const column of STATED_COLUMNS) fields[id(column)] = of((totals) => totals.amounts[column]);
  return fields;
}

function allFields(): Record<string, Fn> {
  const fields: Record<string, Fn> = {};
  for (const page of PAGES) {
    Object.assign(fields, headerFields(page), totalsFields(page));
    for (let slot = 0; slot < ROWS_PER_PAGE; slot++) Object.assign(fields, rowFields(page, slot));
  }
  return fields;
}

const formatSsn = (value: unknown): string => SSN.format(value as Parameters<typeof SSN.format>[0]);

/* A box that ends in the form's printed ")": a trailing space keeps the last digit clear of it. */
const beforeClosingParenthesis = (value: unknown): string => `${formatDollars(value as number)} `;

function formatters(): Record<string, (value: unknown) => string> {
  const out: Record<string, (value: unknown) => string> = {};
  for (const page of PAGES) {
    out[`${page}.header.a_identifying_number`] = formatSsn;
    out[`${page}.header.b_identifying_number`] = formatSsn;
    for (const column of PAREN_COLUMNS) {
      out[`${page}.line.total_col_${column}`] = beforeClosingParenthesis;
      for (let slot = 0; slot < ROWS_PER_PAGE; slot++) {
        out[`${page}.line.row_${slot + 1}_col_${column}`] = beforeClosingParenthesis;
      }
    }
  }
  return out;
}

export function register(): void {
  defineForm<Form8992ScheduleA, Form8992ScheduleAFilingInfo>("form-8992-schedule-a", {
    // The fields are built in loops, so the record's keys are strings.
    bindings: allFields() as Bindings,
    formatters: formatters() as Formatters,
  });
}
