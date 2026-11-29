/*
 * Line 5e: the average exchange rate of the foreign corporation's tax year,
 * the rate line 5d translates line 5c at, printed in the divide-by convention.
 *
 * DECISION (2026-11-29, by the author, 5471-schedule-h-1): the average is the
 * simple average of the Federal Reserve H.10 daily rates of the business days
 * of the corporation's own tax year, not the IRS yearly average of the
 * calendar year. Text A: "Enter the line 5c functional currency amount
 * translated into U.S. dollars at the average exchange rate for the foreign
 * corporation's tax year. See section 989(b)"
 * (irs-5471-inst-2025::sec::line-5d-2::b01), and the form names "the average
 * exchange rate, as defined in section 989(b)(3) and the related regulations"
 * (irs-5471-schh-face-2025::sec::face-page-1::b03); the regulation defines it as
 * "the simple average of the daily exchange rates ... excluding weekends,
 * holidays and any other nonbusiness days for the taxable year"
 * (cfr-26-2025::sec::s1.989(b)-1::text), and names the Federal Reserve's
 * published rates as a source (cfr-26-2025::sec::s1.988-1::d-1). Text B: the
 * engine converts an amount with no date at the IRS yearly average
 * (currency/rates.ts, rule-decisions row 11). The engine follows Text A,
 * because the form names the regulation's average, and the IRS table covers
 * only a calendar year while a corporation's tax year may end on another day.
 *
 * DECISION (2026-11-29, by the author, 5471-schedule-h-2): the daily rates are
 * averaged in units of the currency for one dollar, so H.10's four
 * dollars-per-unit quotes (EUR, GBP, AUD, NZD) are inverted day by day before
 * the average. Text A: the regulation averages "the daily exchange rates
 * (determined by reference to a qualified source of exchange rates ...)"
 * (cfr-26-2025::sec::s1.989(b)-1::text), and H.10 prints the euro as dollars
 * per euro. Text B: "the exchange rate must be reported as the units of
 * foreign currency that equal one U.S. dollar ... Do not report the exchange
 * rate as the number of U.S. dollars that equal one unit of foreign currency"
 * (irs-5471-inst-2025::sec::other-reporting-requirements::b01). The engine
 * follows Text B, because one direction for all 20 currencies is one rule
 * applied the same way every time, and it is the rate the form defines.
 */

import { dailyRate } from "../../currency/rates.js";
import { isIsoDate } from "../../facts/index.js";
import { roundToPlaces, sum, type UnitsPerDollar } from "../../money.js";

/* "All exchange rates must be reported using a 'divide-by convention' rounded to at least four places" (::other-reporting-requirements::b01). */
export const RATE_PLACES = 4;
const RATE_SCALE = 10 ** RATE_PLACES;

/* A corporation whose functional currency is the dollar, or that uses DASTM, translates nothing: 5d is 5c. */
export const NO_TRANSLATION_RATE = 1 as UnitsPerDollar;

export type AverageRate =
  { ok: true; rate: UnitsPerDollar; businessDays: number } | { ok: false; gap: string };

const DAY_MS = 86_400_000;
const timeOf = (isoDay: string) => Date.parse(`${isoDay}T00:00:00Z`);
const isoOf = (time: number) => new Date(time).toISOString().slice(0, 10);

/* The H.10 rate of each business day from the first day to the last, both included; a gap when the table lacks one. */
function businessDayRates(code: string, first: string, last: string): number[] | string {
  const rates: number[] = [];
  for (let time = timeOf(first); time <= timeOf(last); time += DAY_MS) {
    const day = isoOf(time);
    const found = dailyRate(code, day);
    if (!found.ok) return found.gap;
    // A weekend or holiday takes an earlier day's rate there; the average leaves it out.
    if (found.day === day) rates.push(found.rate);
  }
  return rates;
}

/* The average rate of the period, rounded to four places. */
export function averageRate(code: string, first: string, last: string): AverageRate {
  if (!isIsoDate(first) || !isIsoDate(last) || last < first) {
    return {
      ok: false,
      gap: `The corporation's tax year (${first} to ${last}) is not a pair of dates.`,
    };
  }
  const rates = businessDayRates(code, first, last);
  if (typeof rates === "string") return { ok: false, gap: rates };
  if (rates.length === 0) {
    return { ok: false, gap: `The H.10 release has no ${code} rate from ${first} to ${last}.` };
  }
  // The mean of rates that read units per dollar reads the same way.
  const rate = roundToPlaces(sum(...rates) / rates.length, RATE_PLACES) as UnitsPerDollar;
  return { ok: true, rate, businessDays: rates.length };
}

/* Line 5e as printed: always four places, "0.8851", "1.0000", "1440.2500". */
export function printedRate(rate: number): string {
  const scaled = roundToPlaces(rate * RATE_SCALE, 0);
  const fraction = scaled % RATE_SCALE;
  const whole = (scaled - fraction) / RATE_SCALE;
  return `${whole}.${String(fraction).padStart(RATE_PLACES, "0")}`;
}
