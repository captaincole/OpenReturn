/*
 * The one exchange rate of a Schedule M: "In translating the amounts from
 * functional currency to U.S. dollars, use the average exchange rate for the
 * foreign corporation's tax year. See section 989(b). Report the exchange rate
 * in the entry space provided at the top of Schedule M using the 'divide-by
 * convention'" (irs-5471-inst-2025::sec::schedule-m::b01; 26 CFR 1.6038-2(h)).
 */

import type { ForeignCorporationFactValue } from "../../facts/index.js";
import type { UnitsPerDollar } from "../../money.js";
import { averageRate, printedRate } from "../5471-schedule-h/averageRate.js";
import { US_DOLLAR_CODE } from "../5471/corporations.js";

/*
 * "The exchange rate must be reported as the units of foreign currency that
 * equal one U.S. dollar, rounded to at least four places"
 * (irs-5471-inst-2025::sec::other-reporting-requirements::b01).
 */
const RATE_PLACES = 4;
const DECIMAL_POINT = ".";

export type ScheduleMRate =
  /* rate is undefined for a U.S. dollar corporation: nothing to translate. */
  | { ok: true; code: string; rate: UnitsPerDollar | undefined; printed: string }
  | { ok: false; gap: string };

/* A rate as printed, with at least four places: "1.398" → "1.3980", "149.632" → "149.6320". */
export function withFourPlaces(printed: string): string {
  const [whole, fraction = ""] = printed.split(DECIMAL_POINT);
  return `${whole}${DECIMAL_POINT}${fraction.padEnd(RATE_PLACES, "0")}`;
}

/*
 * DECISION (2026-12-07, revised from 2026-11-29, 5471-schedule-m-1): the
 * average exchange rate is the simple average of the Federal Reserve H.10
 * business-day daily rates over the foreign corporation's tax year, in units
 * of foreign currency per U.S. dollar, rounded and printed to four places
 * (matching 5471-schedule-h-1, 5471-schedule-h-2, and 8858-1). Texts: the
 * instructions say "use the average exchange rate for the foreign corporation's
 * tax year. See section 989(b)" (irs-5471-inst-2025::sec::schedule-m::b01);
 * 26 CFR 1.6038-2(h) requires translating Schedule M amounts at the weighted
 * average exchange rate defined in 26 CFR 1.989(b)-1 ("the simple average of
 * the daily exchange rates (determined by reference to a qualified source of
 * exchange rates described in § 1.988-1(d)(1)), excluding weekends, holidays
 * and any other nonbusiness days for the taxable year"). The engine uses the
 * H.10 business-day average, which also handles fiscal and short tax years
 * covered by H.10.
 */
export function scheduleMRate(fact: ForeignCorporationFactValue): ScheduleMRate {
  const code = fact.functionalCurrency;
  if (code === US_DOLLAR_CODE) {
    return { ok: true, code, rate: undefined, printed: printedRate(1) };
  }
  const found = averageRate(code, fact.periodBeginning, fact.periodEnding);
  if (!found.ok) return { ok: false, gap: found.gap };
  return { ok: true, code, rate: found.rate, printed: printedRate(found.rate) };
}
