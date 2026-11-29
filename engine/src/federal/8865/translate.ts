/*
 * Form 8865 states "All amounts ... in U.S. dollars"
 * (irs-8865-inst-2025::sec::specific-instructions::b01), and the partnership's
 * facts hold its functional currency. This module turns them into dollars, kept
 * to the cent; each line rounds where the form rounds (lines.ts and the others).
 */

import { yearlyAverageRate } from "../../currency/rates.js";
import { dollarsFromForeign, roundToPlaces, type UnitsPerDollar } from "../../money.js";

export const US_DOLLAR = "USD";

/* "rounded to at least four places" (item-g8b-exchange-rate::b01). */
const RATE_PLACES = 4;

/* The rate of the form's amounts, or why the engine cannot translate them. */
export type Translation =
  { ok: true; rate?: UnitsPerDollar; printedRate?: string } | { ok: false; gap: string };

/* The rate as G8b prints it: units of the functional currency for one dollar, four places at least. */
export function printedRateOf(rate: UnitsPerDollar): string {
  const [whole, fraction = ""] = String(roundToPlaces(rate, RATE_PLACES)).split(".");
  return `${whole}.${fraction.padEnd(RATE_PLACES, "0")}`;
}

/* "MM/DD/YYYY" of January 1 and December 31 of the tax year. */
const isCalendarYear = (year: { begins: string; ends: string }, taxYear: number): boolean =>
  year.begins === `01/01/${taxYear}` && year.ends === `12/31/${taxYear}`;

/*
 * DECISION (2026-11-29, by the author, 8865-1): every amount on the form is
 * translated at one rate, the IRS yearly average for the tax year, and item G8b
 * prints it. Text A: "When translating functional currency to U.S. dollars,
 * you must use the method specified in sections 985 through 989", with one rate
 * reported in one box by a "divide-by convention" (item-g8b-exchange-rate::b01);
 * and items H12b to H12d use "the average exchange rate for the foreign
 * partnership's tax year. See section 989(b)" (item-h12::b02). G8b names no
 * rate for the balance sheets. Text B: "Schedule L requires balance sheets
 * prepared and translated into U.S. dollars in accordance with U.S. generally
 * accepted accounting principles" (schedule-k-3::b01), which translates a
 * balance sheet at the rate of its date. The engine follows Text A for now: one
 * rule for every amount, at the engine's average rate (decision 10 of
 * docs/rule-decisions.md); Text B needs a December 31, 2024 rate the engine
 * does not hold and a translation adjustment in the partners' capital, so a
 * person reviews it (QUESTIONS.md). A partnership whose tax year is not the
 * calendar year has no IRS average for its year, so its amounts are a gap.
 */
export function translationFor(
  functionalCurrency: string,
  partnershipYear: { begins: string; ends: string } | undefined,
  taxYear: number,
): Translation {
  if (functionalCurrency === US_DOLLAR) return { ok: true };
  if (partnershipYear !== undefined && !isCalendarYear(partnershipYear, taxYear)) {
    return {
      ok: false,
      gap:
        `The partnership's tax year (${partnershipYear.begins} to ${partnershipYear.ends}) is not the ` +
        `calendar year ${taxYear}: the IRS yearly average rate covers the calendar year, and the average ` +
        "rate of another tax year is not modeled.",
    };
  }
  const found = yearlyAverageRate(functionalCurrency, taxYear);
  if (!found.ok) {
    return { ok: false, gap: `${found.gap} Form 8865 translates the partnership's amounts at it.` };
  }
  return { ok: true, rate: found.rate, printedRate: printedRateOf(found.rate) };
}

/* One amount in dollars, kept to the cent; an amount in dollars passes as it is. */
export function inDollars(
  amount: number | undefined,
  rate: UnitsPerDollar | undefined,
): number | undefined {
  if (amount === undefined) return undefined;
  return rate === undefined ? amount : dollarsFromForeign(amount, rate);
}

/* Each amount of a record of lines in dollars. */
export function recordInDollars<Line extends string>(
  record: Partial<Record<Line, number>> | undefined,
  rate: UnitsPerDollar | undefined,
): Partial<Record<Line, number>> {
  const entries = Object.entries(record ?? {}) as Array<[Line, number]>;
  return Object.fromEntries(
    entries.map(([line, amount]) => [line, inDollars(amount, rate)]),
  ) as Partial<Record<Line, number>>;
}
