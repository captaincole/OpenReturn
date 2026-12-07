/*
 * Schedule O's own rules, pure: which parts a filer's categories complete,
 * the rows a section prints, an amount in whole U.S. dollars, and the date
 * of Section F item (b). Every other entry is the filer's stated answer.
 */

import { dailyRate } from "../../currency/rates.js";
import type { ForeignCorporationFilerCategory } from "../../facts/index.js";
import { dollarsFromForeign, roundDollars } from "../../money.js";
import { unsupported, type Unsupported } from "../../types.js";

/*
 * "Every U.S. citizen or resident described in Category 2 must complete
 * Part I. Every U.S. person described in Category 3 must complete Part II"
 * (irs-5471-inst-2025::sec::schedule-o::b01; the chart on page 8,
 * ::schedule-a::b01, rows "Separate Schedule O, Part I" and "Part II").
 */
export const PART_I_CATEGORIES: readonly ForeignCorporationFilerCategory[] = ["2"];
export const PART_II_CATEGORIES: readonly ForeignCorporationFilerCategory[] = ["3"];

export interface ScheduleOParts {
  partI: boolean;
  partII: boolean;
}

/*
 * The parts the filer's categories complete. The summary filing of a dormant
 * corporation "will satisfy the reporting requirements of sections 6038 and
 * 6046" with page 1 of Form 5471 only (::dormant-foreign-corporations::b01),
 * and Schedule O is the section 6046 return, so it completes neither part.
 * When Item D (final return) is checked on a non-dormant Form 5471, Schedule O
 * Part II is required even outside Category 3 (::item-d-final-year::b01).
 */
export function scheduleOParts(
  categories: readonly ForeignCorporationFilerCategory[],
  dormantSummaryFiling: boolean,
  finalReturn = false,
): ScheduleOParts {
  const any = (completers: readonly ForeignCorporationFilerCategory[]) =>
    !dormantSummaryFiling && categories.some((category) => completers.includes(category));
  return {
    partI: any(PART_I_CATEGORIES),
    partII: !dormantSummaryFiling && (any(PART_II_CATEGORIES) || finalReturn),
  };
}

/* The rows the form prints: Part I has 4, each section of Part II has 3 (irs-5471-scho-face-2025). */
export const PART_I_ROWS = 4;
export const SECTION_ROWS = 3;

/* The U.S. dollar code: an amount with no currency, or this one, is already in dollars. */
export const US_DOLLAR = "USD";

/*
 * An amount in whole U.S. dollars. A currency or a day with no rate is a gap.
 *
 * DECISION (2026-11-29, by the author, 5471-schedule-o-1): a row in another
 * currency takes the Federal Reserve H.10 rate of the row's date. The Form
 * 5471 instructions say "When translating amounts from functional currency to
 * U.S. dollars, you must use the method specified in these instructions"
 * (irs-5471-inst-2025::sec::other-reporting-requirements::b01), and the
 * Schedule O instructions specify none
 * (::section-c-acquisition-of-stock::b01, ::section-d-disposition-of-stock::b01);
 * the IRS accepts "any posted exchange rate that is used consistently"
 * (irs.gov yearly average rates page). The engine follows its rule for an
 * amount with a known date (docs/rule-decisions.md, row 10), because a
 * purchase, a gift or a transfer happens on one day.
 */
export function wholeDollars(
  amount: number,
  currency: string | undefined,
  isoDay: string,
): number | Unsupported {
  if (currency === undefined || currency === US_DOLLAR) return roundDollars(amount);
  const rate = dailyRate(currency, isoDay);
  if (!rate.ok) return unsupported(rate.gap);
  return roundDollars(dollarsFromForeign(amount, rate.rate));
}

/* A share count: whole shares, as the form prints them. */
export function wholeShares(count: number | undefined): number | undefined {
  return roundDollars(count);
}

/* The look-back of Section F item (b): "during the last 4 years". */
export const REORGANIZATION_LOOKBACK_YEARS = 4;

/* The day 4 years before the period end: a date after it, through the period end, is "during the last 4 years". */
export function lookbackStart(periodEnding: string): string {
  const year = Number(periodEnding.slice(0, 4)) - REORGANIZATION_LOOKBACK_YEARS;
  return `${String(year).padStart(4, "0")}${periodEnding.slice(4)}`;
}

/*
 * Section F item (b): "List the date of any reorganization of the foreign
 * corporation that occurred during the last 4 years while any U.S. person
 * held 10% or more ... If there is more than one such date, use the most
 * recent date. However, do not enter a date for which information was
 * reported in Section E. Instead, enter the date (if any) of any
 * reorganization prior to that date (if it is within the last 4 years)"
 * (irs-5471-inst-2025::sec::section-f-additional-information::b01).
 * The 4 years end with the corporation's annual accounting period
 * (QUESTIONS.md). Dates compare as YYYY-MM-DD text.
 */
export function reorganizationDateToList(
  reorganizationDates: readonly string[],
  sectionEDates: readonly string[],
  periodEnding: string,
): string | undefined {
  const start = lookbackStart(periodEnding);
  const inWindow = reorganizationDates.filter((date) => date > start && date <= periodEnding);
  const notInSectionE = inWindow.filter((date) => !sectionEDates.includes(date));
  const sorted = [...notInSectionE].sort();
  return sorted[sorted.length - 1];
}
