/*
 * The one exchange rate of a Schedule M: "In translating the amounts from
 * functional currency to U.S. dollars, use the average exchange rate for the
 * foreign corporation's tax year. See section 989(b). Report the exchange rate
 * in the entry space provided at the top of Schedule M using the 'divide-by
 * convention'" (irs-5471-inst-2025::sec::schedule-m::b01).
 */

import { yearlyAverageRate } from "../../currency/rates.js";
import type { ForeignCorporationFactValue } from "../../facts/index.js";
import type { UnitsPerDollar } from "../../money.js";
import { US_DOLLAR_CODE } from "../5471/corporations.js";

/* The engine prepares 2025 returns; the IRS yearly average is for the calendar year. */
const TAX_YEAR = 2025;
const CALENDAR_YEAR_BEGINNING = "2025-01-01";
const CALENDAR_YEAR_ENDING = "2025-12-31";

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

const isCalendarYear2025 = (fact: ForeignCorporationFactValue) =>
  fact.periodBeginning === CALENDAR_YEAR_BEGINNING && fact.periodEnding === CALENDAR_YEAR_ENDING;

/*
 * DECISION (2026-11-29, by the author, 5471-schedule-m-1): the average rate is
 * the IRS yearly average for 2025, for a corporation whose tax year is the
 * calendar year 2025. Texts: the instructions say "use the average exchange
 * rate for the foreign corporation's tax year. See section 989(b)"
 * (irs-5471-inst-2025::sec::schedule-m::b01) and name no source; the
 * regulation defines the weighted average rate as "the simple average of the
 * daily exchange rates ... excluding weekends, holidays and any other
 * nonbusiness days for the taxable year" (cfr-26-2025::sec::s1.989(b)-1::text).
 * The engine uses the IRS table, because the engine's yearly average comes
 * from that one source for every form (docs/rule-decisions.md rows 9 to 11).
 * Another tax year has no IRS table, so its amounts are a gap.
 */
export function scheduleMRate(fact: ForeignCorporationFactValue): ScheduleMRate {
  const code = fact.functionalCurrency;
  if (code === US_DOLLAR_CODE) {
    return { ok: true, code, rate: undefined, printed: withFourPlaces("1") };
  }
  if (!isCalendarYear2025(fact)) {
    return {
      ok: false,
      gap: `The corporation's tax year runs from ${fact.periodBeginning} to ${fact.periodEnding}: Schedule M translates at the average exchange rate for that tax year (irs-5471-inst-2025::sec::schedule-m::b01), and the engine's only yearly average is the IRS table for calendar year ${TAX_YEAR}.`,
    };
  }
  const found = yearlyAverageRate(code, TAX_YEAR);
  if (!found.ok) return { ok: false, gap: found.gap };
  return { ok: true, code, rate: found.rate, printed: withFourPlaces(found.printed) };
}
