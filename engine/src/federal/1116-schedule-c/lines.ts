/*
 * The arithmetic of Schedule C (Form 1116), Foreign Tax Redeterminations: one
 * payor row of Part I or Part II, the subtotal of a relation back year, and
 * Part III column 2. Whole dollars by the 1040 rule (money.ts): an amount is
 * rounded first, and a column that adds or divides other columns uses their
 * rounded values. Amounts in a foreign currency round to whole units too.
 */

import { isoDayOf } from "../../currency/rates.js";
import { dollarsFromForeign, roundDollars, sum, type UnitsPerDollar } from "../../money.js";

/* Part I adds; Part II subtracts. */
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

/* Columns 6 to 12 of one row, column 9 aside (it prints as stated). */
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

/* The 2-year rule: 24 months after the close of the tax year the taxes relate to (part-ii::b01, b02). */
const TWO_YEAR_RULE_YEARS = 2;
const LEAP_DAY = { month: "02", day: "29", lastDayOfFebruary: "28" };

/*
 * Column 9 as a rate: units of the local currency for one dollar, since
 * column 10 is "divide column 7 by column 9" (irs-1116-schc-face-2025::sec::face-part-i::b02).
 * Undefined when the stated text is not a number above 0.
 */
export function rateOf(printed: string): UnitsPerDollar | undefined {
  const value = Number(printed.trim());
  return printed.trim() !== "" && Number.isFinite(value) && value > 0
    ? (value as UnitsPerDollar)
    : undefined;
}

/*
 * Column 8 (part-i::b01, part-ii::b01): the amount "denominated in the
 * functional currency of the payor". Stated when given; else column 7 for a
 * payor that keeps its books in the local currency, and column 10 for one
 * whose functional currency is the dollar (own reading, QUESTIONS.md).
 */
function functionalAmount(input: RowInput, col7: number, col10: number): number {
  if (input.amountInFunctionalCurrency !== undefined) {
    return roundDollars(input.amountInFunctionalCurrency);
  }
  return input.payorFunctionalCurrency === "local" ? col7 : col10;
}

/*
 * One payor row (irs-1116-schc-inst-2025::sec::specific-instructions::b01, b02):
 * column 6 translates payor income from local currency to U.S. dollars via
 * column 9 (all amounts are in U.S. dollars unless specified otherwise on the
 * schedule); column 10 = column 7 ÷ column 9; column 12 = column 10 + column 11
 * in Part I ("add column 10 and column 11") and column 11 − column 10 in Part II
 * ("subtract column 10 from column 11", irs-1116-schc-face-2025::sec::face-part-ii::b02).
 * Undefined when column 9 is not a rate.
 */
export function rowAmounts(input: RowInput): RowAmounts | undefined {
  const rate = rateOf(input.originalExchangeRate);
  if (rate === undefined) return undefined;
  const col7 = roundDollars(input.amountInLocalCurrency);
  const col10 = roundDollars(dollarsFromForeign(col7, rate));
  const col11 = roundDollars(input.taxReportedOnOriginalReturn);
  return {
    col6: roundDollars(dollarsFromForeign(input.payorIncomeSubjectToTax, rate)),
    col7,
    col8: functionalAmount(input, col7, col10),
    col10,
    col11,
    col12: input.change === "increase" ? col10 + col11 : col11 - col10,
  };
}

/* "Subtotal by Relation Back Year of Taxpayer (add amounts in columns 10, 11, and 12)"; undefined while a row waits. */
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
 * Part III column 2, the redetermined foreign taxes of the category for the
 * relation back year (part-iii::b01): the earlier return's column 3, plus the
 * Part I column 10 increases of the year, less its Part II column 10 decreases
 * (own reading, QUESTIONS.md).
 */
export function redeterminedForeignTaxes(
  originalTaxes: number,
  increases: readonly number[],
  decreases: readonly number[],
): number {
  return roundDollars(originalTaxes) + sum(...increases) - sum(...decreases);
}

/*
 * Part II column 4 under the 2-year rule: "enter in column 4 the date that is
 * 24 months after the close of the tax year to which the foreign income taxes
 * relate" (part-ii::b01). The "tax year" is the U.S. tax year, the relation
 * back year of column 1 (who-must-file::b03); the same block names column 5
 * "the foreign tax year". The regulation says so too: "24 months after the
 * close of the taxable year of the section 901 taxpayer"
 * (cfr-26-2025::sec::s1.905-3::a-p3). A February 29 lands on February 28.
 * Undefined when the date is not "MM/DD/YYYY".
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
