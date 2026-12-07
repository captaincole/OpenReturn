/*
 * Form 8858's translations into U.S. dollars: the rates the instructions name,
 * from the engine's tables (currency/rates.ts), printed by the form's
 * "divide-by convention", and each amount divided by its rate.
 */

import { dailyRate, type FoundRate } from "../../currency/rates.js";
import { isIsoDate, type AccountingPeriod } from "../../facts/index.js";
import { roundDollars, roundToPlaces, sum, type UnitsPerDollar } from "../../money.js";

export const TAX_YEAR = 2025;
export const US_DOLLAR = "USD";

/* "all exchange rates must be reported using a 'divide-by convention' rounded to at least four places" (irs-8858-inst-2025::sec::other-reporting-requirements::b01). */
export const PRINTED_RATE_PLACES = 4;
/* A rate the tables print the other way (U.S. dollars for one unit) is turned around and printed to this many places. */
export const TURNED_RATE_PLACES = 6;
const RATE_SCALE = 10 ** PRINTED_RATE_PLACES;
const DAY_MS = 86_400_000;
const timeOf = (isoDay: string) => Date.parse(`${isoDay}T00:00:00Z`);
const isoOf = (time: number) => new Date(time).toISOString().slice(0, 10);

export type TranslationRate =
  { ok: true; rate: UnitsPerDollar; printed: string } | { ok: false; gap: string };

const ONE_DOLLAR: TranslationRate = { ok: true, rate: 1 as UnitsPerDollar, printed: "1.0000" };

/* The decimal string of `value`, with at least `places` places after the point. */
export function withPlaces(printed: string, places: number): string {
  const [whole, fraction = ""] = printed.split(".");
  return `${whole}.${fraction.padEnd(places, "0")}`;
}

/*
 * A table's rate as the form prints it: units of the currency for one dollar.
 * A rate printed that way keeps its digits (at least four places); a rate the
 * table prints as dollars for one unit (the H.10 release's euro, pound and
 * others) is turned around, so it is printed to six places.
 */
function printedRate(found: FoundRate): TranslationRate {
  const asPrinted = Number(found.printed) === found.rate;
  const printed = asPrinted
    ? withPlaces(found.printed, PRINTED_RATE_PLACES)
    : withPlaces(String(roundToPlaces(found.rate, TURNED_RATE_PLACES)), TURNED_RATE_PLACES);
  return { ok: true, rate: found.rate, printed };
}

/* A rounded divide-by rate formatted to PRINTED_RATE_PLACES (e.g. "0.8862", "10.3852"). */
function printedAverageRate(rate: number): string {
  const scaled = roundToPlaces(rate * RATE_SCALE, 0);
  const fraction = scaled % RATE_SCALE;
  const whole = (scaled - fraction) / RATE_SCALE;
  return `${whole}.${String(fraction).padStart(PRINTED_RATE_PLACES, "0")}`;
}

/* The H.10 rate of each business day from first to last, both included; a gap when the table lacks one. */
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

/*
 * DECISION (2026-12-06, revised from 2026-11-29, 8858-1): the average exchange
 * rate of Schedule H line 7, Schedule C's dollar column when its box is
 * checked, Schedule J column (d), and Schedule M (Form 8858) is the simple
 * average of the Federal Reserve H.10 business-day daily rates over the
 * entity's annual accounting period, in units of foreign currency per U.S.
 * dollar, rounded to four places. Texts: Schedule H line 7, "translated at the
 * average exchange rate determined under section 989(b) and the related
 * regulations" (irs-8858-face-2025::sec::face-page-4::b01), Schedule M
 * instructions citing section 989(b) and 26 CFR 1.6038-2(h), and 26 CFR
 * 1.989(b)-1's "simple average of the daily exchange rates (determined by
 * reference to a qualified source of exchange rates described in § 1.988-1(d)(1)),
 * excluding weekends, holidays and any other nonbusiness days for the taxable
 * year" (cfr-26-2025::sec::s1.989(b)-1::text); against the 3-decimal IRS yearly
 * average table (currency/rates.ts). The engine follows the regulation's daily
 * business-day average (matching 5471-schedule-h-1 and 5471-schedule-h-2),
 * which also handles fiscal-year accounting periods covered by H.10.
 */
export function averageRate(currency: string, period: AccountingPeriod): TranslationRate {
  if (currency === US_DOLLAR) return ONE_DOLLAR;
  if (!isIsoDate(period.begin) || !isIsoDate(period.end) || period.end < period.begin) {
    return {
      ok: false,
      gap: `The entity's annual accounting period (${period.begin} to ${period.end}) is not a pair of dates.`,
    };
  }
  const rates = businessDayRates(currency, period.begin, period.end);
  if (typeof rates === "string") return { ok: false, gap: rates };
  if (rates.length === 0) {
    return {
      ok: false,
      gap: `The H.10 release has no ${currency} rate from ${period.begin} to ${period.end}.`,
    };
  }
  const rate = roundToPlaces(sum(...rates) / rates.length, PRINTED_RATE_PLACES) as UnitsPerDollar;
  return { ok: true, rate, printed: printedAverageRate(rate) };
}

/* The H.10 rate of the day an exception of Schedule J column (d) names: "the exchange rate in effect on the date the foreign entity paid the tax" (schedule-j-income-taxes-paid-or::b02). */
export function spotRate(currency: string, isoDay: string): TranslationRate {
  if (currency === US_DOLLAR) return ONE_DOLLAR;
  const found = dailyRate(currency, isoDay);
  return found.ok ? printedRate(found) : { ok: false, gap: found.gap };
}

/* "Divide 30,255,400 Japanese Yen by 105.7846 to determine the U.S. dollar amount" (other-reporting-requirements::b02), to the nearest dollar. */
export function translated(amount: number, rate: UnitsPerDollar): number {
  return roundDollars(amount / rate);
}
