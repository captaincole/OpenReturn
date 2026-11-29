/*
 * Form 8858's translations into U.S. dollars: the rates the instructions name,
 * from the engine's tables (currency/rates.ts), printed by the form's
 * "divide-by convention", and each amount divided by its rate.
 */

import { dailyRate, yearlyAverageRate, type FoundRate } from "../../currency/rates.js";
import type { AccountingPeriod } from "../../facts/index.js";
import { roundDollars, roundToPlaces, type UnitsPerDollar } from "../../money.js";

export const TAX_YEAR = 2025;
export const US_DOLLAR = "USD";

/* "all exchange rates must be reported using a 'divide-by convention' rounded to at least four places" (irs-8858-inst-2025::sec::other-reporting-requirements::b01). */
export const PRINTED_RATE_PLACES = 4;
/* A rate the tables print the other way (U.S. dollars for one unit) is turned around and printed to this many places. */
export const TURNED_RATE_PLACES = 6;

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

const isCalendarTaxYear = (period: AccountingPeriod) =>
  period.begin === `${TAX_YEAR}-01-01` && period.end === `${TAX_YEAR}-12-31`;

/*
 * DECISION (2026-11-29, by the author, 8858-1): the average exchange rate of
 * Schedule H line 7, of Schedule C's dollar column when its box is checked,
 * and of Schedule J column (d) is the IRS yearly average for 2025. Texts:
 * Schedule H line 7, "translated at the average exchange rate determined
 * under section 989(b) and the related regulations"
 * (irs-8858-face-2025::sec::face-page-4::b01), and the regulation's "simple
 * average of the daily exchange rates ... for the taxable year" (26 CFR
 * 1.989(b)-1, cfr-26-2025::sec::s1.989(b)-1::text); against the IRS's own
 * table of yearly averages, which the engine already uses for every amount
 * with no date (currency/rates.ts, rule-decisions rows 10 and 11). The engine
 * follows the IRS table, because one yearly average for every form is the rule
 * the engine applies the same way every time. The table covers the calendar
 * year only: an entity whose accounting period is another year is a gap.
 */
export function averageRate(currency: string, period: AccountingPeriod): TranslationRate {
  if (currency === US_DOLLAR) return ONE_DOLLAR;
  if (!isCalendarTaxYear(period)) {
    return {
      ok: false,
      gap: `The entity's annual accounting period runs ${period.begin} to ${period.end}: the engine has only the IRS yearly average of the calendar year ${TAX_YEAR}, so it cannot translate at that period's average rate.`,
    };
  }
  const found = yearlyAverageRate(currency, TAX_YEAR);
  return found.ok ? printedRate(found) : { ok: false, gap: found.gap };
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
