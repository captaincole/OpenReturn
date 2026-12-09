/*
 * The one rate of Schedule I-1's Conversion Rate column. Lines 6, 7 and 8 are
 * "converted from functional currency to U.S. dollars using the average
 * exchange rate for the year of the CFC" (irs-5471-inst-2025::sec::line-6-5::b01,
 * ::line-7-2::b01, ::line-8-2::b01), and lines 9a and 10a send to line 6 "for
 * foreign currency translation" (::line-9a::b01, ::line-10a::b01). The rate is
 * printed in the "divide-by convention": units of the currency for one U.S.
 * dollar, "rounded to at least four places" (::other-reporting-requirements::b01).
 */

import type { ForeignCorporationFactValue } from "../../facts/index.js";
import { roundToPlaces, type UnitsPerDollar } from "../../money.js";
import { averageRate, printedRate } from "../5471-schedule-h/averageRate.js";
import { US_DOLLAR_CODE } from "../5471/corporations.js";

/* "rounded to at least four places" (::other-reporting-requirements::b01). */
export const RATE_PLACES = 4;

/* The rate, or why there is none. A rate of undefined: the functional currency is the U.S. dollar, and the amounts are already dollars. */
export type Conversion =
  { ok: true; rate: UnitsPerDollar | undefined; printed: string } | { ok: false; gap: string };

/* A rate with exactly four decimal places: 0.8862 → "0.8862", 149.632 → "149.6320". */
export function fourPlaces(rate: number): string {
  const [whole, fraction = ""] = String(roundToPlaces(rate, RATE_PLACES)).split(".");
  return `${whole}.${fraction.padEnd(RATE_PLACES, "0")}`;
}

/*
 * DECISION (2026-12-06, revised from 2026-11-29, 5471-schedule-i-1-1): the
 * average exchange rate for lines 6 through 10c is the simple average of the
 * Federal Reserve H.10 business-day daily rates over the CFC's own annual
 * accounting period (periodBeginning to periodEnding), in units of functional
 * currency per U.S. dollar, rounded to four decimal places (26 CFR 1.6038-2(h),
 * 26 CFR 1.989(b)-1, matching 5471-schedule-h-1/2 and Form 8858
 * translation.ts), replacing the 3-decimal IRS yearly average table.
 *
 * DECISION (2026-12-06, revised from 2026-11-29, 5471-schedule-i-1-2):
 * non-calendar CFC tax years use the same H.10 business-day simple average
 * over periodBeginning to periodEnding whenever H.10 covers the period.
 */
export function conversionFor(fact: ForeignCorporationFactValue): Conversion {
  if (fact.functionalCurrency === US_DOLLAR_CODE) {
    return { ok: true, rate: undefined, printed: fourPlaces(1) };
  }
  const found = averageRate(fact.functionalCurrency, fact.periodBeginning, fact.periodEnding);
  if (!found.ok) return { ok: false, gap: found.gap };
  return { ok: true, rate: found.rate, printed: printedRate(found.rate) };
}
