/*
 * The one rate of Schedule I-1's Conversion Rate column. Lines 6, 7 and 8 are
 * "converted from functional currency to U.S. dollars using the average
 * exchange rate for the year of the CFC" (irs-5471-inst-2025::sec::line-6-5::b01,
 * ::line-7-2::b01, ::line-8-2::b01), and lines 9a and 10a send to line 6 "for
 * foreign currency translation" (::line-9a::b01, ::line-10a::b01). The rate is
 * printed in the "divide-by convention": units of the currency for one U.S.
 * dollar, "rounded to at least four places" (::other-reporting-requirements::b01).
 */

import { yearlyAverageRate } from "../../currency/rates.js";
import type { ForeignCorporationFactValue } from "../../facts/index.js";
import { roundToPlaces, type UnitsPerDollar } from "../../money.js";
import { US_DOLLAR_CODE } from "../5471/corporations.js";

/* The year of the IRS yearly averages the engine holds: a 2025 return. */
const AVERAGE_YEAR = 2025;
const YEAR_BEGINNING = `${AVERAGE_YEAR}-01-01`;
const YEAR_ENDING = `${AVERAGE_YEAR}-12-31`;

/* "rounded to at least four places" (::other-reporting-requirements::b01). */
export const RATE_PLACES = 4;

/* The rate, or why there is none. A rate of undefined: the functional currency is the U.S. dollar, and the amounts are already dollars. */
export type Conversion =
  { ok: true; rate: UnitsPerDollar | undefined; printed: string } | { ok: false; gap: string };

/* A rate with exactly four decimal places: 0.886 → "0.8860", 149.632 → "149.6320". */
export function fourPlaces(rate: number): string {
  const [whole, fraction = ""] = String(roundToPlaces(rate, RATE_PLACES)).split(".");
  return `${whole}.${fraction.padEnd(RATE_PLACES, "0")}`;
}

const NO_RATE_FOR_THE_YEAR = (fact: ForeignCorporationFactValue) =>
  `The corporation's tax year (${fact.periodBeginning} to ${fact.periodEnding}) is not the 2025 calendar year: the engine has no average exchange rate for it, only the IRS yearly average for 2025 (decision 5471-schedule-i-1-2).`;

/*
 * DECISION (2026-11-29, by the author, 5471-schedule-i-1-1): the average rate
 * of a calendar-year 2025 corporation is the IRS yearly average, printed to
 * four places ("0.886" prints "0.8860"). Texts: "all exchange rates must be
 * reported using a 'divide-by convention' rounded to at least four places"
 * (irs-5471-inst-2025::sec::other-reporting-requirements::b01), and the IRS
 * yearly average table, which the engine uses for a year's average (rule
 * decisions 10 and 11, currency/rates.ts), prints three places for most
 * currencies. Regulations section 1.989(b)-1 defines the average as "the
 * simple average of the daily exchange rates ... excluding weekends, holidays
 * and any other nonbusiness days" (cfr-26-2025::sec::s1.989(b)-1::text). The
 * engine follows the IRS table, because a person decided that a year's
 * average comes from it; dividing by the table's rate and printing it with
 * a trailing zero keeps the printed rate and the dollars in agreement.
 *
 * DECISION (2026-11-29, 5471-schedule-i-1-2): a corporation whose tax year is
 * not the 2025 calendar year (an individual's CFC may end its year on
 * November 30, section 898(c)(2)) has no rate yet: the rate and U.S. dollars
 * columns are unsupported until a person decides the source of an average
 * over another period (QUESTIONS.md, proposal 1).
 */
export function conversionFor(fact: ForeignCorporationFactValue): Conversion {
  if (fact.functionalCurrency === US_DOLLAR_CODE) {
    return { ok: true, rate: undefined, printed: fourPlaces(1) };
  }
  if (fact.periodBeginning !== YEAR_BEGINNING || fact.periodEnding !== YEAR_ENDING) {
    return { ok: false, gap: NO_RATE_FOR_THE_YEAR(fact) };
  }
  const found = yearlyAverageRate(fact.functionalCurrency, AVERAGE_YEAR);
  if (!found.ok) return { ok: false, gap: found.gap };
  return { ok: true, rate: found.rate, printed: fourPlaces(found.rate) };
}
