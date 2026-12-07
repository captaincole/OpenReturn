/*
 * Form 2555's dates and location rules: the qualifying period (lines 31 and 38),
 * non-foreign places (26 CFR 1.911-2(g)-(h)), foreign tax-home intervals, and
 * the two tests' time rules. Dates are "MM/DD/YYYY" (facts/kinds/foreignEarnedIncome.ts).
 */

import { isoDayOf } from "../../currency/rates.js";
import type { ForeignEarnedIncomeFactValue, PhysicalPresence } from "../../facts/index.js";
import { sum } from "../../money.js";

const DAY_MS = 86_400_000;
const YEAR_START = "2025-01-01";
const YEAR_END = "2025-12-31";
const OPEN_END = "9999-12-31";
/* "at least 330 full days during any period of 12 months in a row" (irs-2555-inst-2025::sec::part-iii-taxpayers-qualifying-under::b01). */
export const PHYSICAL_PRESENCE_DAYS = 330;

const UNITED_STATES_NAMES = new Set([
  "united states",
  "u.s.",
  "u.s",
  "us",
  "usa",
  "u.s.a.",
  "u.s.a",
  "united states of america",
]);

const US_CITIZENSHIP_NAMES = new Set([
  ...UNITED_STATES_NAMES,
  "u.s. citizen",
  "us citizen",
  "united states citizen",
]);

/*
 * Non-foreign places under 26 CFR 1.911-2(g)-(h) and Form 2555 General Information:
 * the United States (states + DC), U.S. territories (Puerto Rico, Guam, USVI,
 * American Samoa, CNMI), the Antarctic region, and international waters/airspace.
 * "Georgia" is omitted from bare state names to avoid colliding with the country Georgia.
 */
const NON_FOREIGN_PLACES = new Set([
  ...UNITED_STATES_NAMES,
  "district of columbia",
  "washington, d.c.",
  "washington d.c.",
  "washington dc",
  "d.c.",
  "dc",
  "puerto rico",
  "pr",
  "guam",
  "gu",
  "u.s. virgin islands",
  "us virgin islands",
  "united states virgin islands",
  "usvi",
  "vi",
  "american samoa",
  "as",
  "northern mariana islands",
  "commonwealth of the northern mariana islands",
  "cnmi",
  "mp",
  "u.s. territory",
  "u.s. territories",
  "united states territory",
  "united states territories",
  "u.s. possession",
  "u.s. possessions",
  "antarctica",
  "antarctic",
  "antarctic region",
  "international waters",
  "international airspace",
  "high seas",
  "at sea",
  "open sea",
  "alabama",
  "alaska",
  "arizona",
  "arkansas",
  "california",
  "colorado",
  "connecticut",
  "delaware",
  "florida",
  "hawaii",
  "idaho",
  "illinois",
  "indiana",
  "iowa",
  "kansas",
  "kentucky",
  "louisiana",
  "maine",
  "maryland",
  "massachusetts",
  "michigan",
  "minnesota",
  "mississippi",
  "missouri",
  "montana",
  "nebraska",
  "nevada",
  "new hampshire",
  "new jersey",
  "new mexico",
  "new york",
  "north carolina",
  "north dakota",
  "ohio",
  "oklahoma",
  "oregon",
  "pennsylvania",
  "rhode island",
  "south carolina",
  "south dakota",
  "tennessee",
  "texas",
  "utah",
  "vermont",
  "virginia",
  "washington",
  "west virginia",
  "wisconsin",
  "wyoming",
]);

const NON_FOREIGN_PHRASES = [
  /\bunited\s+states(?:\s+of\s+america)?\b/,
  /\bpuerto\s+rico\b/,
  /\bguam\b/,
  /\bamerican\s+samoa\b/,
  /\bnorthern\s+mariana\s+islands?\b/,
  /\b(?:u\.?s\.?|united\s+states)\s+virgin\s+islands?\b/,
  /\busvi\b/,
  /\bcnmi\b/,
  /\bu\.?s\.?\s+territor(?:y|ies)\b/,
  /\bantarctic(?:a|\s+region)?\b/,
  /\binternational\s+(?:waters|airspace)\b/,
  /\bhigh\s+seas\b/,
];

const timeOf = (isoDay: string) => Date.parse(`${isoDay}T00:00:00Z`);
const isoOf = (time: number) => new Date(time).toISOString().slice(0, 10);
const previousDay = (isoDay: string) => isoOf(timeOf(isoDay) - DAY_MS);
const nextDay = (isoDay: string) => isoOf(timeOf(isoDay) + DAY_MS);
const later = (left: string, right: string) => (left > right ? left : right);
const earlier = (left: string, right: string) => (left < right ? left : right);

const normalizePlace = (place: string) => place.trim().toLowerCase().replace(/\s+/g, " ");

/*
 * True when `location` is NOT a foreign country under 26 CFR 1.911-2(g)-(h)
 * and Form 2555 General Information: the U.S., U.S. territories, Antarctica,
 * international waters/high seas, or blank.
 */
export function isNonForeignLocation(location: string): boolean {
  const normalized = normalizePlace(location);
  if (normalized === "") return true;
  if (NON_FOREIGN_PLACES.has(normalized)) return true;
  const lastSegment = normalized.split(",").at(-1)?.trim() ?? "";
  if (NON_FOREIGN_PLACES.has(lastSegment)) return true;
  if (NON_FOREIGN_PHRASES.some((pattern) => pattern.test(normalized))) return true;
  return !/\bbritish\b/.test(normalized) && /\bvirgin\s+islands?\b/.test(normalized);
}

/* True when line 7 names United States citizenship (including dual citizenship naming the U.S.). */
export function isUnitedStatesCitizenship(citizenship: string): boolean {
  const normalized = normalizePlace(citizenship);
  if (US_CITIZENSHIP_NAMES.has(normalized)) return true;
  return normalized.split(/[,/&]|\band\b/).some((part) => US_CITIZENSHIP_NAMES.has(part.trim()));
}

/* True when a stay, tax home, address, or principal country names Cuba (IRC section 911(d)(8)). */
export function isCubaLocation(location: string | undefined): boolean {
  return location !== undefined && /\bcuba\b/i.test(location);
}

/* The days from `from` through `through`, both counted; 0 when `through` is before `from`. */
export function daysFromThrough(from: string, through: string): number {
  const days = (timeOf(through) - timeOf(from)) / DAY_MS + 1;
  return days > 0 ? days : 0;
}

/* The day a period of 12 months in a row ends, when it starts on `from`: one day before the same date a year later. */
function twelveMonthsEnd(from: string): string {
  const [year, month, day] = from.split("-");
  const nextYear = `${Number(year) + 1}-${month}-${day}`;
  return isoOf(timeOf(nextYear) - DAY_MS);
}

/*
 * Line 16: "The 12-month period on which the physical presence test is based
 * must include 365 days (366 days during a leap year), part of which must be
 * in 2025" (irs-2555-inst-2025::sec::line-16::b01).
 */
export function isTwelveMonthPeriod(presence: PhysicalPresence): boolean {
  const from = isoDayOf(presence.from);
  const through = isoDayOf(presence.through);
  if (from === undefined || through === undefined) return false;
  return twelveMonthsEnd(from) === through && from <= YEAR_END && through >= YEAR_START;
}

export interface DateInterval {
  from: string;
  through: string;
}

export type TaxHomeIntervals =
  { kind: "ok"; intervals: DateInterval[] } | { kind: "none" } | { kind: "waiting" };

/*
 * Contiguous ISO-day intervals during which the taxpayer maintained a tax home
 * in a foreign country (line 9). Non-foreign tax homes (U.S., territories,
 * Antarctica, international waters) end any prior foreign tax-home interval.
 */
export function foreignTaxHomeIntervals(value: ForeignEarnedIncomeFactValue): TaxHomeIntervals {
  if (value.taxHomes.length === 0) return { kind: "none" };
  const parsed: Array<{ day: string; foreign: boolean; order: number }> = [];
  for (let i = 0; i < value.taxHomes.length; i++) {
    const home = value.taxHomes[i]!;
    const day = isoDayOf(home.established);
    if (day === undefined) return { kind: "waiting" };
    parsed.push({ day, foreign: !isNonForeignLocation(home.location), order: i });
  }
  parsed.sort((left, right) =>
    left.day === right.day ? left.order - right.order : left.day < right.day ? -1 : 1,
  );
  // If two entries share the same date, the later entry in line 9 supersedes the earlier one.
  const deduped: Array<{ day: string; foreign: boolean }> = [];
  for (const entry of parsed) {
    const prev = deduped.at(-1);
    if (prev && prev.day === entry.day) {
      deduped[deduped.length - 1] = { day: entry.day, foreign: entry.foreign };
    } else {
      deduped.push({ day: entry.day, foreign: entry.foreign });
    }
  }
  const intervals: DateInterval[] = [];
  for (let i = 0; i < deduped.length; i++) {
    const current = deduped[i]!;
    if (!current.foreign) continue;
    const from = current.day;
    const through = i + 1 < deduped.length ? previousDay(deduped[i + 1]!.day) : OPEN_END;
    if (from > through) continue;
    const last = intervals.at(-1);
    if (last && nextDay(last.through) >= from) {
      last.through = later(last.through, through);
    } else {
      intervals.push({ from, through });
    }
  }
  return intervals.length === 0 ? { kind: "none" } : { kind: "ok", intervals };
}

/* True when a single contiguous foreign tax-home interval covers [from, through]. */
export function taxHomeCoversPeriod(
  from: string,
  through: string,
  intervals: readonly DateInterval[],
): boolean {
  return intervals.some((interval) => interval.from <= from && interval.through >= through);
}

/* Total calendar days in [from, through] that fall inside `intervals`. */
function overlapDays(from: string, through: string, intervals: readonly DateInterval[]): number {
  if (from > through) return 0;
  let total = 0;
  for (const interval of intervals) {
    const start = later(from, interval.from);
    const end = earlier(through, interval.through);
    if (start <= end) total += daysFromThrough(start, end);
  }
  return total;
}

/*
 * The full days in foreign countries during the period: line 18 column (d) of
 * every stay in a foreign country (excluding the U.S., U.S. territories,
 * Antarctica, and international waters under 26 CFR 1.911-2(g)-(h)), or the
 * whole period when no stay is listed ("Physically present in a foreign country
 * or countries for the entire 12-month period", irs-2555-face-2025::sec::face-part-iii::b01).
 */
export function fullDaysAbroad(presence: PhysicalPresence): number {
  const stays = presence.stays ?? [];
  if (stays.length === 0) {
    if (
      presence.principalCountry !== undefined &&
      isNonForeignLocation(presence.principalCountry)
    ) {
      return 0;
    }
    const from = isoDayOf(presence.from);
    const through = isoDayOf(presence.through);
    return from && through ? daysFromThrough(from, through) : 0;
  }
  return sum(
    ...stays.filter((stay) => !isNonForeignLocation(stay.country)).map((stay) => stay.fullDays),
  );
}

/*
 * Full days in foreign countries during the 12-month period while maintaining a
 * foreign tax home (26 CFR 1.911-2(a)(1)(ii) and 1.911-3(d)(3)).
 */
export function fullDaysAbroadWithTaxHome(
  presence: PhysicalPresence,
  intervals: readonly DateInterval[],
): number {
  const periodFrom = isoDayOf(presence.from);
  const periodThrough = isoDayOf(presence.through);
  if (periodFrom === undefined || periodThrough === undefined) return 0;
  const stays = presence.stays ?? [];
  if (stays.length === 0) {
    if (
      presence.principalCountry !== undefined &&
      isNonForeignLocation(presence.principalCountry)
    ) {
      return 0;
    }
    return overlapDays(periodFrom, periodThrough, intervals);
  }
  return sum(
    ...stays
      .filter((stay) => !isNonForeignLocation(stay.country))
      .map((stay) => {
        const stayFrom = isoDayOf(stay.arrived);
        const stayThrough = isoDayOf(stay.left);
        const winFrom = stayFrom === undefined ? periodFrom : later(stayFrom, periodFrom);
        const winThrough =
          stayThrough === undefined ? periodThrough : earlier(stayThrough, periodThrough);
        if (winFrom > winThrough) return 0;
        if (taxHomeCoversPeriod(winFrom, winThrough, intervals)) return stay.fullDays;
        return Math.min(stay.fullDays, overlapDays(winFrom, winThrough, intervals));
      }),
  );
}

/*
 * The bona fide residence test needs "an uninterrupted period that includes an
 * entire tax year" (irs-2555-inst-2025::sec::part-ii-taxpayers-qualifying-under::b01).
 * A residence that ended before covering a whole calendar year fails it; one
 * that "Continues" is taken as the taxpayer states it.
 */
export function coversWholeYear(began: string, ended: string | undefined): boolean {
  const start = isoDayOf(began);
  if (start === undefined) return false;
  if (ended === undefined) return true;
  const end = isoDayOf(ended);
  if (end === undefined) return false;
  const startYear = Number(start.slice(0, 4));
  const firstFullYear = start.slice(5) === "01-01" ? startYear : startYear + 1;
  return end >= `${firstFullYear}-12-31`;
}

/*
 * The test's period as ISO days; undefined when a date is not a calendar date.
 * Not clamped to the tax-home established date: under 26 CFR 1.911-3(d)(3), a
 * qualifying 12-month physical-presence period includes days without a foreign
 * tax home once >=330 foreign days with a foreign tax home are met, and under
 * 26 CFR 1.911-2(a)(1)(i) bona fide residence requires a foreign tax home
 * throughout the residence period (enforced in qualifies.ts).
 */
function testPeriod(
  value: ForeignEarnedIncomeFactValue,
): { from: string; through: string } | undefined {
  if (value.qualifyingPeriod) {
    const from = isoDayOf(value.qualifyingPeriod.from);
    const through = isoDayOf(value.qualifyingPeriod.through);
    return from && through ? { from, through } : undefined;
  }
  const residence = value.bonaFideResidence;
  const presence = value.physicalPresence;
  const from = isoDayOf(residence?.began ?? presence?.from);
  const through = residence
    ? residence.ended === undefined
      ? YEAR_END
      : isoDayOf(residence.ended)
    : isoDayOf(presence?.through);
  if (from === undefined || through === undefined) return undefined;
  return { from, through };
}

/*
 * Line 31 / Line 38: the number of days in the qualifying period that fall
 * within the 2025 tax year (irs-2555-inst-2025::sec::line-31::b01; 26 CFR
 * 1.911-3(d)(3)). Undefined when a date is not a calendar date.
 */
export function qualifyingDays(value: ForeignEarnedIncomeFactValue): number | undefined {
  const period = testPeriod(value);
  if (period === undefined) return undefined;
  return daysFromThrough(later(period.from, YEAR_START), earlier(period.through, YEAR_END));
}
