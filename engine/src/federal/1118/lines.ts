/*
 * The shared arithmetic of Form 1118: the named constants, the ratio rules and
 * the cell types every schedule uses. Pure functions; no facts, no engine.
 */

import { roundDollars, roundToPlaces, sum } from "../../money.js";
import type { Unsupported } from "../../types.js";

/* Printed lines of each table; more need an attachment the engine does not write. */
export const SCHEDULE_A_ROWS = 3;
export const SCHEDULE_C_ROWS = 6;
export const SCHEDULE_D_ROWS = 5;
export const SCHEDULE_E_ROWS = 6;
/* Schedule H: "more than two product lines" or "more than five categories" need an expanded schedule (irs-1118-inst-2025::sec::schedule-h::b01). */
export const PRODUCT_LINES = 2;
export const GROUPINGS = 5;

/* Schedule D, Part II, column 4: "Multiply Part II, column 3, by 80% (0.80)" (irs-1118-face-2025::sec::face-part-ii-2::b01). */
export const SECTION_960D_PERCENTAGE = 0.8;
/* Schedule H, Part I, line 2: "Enter 50% of line 1 on either line 2a or line 2b" (irs-1118-inst-2025::sec::line-1-3::b01). */
export const EXCLUSIVE_APPORTIONMENT = 0.5;

/*
 * DECISION (2026-11-29, by the author, 1118-1): the ratio columns of Schedules
 * C, D and E (C column 9, D column 7 and Part II column 2, E column 10 and
 * Part II column 13) print three decimal places, and the column that
 * multiplies by one multiplies by the printed value. The instructions give no
 * places for these columns; every example prints three: "9 0.800", "10
 * 160,000" (irs-1118-inst-2025::sec::column-entry-4::b01), "10 1.000"
 * (::column-entry-8::b01), "13 0.500" (::column-entry-11::b01). Part II line
 * 9 has its own rule (LINE_9 below). The examples are the only text that
 * shows these ratios, and one rule serves all five columns.
 */
export const RATIO_PLACES = 3;

/* A cell of a table: an amount, a code or date, a box, blank, or a gap of that one cell. */
export type Cell = number | string | boolean | undefined | Unsupported;
/* A line of a table, keyed by the column part of its field id ("3a", "13k", "date_paid"). */
export type Row = Record<string, Cell>;

/* Rounded to the nearest dollar, or blank. */
export const dollars = (value: number | undefined): number | undefined => roundDollars(value);

/* The sum of the cells that hold a number, or blank when none does. */
export function totalOf(values: readonly Cell[]): number | undefined {
  const numbers = values.filter((value): value is number => typeof value === "number");
  return numbers.length === 0 ? undefined : sum(...numbers);
}

/* One column of several lines, added: the "Totals" line of a table. */
export function columnTotal(rows: readonly Row[], column: string): number | undefined {
  return totalOf(rows.map((row) => row[column]));
}

/*
 * A ratio column (DECISION 1118-1): three places, blank when the divisor is
 * not above 0. Capped at 1 and floored at 0 for non-positive numerators per
 * 26 CFR sections 1.960-2(b)(3)(i), 1.960-2(c)(5), and 1.960-3(b)(4).
 */
export function threePlaceRatio(numerator: number | undefined, divisor: number | undefined) {
  if (numerator === undefined || divisor === undefined || divisor <= 0) return undefined;
  if (numerator <= 0) return 0;
  return Math.min(1, roundToPlaces(numerator / divisor, RATIO_PLACES));
}

/* An amount times a printed ratio, to the nearest dollar. */
export function timesRatio(amount: number | undefined, ratio: number | undefined) {
  if (amount === undefined || ratio === undefined) return undefined;
  return roundDollars(amount * ratio);
}

/*
 * Part II line 9: "Enter the fraction on line 9 as a decimal with the same
 * number of places as the number of digits to the left of the decimal in
 * adjusted taxable income on line 8c. For example, if adjusted taxable income
 * on line 8c is $100,000, compute the limitation fraction to 6 decimal places"
 * (irs-1118-inst-2025::sec::line-9::b01); "If line 7 is greater than line 8c,
 * enter 1" (irs-1118-face-2025::sec::face-part-ii::b02). A line 7 of 0 or
 * less has no foreign source taxable income to limit: the fraction is 0
 * (QUESTIONS.md).
 */
export function limitationFraction(
  line7: number,
  line8c: number,
): { value: number; places: number } {
  if (line7 <= 0) return { value: 0, places: 0 };
  if (line7 > line8c) return { value: 1, places: 0 };
  const places = String(roundDollars(line8c)).length;
  return { value: roundToPlaces(line7 / line8c, places), places };
}

/* A decimal as printed, with exactly `places` digits after the point ("0.800", "1"). */
export function decimalText(value: number, places: number): string {
  if (places === 0) return String(roundDollars(value));
  const units = roundDollars(roundToPlaces(value, places) * 10 ** places);
  const digits = String(Math.abs(units)).padStart(places + 1, "0");
  const sign = units < 0 ? "-" : "";
  return `${sign}${digits.slice(0, -places)}.${digits.slice(-places)}`;
}

/* A ratio column as printed (DECISION 1118-1). */
export const ratioText = (value: number | undefined): string | undefined =>
  value === undefined ? undefined : decimalText(value, RATIO_PLACES);

/* The letter of Schedule A and Schedule B, Part I lines. */
export const ROW_LETTERS = ["a", "b", "c"] as const;
