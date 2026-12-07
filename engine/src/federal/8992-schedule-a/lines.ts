/*
 * Schedule A (Form 8992) arithmetic: the row of each controlled foreign
 * corporation (CFC), the line 1 totals, the column (k) ratio and the column (l)
 * allocation. Every money column prints whole dollars: each stated amount is
 * rounded on its row, and a total keeps the cents of its rows and rounds once
 * (AGENTS.md, whole-dollar rounding). Tested losses (columns (d), (f) and (h))
 * are positive amounts: the form prints the parentheses.
 */

import { atLeast, roundDollars, roundToPlaces, sum } from "../../money.js";
import type { ScheduleARowValue } from "./rows.js";

/* Ten CFCs on page 1 and ten on each continuation sheet (the face; schedule-a::b02). */
export const ROWS_PER_PAGE = 10;

/* Column (k): "Enter the result to four decimal places" (irs-8992-inst-2025::sec::schedule-a::b05). */
export const ALLOCATION_RATIO_PLACES = 4;

/* Form 8992, Part II, line 2: "multiply the total from Schedule A (Form 8992), line 1, column (g), by 10% (0.10)" (irs-8992-face-2025::sec::face-part-ii::b01). */
export const DEEMED_TANGIBLE_RETURN_RATE = 0.1;

/* The money columns that hold a stated amount. */
export type StatedColumn = "c" | "d" | "e" | "f" | "g" | "h" | "i" | "j";
export const STATED_COLUMNS: readonly StatedColumn[] = ["c", "d", "e", "f", "g", "h", "i", "j"];

/* Columns (g) through (l): completed only when Form 8992, Part I, line 3 is above 0. */
const INCLUSION_COLUMNS: ReadonlySet<StatedColumn> = new Set(["g", "h", "i", "j"]);

export type ColumnAmounts = Partial<Record<StatedColumn, number>>;

/* One row as printed: whole dollars, the ratio to four places, the allocation. */
export interface PrintedRow {
  amounts: ColumnAmounts;
  /* Column (k). */
  allocationRatio?: number;
  /* Column (l). */
  allocatedInclusion?: number;
}

/* A line 1 total: page 1 adds every CFC, a continuation sheet its own rows. */
export interface PrintedTotals {
  amounts: ColumnAmounts;
  /* Column (k): the sum of the rows' printed ratios. */
  allocationRatio?: number;
  /* Column (l): the rows' allocations, kept to the cent and rounded once. */
  allocatedInclusion?: number;
}

/*
 * Form 8992, Parts I and II, from the line 1 totals of Schedule A: the amounts
 * column (l) needs (Part II line 5). Form 8992's own lines come later and can
 * read these (QUESTIONS.md, "Links to join").
 */
export interface Form8992Amounts {
  /* Part I line 1: line 1, column (e). Line 2: line 1, column (f), as a positive amount. */
  partILine1: number;
  partILine2: number;
  /* Part I line 3: "Combine lines 1 and 2. If zero or less, stop here" (irs-8992-face-2025::sec::face-part-i::b01). */
  partILine3: number;
  /* Part II, only when Part I line 3 is above 0 (irs-8992-inst-2025::sec::part-i::b01). */
  partII?: {
    line1: number;
    line2: number;
    line3a: number;
    line3b: number;
    line3c: number;
    line4: number;
    line5: number;
  };
}

/* Columns (c) and (d): Schedule I-1 line 6 above 0 in (c), below 0 in (d) as a positive amount (schedule-a::b03). */
export function testedIncomeColumns(line6: number): ColumnAmounts {
  return { c: line6 > 0 ? line6 : undefined, d: line6 < 0 ? -line6 : undefined };
}

/*
 * The stated amounts in their columns, before rounding (schedule-a::b03 to ::b05):
 * line 6 above 0 goes in (c) with its share in (e) and its QBAI in (g); below 0
 * in (d) with its share in (f). Line 6 of 0 has neither tested income nor
 * tested loss in (c)-(f), yet is a tested loss CFC under 26 CFR § 1.951A-2(b)(2),
 * so its tested loss QBAI amount goes in (h). Columns (i) and (j) are for
 * "each CFC" (::b05).
 */
export function statedColumns(value: ScheduleARowValue): ColumnAmounts {
  const line6 = value.testedIncomeOrLoss;
  const income = line6 > 0;
  const loss = line6 < 0;
  return {
    ...testedIncomeColumns(line6),
    e: income ? value.proRataShare : undefined,
    f: loss ? value.proRataShare : undefined,
    g: income ? value.proRataShareOfQbai : undefined,
    h: !income ? value.proRataShareOfTestedLossQbai : undefined,
    i: value.proRataShareOfTestedInterestIncome,
    j: value.proRataShareOfTestedInterestExpense,
  };
}

/* Columns (g) to (j) stay blank when Part I line 3 is 0 or less ("do not complete ... columns (g) through (l)", part-i::b01). */
function withinScope(column: StatedColumn, completesInclusion: boolean): boolean {
  return completesInclusion || !INCLUSION_COLUMNS.has(column);
}

/* Each column of a row, rounded to the dollar. */
export function roundedColumns(stated: ColumnAmounts, completesInclusion: boolean): ColumnAmounts {
  const out: ColumnAmounts = {};
  for (const column of STATED_COLUMNS) {
    const amount = stated[column];
    if (amount !== undefined && withinScope(column, completesInclusion)) {
      out[column] = roundDollars(amount);
    }
  }
  return out;
}

/* A total for each column that has a row: the stated cents kept, rounded once (line-1::b01). */
export function columnTotals(rows: ColumnAmounts[], completesInclusion: boolean): ColumnAmounts {
  const out: ColumnAmounts = {};
  for (const column of STATED_COLUMNS) {
    const amounts = rows.map((row) => row[column]).filter((amount) => amount !== undefined);
    if (amounts.length > 0 && withinScope(column, completesInclusion)) {
      out[column] = roundDollars(sum(...amounts));
    }
  }
  return out;
}

/* Form 8992, Part I (irs-8992-face-2025::sec::face-part-i::b01): line 1 total (e) less line 1 total (f). */
export function form8992PartI(totals: ColumnAmounts): Omit<Form8992Amounts, "partII"> {
  const partILine1 = totals.e ?? 0;
  const partILine2 = totals.f ?? 0;
  return { partILine1, partILine2, partILine3: partILine1 - partILine2 };
}

/*
 * Form 8992, Part II (irs-8992-face-2025::sec::face-part-ii::b01, ::b02), for a
 * U.S. shareholder that is not a member of a consolidated group:
 * line 2 = 10% of line 1 total (g); line 3a = total (j); line 3b = total (i);
 * line 3c = 3a - 3b, at least 0; line 4 = line 2 - 3c, at least 0;
 * line 5 = line 1 - line 4, at least 0.
 */
export function form8992Amounts(totals: ColumnAmounts): Form8992Amounts {
  const partI = form8992PartI(totals);
  if (partI.partILine3 <= 0) return partI;
  const line1 = partI.partILine3;
  const line2 = roundDollars((totals.g ?? 0) * DEEMED_TANGIBLE_RETURN_RATE);
  const line3a = totals.j ?? 0;
  const line3b = totals.i ?? 0;
  const line3c = atLeast(0, line3a - line3b);
  const line4 = atLeast(0, line2 - line3c);
  const line5 = atLeast(0, line1 - line4);
  return { ...partI, partII: { line1, line2, line3a, line3b, line3c, line4, line5 } };
}

/*
 * Column (k): "for each CFC with an amount in column (e), divide that amount by
 * the total on line 1, column (e). Enter the result to four decimal places"
 * (schedule-a::b05). The printed heading reads "Divide Col. (e) by Col. (e),
 * Line 1 Total": this row's (e) over line 1's (e) (QUESTIONS.md). Rounded the half up.
 */
export function allocationRatio(rowE: number | undefined, totalE: number | undefined) {
  if (rowE === undefined || rowE <= 0 || totalE === undefined || totalE <= 0) return undefined;
  return roundToPlaces(rowE / totalE, ALLOCATION_RATIO_PLACES);
}

/*
 * DECISION (2026-11-29, by the author, 8992-schedule-a-1): column (l) multiplies
 * Form 8992, Part II, line 5 by the printed four-place ratio of column (k).
 * Text A, the instructions: "multiply the column (k) ratio for that CFC by the
 * Form 8992, Part II, line 5, amount and enter the result in column (l) in
 * whole dollars only" (irs-8992-inst-2025::sec::schedule-a::b05). Text B, the
 * statute: the portion "which bears the same ratio to such net CFC tested
 * income as" the CFC's pro rata amount of tested income bears to the aggregate
 * (usc-26-2025::sec::s951a::d-2), an exact proportion. The form's own
 * instructions decide how the form is filled, as rule A1 does for Form 6252.
 * Unrounded here: the row prints it rounded, the total adds it with its cents.
 */
export function allocatedInclusion(line5: number, ratio: number | undefined): number | undefined {
  return ratio === undefined ? undefined : line5 * ratio;
}

/* Column (k) as the box prints it: "0.2500". */
export function ratioText(ratio: number): string {
  const scale = 10 ** ALLOCATION_RATIO_PLACES;
  const scaled = roundToPlaces(ratio * scale, 0);
  const fraction = scaled % scale;
  const whole = (scaled - fraction) / scale;
  return `${whole}.${String(fraction).padStart(ALLOCATION_RATIO_PLACES, "0")}`;
}

/* The continuation sheets the rows need: rows past the tenth, ten to a sheet. */
export function continuationSheetCount(rowCount: number): number {
  const beyondPageOne = Math.max(0, rowCount - ROWS_PER_PAGE);
  const remainder = beyondPageOne % ROWS_PER_PAGE;
  return (beyondPageOne - remainder) / ROWS_PER_PAGE + (remainder > 0 ? 1 : 0);
}
