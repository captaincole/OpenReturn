/*
 * The exchange rates of Schedule E, from the engine's committed tables
 * (currency/rates.ts); no fact states a rate. Every rate is units of the
 * currency for one U.S. dollar, the "divide-by convention"
 * (irs-5471-inst-2025::sec::other-reporting-requirements::b01).
 */

import { dailyRate, yearlyAverageRate, type RateLookup } from "../../currency/rates.js";
import { isIsoDate } from "../../facts/index.js";
import { formatDollars, roundToPlaces, wholePart } from "../../money.js";
import { unsupported, type Unsupported } from "../../types.js";
import { WAITING, type Waiting } from "./cells.js";

export const US_DOLLAR = "USD";

/* "All exchange rates must be reported using a 'divide-by convention' rounded to at least four places" (::other-reporting-requirements::b01). */
export const RATE_PLACES = 4;

/* A rate found, a gap, or waiting for the payment date. */
export type RateResult = number | Unsupported | Waiting;

export interface TaxYear {
  beginning: string;
  ending: string;
}

const CALENDAR_START = "-01-01";
const CALENDAR_END = "-12-31";

const fromLookup = (lookup: RateLookup): RateResult =>
  lookup.ok ? lookup.rate : unsupported(lookup.gap);

/* The calendar year of a tax year, or undefined for a fiscal year. */
function calendarYearOf(year: TaxYear): number | undefined {
  const first = year.beginning.slice(0, 4);
  const calendar =
    year.beginning === `${first}${CALENDAR_START}` && year.ending === `${first}${CALENDAR_END}`;
  return calendar ? Number(first) : undefined;
}

/*
 * The average exchange rate for a tax year (section 986(a), ::section-70352-of-public-law-119-21-139-stat-72-july::b02;
 * section 989(b)(3) for Part III line 4, ::line-4-2::b01). The engine's yearly
 * average is the IRS table of a calendar year (currency/rates.ts); a fiscal
 * year has none (QUESTIONS.md, proposal 1).
 */
export function averageRate(currency: string, year: TaxYear): RateResult {
  if (currency === US_DOLLAR) return 1;
  const calendarYear = calendarYearOf(year);
  if (calendarYear === undefined) {
    return unsupported(
      `The tax relates to the tax year ${year.beginning} to ${year.ending}, which is not a calendar year: the engine has yearly average rates only for calendar years.`,
    );
  }
  return fromLookup(yearlyAverageRate(currency, calendarYear));
}

/* The rate "in effect on the date the foreign corporation paid the tax": the H.10 rate of that day. */
export function paymentDateRate(currency: string, paidOn: string | undefined): RateResult {
  if (currency === US_DOLLAR) return 1;
  if (!isIsoDate(paidOn)) return WAITING;
  return fromLookup(dailyRate(currency, paidOn));
}

/* The rate as column (k) prints it: rounded to four places. */
export const printedRate = (rate: number): number => roundToPlaces(rate, RATE_PLACES);

/* Column (k) text: exactly four places, "108.8593", "1.0000". */
export function rateText(rate: number): string {
  const rounded = printedRate(rate);
  const whole = wholePart(rounded);
  const fraction = roundToPlaces((rounded - whole) * 10 ** RATE_PLACES, 0);
  return `${formatDollars(whole)}.${String(fraction).padStart(RATE_PLACES, "0")}`;
}
