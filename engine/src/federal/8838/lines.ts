/*
 * What Form 8838 prints where. The form has no money: line 1 holds two dates
 * and item 5 the stated transfer (facts/kinds/gainRecognitionAgreement.ts).
 * This file figures line 1's dates and lays the text of items 5b and 5c out
 * over the form's rows.
 */

/* The return the form is attached to: "for the tax year the transfer is made" (irs-8838-form-2025::sec::how-to-file::b01). */
export const RETURN_TAX_YEAR = 2025;

/*
 * Line 1, a transfer under section 367(a): "A U.S. transferor must agree to
 * extend the statute on transfers described in section 367(a) for at least 8
 * tax years following the tax year of the transfer" (line-1::b01).
 */
export const EXTENSION_TAX_YEARS = 8;

/* A Form 1040 filer's tax year is the calendar year: it ends on December 31. */
const TAX_YEAR_END = { month: 12, day: 31 };

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

/* A date as line 1's three boxes print it: "December", "31", "2033". */
export interface PrintedDate {
  month: string;
  day: string;
  year: string;
}

interface CalendarDate {
  year: number;
  month: number;
  day: number;
}

/* A YYYY-MM-DD date (the fact kind checks the shape). */
function calendarDateOf(isoDate: string): CalendarDate {
  const [year, month, day] = isoDate.split("-").map(Number);
  return { year, month, day };
}

const printed = (date: CalendarDate): PrintedDate => ({
  month: MONTH_NAMES[date.month - 1],
  day: String(date.day),
  year: String(date.year),
});

function isBefore(date: CalendarDate, other: CalendarDate): boolean {
  if (date.year !== other.year) return date.year < other.year;
  if (date.month !== other.month) return date.month < other.month;
  return date.day < other.day;
}

/* The end of the tax year of the transfer: "for the tax year ended" on line 1 (face-page-1::b01). */
export function taxYearEndedOf(transferDate: string): CalendarDate {
  return { year: calendarDateOf(transferDate).year, ...TAX_YEAR_END };
}

/* The earliest expiration date: the close of the eighth tax year after the tax year of the transfer. */
export function minimumExpirationOf(transferDate: string): CalendarDate {
  return { year: calendarDateOf(transferDate).year + EXTENSION_TAX_YEARS, ...TAX_YEAR_END };
}

/*
 * Line 1: the dates, or why the engine cannot print them. A transfer in
 * another year than the return's is a new or successor agreement (Regulations
 * section 1.367(a)-8(f)(2), (k)), which the engine does not handle. A stated
 * expiration date before the minimum would not meet the instructions; the tax
 * year ended still prints, because it comes from the transfer alone.
 */
export type Line1 =
  | { kind: "dates"; taxYearEnded: PrintedDate; expiration: PrintedDate }
  | { kind: "other_year"; transferYear: number }
  | { kind: "before_minimum"; taxYearEnded: PrintedDate; minimum: PrintedDate };

/*
 * DECISION (2026-11-28, by the author, 8838-1): the expiration date on line 1
 * is the minimum the texts allow, unless the taxpayer states a later one. The
 * instructions: "for at least 8 tax years following the tax year of the
 * transfer" (irs-8838-form-2025::sec::line-1::b01). The regulation: "through
 * the close of the eighth full taxable year following the taxable year during
 * which the initial transfer occurs" (cfr-26-2025::sec::s1.367(a)-8::f-1).
 * "At least" allows any later date; the engine takes the date both texts name
 * as the least, so the same transfer always prints the same date.
 */
export function line1Of(transferDate: string, agreedExpirationDate?: string): Line1 {
  const transferYear = calendarDateOf(transferDate).year;
  if (transferYear !== RETURN_TAX_YEAR) return { kind: "other_year", transferYear };
  const minimum = minimumExpirationOf(transferDate);
  const agreed =
    agreedExpirationDate === undefined ? minimum : calendarDateOf(agreedExpirationDate);
  const taxYearEnded = printed(taxYearEndedOf(transferDate));
  if (isBefore(agreed, minimum)) {
    return { kind: "before_minimum", taxYearEnded, minimum: printed(minimum) };
  }
  return { kind: "dates", taxYearEnded, expiration: printed(agreed) };
}

/* Item 5a: the date as MM/DD/YYYY. */
export function transferDateText(transferDate: string): string {
  const [year, month, day] = transferDate.split("-");
  return `${month}/${day}/${year}`;
}

/* Item 5c: the transferee's name, then its identifying number "if any" (face-page-1::b03). */
export function transfereeText(name: string, identifyingNumber?: string): string {
  return identifyingNumber === undefined ? name : `${name}, ${identifyingNumber}`;
}

/*
 * Characters that fit on a row at the form's 8-point font, for each row of an
 * item: the first row starts after the item's printed words (item 5b: a
 * 353-point box; item 5c: 310 points); the other rows run the full width (511
 * points). The counts leave room for capitals.
 */
export const LINE_5B_ROW_CHARACTERS = [75, 115, 115, 115, 115];
export const LINE_5C_ROW_CHARACTERS = [65, 115, 115];

/* A paragraph's words: tabs count as spaces, and a run of spaces is one break. */
const wordsOf = (paragraph: string): string[] =>
  paragraph
    .replaceAll("\t", " ")
    .split(" ")
    .map((word) => word.trim())
    .filter((word) => word !== "");

/* The width of row `index`: past the item's rows, the full width (to count how many rows the text needs). */
const widthOf = (widths: readonly number[], index: number): number =>
  widths[Math.min(index, widths.length - 1)];

/*
 * Adds one word to the row being filled: a word that does not fit starts the
 * next row, and a word longer than a whole row is cut at the row's width.
 * Returns the row still being filled; full rows go into `rows`.
 */
function placeWord(rows: string[], current: string, word: string, widths: readonly number[]) {
  let line = current;
  let rest = word;
  while (rest !== "") {
    const width = widthOf(widths, rows.length);
    const joined = line === "" ? rest : `${line} ${rest}`;
    if (joined.length <= width) return joined;
    if (line !== "") {
      rows.push(line);
      line = "";
    } else {
      rows.push(rest.slice(0, width));
      rest = rest.slice(width);
    }
  }
  return line;
}

/* An item's text over its rows, or how many rows it needs when the item's rows do not hold it. */
export type ItemRows = { kind: "rows"; rows: string[] } | { kind: "overflow"; rowsNeeded: number };

/*
 * The words of each paragraph fill a row, then the next. A line break in the
 * text starts a new row; an empty paragraph takes no row.
 */
export function itemRowsOf(text: string, widths: readonly number[]): ItemRows {
  const rows: string[] = [];
  for (const paragraph of text.split("\n")) {
    const last = wordsOf(paragraph).reduce((line, word) => placeWord(rows, line, word, widths), "");
    if (last !== "") rows.push(last);
  }
  return rows.length <= widths.length
    ? { kind: "rows", rows }
    : { kind: "overflow", rowsNeeded: rows.length };
}
