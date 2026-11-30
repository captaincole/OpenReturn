/*
 * The arithmetic of Schedule L (Form 1118), Foreign Tax Redeterminations: one
 * payor row of Part I or Part II, the subtotal of a relation back year, Part
 * III column 2, the 2-year rule's date and the printed rate. Whole dollars by
 * the 1040 rule (money.ts), as Schedule C (Form 1116) does: an amount is
 * rounded first, and a column that adds or divides other columns uses their
 * rounded values. Amounts in a foreign currency round to whole units too.
 */

import { isoDayOf } from "../../currency/rates.js";
import { dollarsFromForeign, roundDollars, sum, type UnitsPerDollar } from "../../money.js";

export type Change = "increase" | "decrease";

export interface RowInput {
  change: Change;
  payorIncomeSubjectToTax: number;
  amountInLocalCurrency: number;
  amountInFunctionalCurrency?: number;
  payorFunctionalCurrency?: "us_dollar" | "local";
  originalExchangeRate: string;
  taxReportedOnOriginalReturn: number;
}

/* Columns 6 to 12 of one row, column 9 aside (it prints as text). */
export interface RowAmounts {
  col6: number;
  col7: number;
  col8: number;
  col10: number;
  col11: number;
  col12: number;
}

export interface Subtotal {
  col10: number;
  col11: number;
  col12: number;
}

/* "rounded to at least four places" (irs-1118-schl-inst-2025::sec::reporting-exchange-rates-on-schedule-l::b01). */
export const RATE_PLACES = 4;
/* The 2-year rule: 24 months after the close of the tax year the taxes relate to (part-ii::b01, b02). */
const TWO_YEAR_RULE_YEARS = 2;
const LEAP_DAY = { month: "02", day: "29", lastDayOfFebruary: "28" };

/*
 * Column 9 as a rate: units of the local currency for one dollar, the
 * "divide-by convention" (reporting-exchange-rates-on-schedule-l::b01), since
 * column 10 is "divide column 7 by column 9" (irs-1118-schl-face-2025::sec::face-part-i::b02).
 * Undefined when the stated text is not a number above 0.
 */
export function rateOf(printed: string): UnitsPerDollar | undefined {
  const text = printed.trim();
  const value = Number(text);
  return text !== "" && Number.isFinite(value) && value > 0 ? (value as UnitsPerDollar) : undefined;
}

/*
 * Column 9 as printed: the stated rate with at least four places
 * (reporting-exchange-rates-on-schedule-l::b01); zeros fill a shorter one, so
 * the value does not change. A longer one keeps its places ("You must round
 * the result to more than four places if failure to do so would materially
 * distort the exchange rate").
 */
export function printedRate(stated: string): string {
  const text = stated.trim();
  const [whole, places = ""] = text.split(".");
  return places.length >= RATE_PLACES ? text : `${whole}.${places.padEnd(RATE_PLACES, "0")}`;
}

/*
 * Column 8 (part-i::b03, part-ii::b01): the amount "denominated in the
 * functional currency of the taxpayer's QBU ... or foreign corporation".
 * Stated when given; else column 7 for a payor whose functional currency is
 * the local currency, and column 10 for one whose functional currency is the
 * dollar (QUESTIONS.md, as Schedule C (Form 1116) does).
 */
function functionalAmount(input: RowInput, col7: number, col10: number): number {
  if (input.amountInFunctionalCurrency !== undefined) {
    return roundDollars(input.amountInFunctionalCurrency);
  }
  return input.payorFunctionalCurrency === "local" ? col7 : col10;
}

/*
 * One payor row: column 10 = column 7 ÷ column 9 (face-part-i::b02,
 * face-part-ii::b02); column 12 = column 10 + column 11 in Part I ("add column
 * 10 and column 11") and column 11 − column 10 in Part II ("subtract column 10
 * from column 11"). Undefined when column 9 is not a rate.
 */
export function rowAmounts(input: RowInput): RowAmounts | undefined {
  const rate = rateOf(input.originalExchangeRate);
  if (rate === undefined) return undefined;
  const col7 = roundDollars(input.amountInLocalCurrency);
  const col10 = roundDollars(dollarsFromForeign(col7, rate));
  const col11 = roundDollars(input.taxReportedOnOriginalReturn);
  return {
    col6: roundDollars(input.payorIncomeSubjectToTax),
    col7,
    col8: functionalAmount(input, col7, col10),
    col10,
    col11,
    col12: input.change === "increase" ? col10 + col11 : col11 - col10,
  };
}

/* "Subtotal by relation back year of taxpayer (add amounts in columns 10, 11, and 12)" (face-part-i::b02); undefined while a row waits. */
export function subtotalOf(rows: ReadonlyArray<RowAmounts | undefined>): Subtotal | undefined {
  if (rows.some((row) => row === undefined)) return undefined;
  const figured = rows as RowAmounts[];
  return {
    col10: sum(...figured.map((row) => row.col10)),
    col11: sum(...figured.map((row) => row.col11)),
    col12: sum(...figured.map((row) => row.col12)),
  };
}

/*
 * Part III column 2, "the redetermined direct section(s) 901 and/or 903 taxes
 * paid or accrued" (part-iii::b01): column 3 (the earlier return), plus the
 * Part I column 10 increases of the filer's own taxes of the year, less the
 * Part II column 10 decreases (own reading, QUESTIONS.md, as Schedule C (Form
 * 1116) does).
 */
export function redeterminedDirectTaxes(
  originalTaxes: number,
  increases: readonly number[],
  decreases: readonly number[],
): number {
  return roundDollars(originalTaxes) + sum(...increases) - sum(...decreases);
}

/*
 * Part II column 4 under the 2-year rule: "enter in column 4 the date that is
 * 24 months after the close of the tax year to which the foreign taxes
 * relate" (part-ii::b01). For the filer's own tax that year is the relation
 * back year of column 1, as Schedule C (Form 1116) reads it; a February 29
 * lands on February 28. Undefined when the date is not "MM/DD/YYYY".
 */
export function twoYearRuleDate(relationBackYearEnd: string): string | undefined {
  const isoDay = isoDayOf(relationBackYearEnd);
  if (isoDay === undefined) return undefined;
  const [year, month, day] = isoDay.split("-");
  const later = String(Number(year) + TWO_YEAR_RULE_YEARS);
  const leap = month === LEAP_DAY.month && day === LEAP_DAY.day;
  return `${month}/${leap ? LEAP_DAY.lastDayOfFebruary : day}/${later}`;
}

/* The year of a "MM/DD/YYYY" date ("2024"), or undefined. */
export function yearOf(date: string): string | undefined {
  return isoDayOf(date)?.slice(0, 4);
}
