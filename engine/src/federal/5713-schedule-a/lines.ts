/*
 * Schedule A (Form 5713), International Boycott Factor: the arithmetic of one
 * schedule. Pure functions over whole dollars; the fact is in
 * facts/kinds/internationalBoycottFactor.ts, and schedules.ts joins it to the
 * boycott report's operations.
 */

import { roundDollars, roundToPlaces, sum } from "../../money.js";

/* The rows the table prints: a through o (irs-5713-scha-form-2025::sec::face-page-1::b01). */
export const SCHEDULE_ROWS = 15;

/*
 * Line 3's places. Neither the form, its instructions nor section 999(c)(1)
 * says how many; four, as the engine prints the other ratios of the foreign
 * tax credit (Form 1116, Schedule A (Form 8992)). QUESTIONS.md, item 2.
 */
export const BOYCOTT_FACTOR_PLACES = 4;

/* One row: one operation, with its boycotting country (column (1)) and columns (2) to (4) in whole dollars. */
export interface ScheduleARow {
  operationId: string;
  country: string;
  purchases: number;
  sales: number;
  payroll: number;
}

export interface ColumnTotals {
  purchases: number;
  sales: number;
  payroll: number;
}

/* Lines 2a to 2c as stated, before rounding. */
export interface StatedDenominator {
  foreignPurchases: number;
  foreignSales: number;
  foreignPayroll: number;
}

export interface ScheduleALines {
  totals: ColumnTotals;
  line1: number;
  line2a: number;
  line2b: number;
  line2c: number;
  line2d: number;
  /* Line 3, to BOYCOTT_FACTOR_PLACES; a string is the reason it is a gap. */
  line3: number | string;
}

/*
 * A row's amounts: "show all boycott purchases, boycott sales, and boycott
 * payroll from one operation on one line" (irs-5713-scha-form-2025::sec::columns-1-through-4::b01),
 * each rounded to the nearest dollar.
 */
export function scheduleRow(
  operationId: string,
  country: string,
  amounts: { purchases: number; sales: number; payroll: number },
): ScheduleARow {
  return {
    operationId,
    country,
    purchases: roundDollars(amounts.purchases),
    sales: roundDollars(amounts.sales),
    payroll: roundDollars(amounts.payroll),
  };
}

/* The Total row: each column adds its rows as printed. */
export function columnTotals(rows: readonly ScheduleARow[]): ColumnTotals {
  return {
    purchases: sum(...rows.map((row) => row.purchases)),
    sales: sum(...rows.map((row) => row.sales)),
    payroll: sum(...rows.map((row) => row.payroll)),
  };
}

/* Line 1: "Add the totals of columns (2), (3), and (4)" (irs-5713-scha-form-2025::sec::line-1::b01). */
export const line1Of = (totals: ColumnTotals): number =>
  sum(totals.purchases, totals.sales, totals.payroll);

/*
 * Line 3: "divide line 1 by line 2d" (irs-5713-scha-form-2025::sec::face-page-1::b02),
 * a fraction under section 999(c)(1) (usc-26-2025::sec::s999::c-1). With no
 * operations abroad at all, line 2d is 0 and so is line 1 (factorGap): the
 * factor is 0.
 */
export function internationalBoycottFactor(line1: number, line2d: number): number {
  return line2d > 0 ? roundToPlaces(line1 / line2d, BOYCOTT_FACTOR_PLACES) : 0;
}

/*
 * Each boycott column is part of its line 2 total: purchases "from boycotting
 * countries" are purchases "from countries other than United States", and so
 * on (irs-5713-scha-form-2025::sec::columns-1-through-4::b01, b02;
 * line-2::b01). A column above its line 2 line is a recording error, so line 3
 * is a gap with its reason.
 */
export function factorGapOf(
  totals: ColumnTotals,
  lines: Omit<ScheduleALines, "line3" | "totals" | "line1">,
): string | undefined {
  const parts: Array<[string, number, string, number]> = [
    ["(2), boycott purchases", totals.purchases, "2a", lines.line2a],
    ["(3), boycott sales", totals.sales, "2b", lines.line2b],
    ["(4), boycott payroll", totals.payroll, "2c", lines.line2c],
  ];
  const over = parts.find(([, column, , total]) => column > total);
  if (over === undefined) return undefined;
  const [column, amount, line, total] = over;
  return `The total of column ${column}, is ${amount}, more than line ${line} (${total}), which includes it: purchases, sales and payroll in or related to boycotting countries are part of those with every country other than the United States (irs-5713-scha-form-2025::sec::line-2::b01). Record the amounts again.`;
}

/* Lines 1 to 3 of one schedule. Line 2 (irs-5713-scha-form-2025::sec::line-2::b01) is stated and rounded. */
export function scheduleALines(
  rows: readonly ScheduleARow[],
  stated: StatedDenominator,
): ScheduleALines {
  const totals = columnTotals(rows);
  const line1 = line1Of(totals);
  const line2a = roundDollars(stated.foreignPurchases);
  const line2b = roundDollars(stated.foreignSales);
  const line2c = roundDollars(stated.foreignPayroll);
  // Line 2d: "Total of lines 2a, b, and c" (irs-5713-scha-form-2025::sec::face-page-1::b01).
  const line2d = sum(line2a, line2b, line2c);
  const denominator = { line2a, line2b, line2c, line2d };
  const gap = factorGapOf(totals, denominator);
  return {
    totals,
    line1,
    ...denominator,
    line3: gap ?? internationalBoycottFactor(line1, line2d),
  };
}

/* Line 3 as the box prints it: "0.1500". */
export function factorText(factor: number): string {
  const scale = 10 ** BOYCOTT_FACTOR_PLACES;
  const scaled = roundToPlaces(factor * scale, 0);
  const fraction = scaled % scale;
  const whole = (scaled - fraction) / scale;
  return `${whole}.${String(fraction).padStart(BOYCOTT_FACTOR_PLACES, "0")}`;
}
