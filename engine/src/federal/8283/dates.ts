/*
 * The dates of a noncash gift: column (d), the day of the gift, and column
 * (e), "the approximate date you acquired the property" (irs-8283-inst-2025::sec::line-1::b03),
 * which may give only the month. Pure functions.
 */

import type { NoncashGiftFactValue } from "../../facts/index.js";

const VARIOUS = "various";
const LAST_DAY_OF_A_MONTH = 31;

export interface DayDate {
  year: number;
  month: number;
  day: number;
}

/* The first and the last day a date can be: one day, or a whole month. */
interface DateSpan {
  earliest: DayDate;
  latest: DayDate;
}

export const isVarious = (date: string): boolean => date.trim().toLowerCase() === VARIOUS;

const wholeNumbers = (text: string): number[] | undefined => {
  const parts = text.trim().split("/").map(Number);
  return parts.every(Number.isInteger) ? parts : undefined;
};

/* "MM/DD/YYYY" as the facts hold it; undefined for any other text. */
export function parseUsDate(text: string): DayDate | undefined {
  const parts = wholeNumbers(text);
  if (parts?.length !== 3) return undefined;
  const [month, day, year] = parts;
  return { year, month, day };
}

/* "MM/YYYY": an approximate date that names only the month. */
export function parseMonthYear(text: string): { year: number; month: number } | undefined {
  const parts = wholeNumbers(text);
  if (parts?.length !== 2) return undefined;
  const [month, year] = parts;
  return { year, month };
}

function spanOf(text: string): DateSpan | undefined {
  const day = parseUsDate(text);
  if (day) return { earliest: day, latest: day };
  const month = parseMonthYear(text);
  if (!month) return undefined;
  return { earliest: { ...month, day: 1 }, latest: { ...month, day: LAST_DAY_OF_A_MONTH } };
}

const dayIndex = (date: DayDate) => (date.year * 100 + date.month) * 100 + date.day;

const anniversary = (date: DayDate): number => dayIndex({ ...date, year: date.year + 1 });

/* From the dates alone: true or false when every day they allow agrees, else undefined. */
function heldOverOneYearByDates(gift: NoncashGiftFactValue): boolean | undefined {
  if (gift.dateAcquired === undefined) return undefined;
  if (isVarious(gift.dateAcquired)) return true;
  const acquired = spanOf(gift.dateAcquired);
  const given = spanOf(gift.contributionDate);
  if (!acquired || !given) return undefined;
  if (dayIndex(given.earliest) > anniversary(acquired.latest)) return true;
  if (dayIndex(given.latest) <= anniversary(acquired.earliest)) return false;
  return undefined;
}

/*
 * Held more than 1 year: given after the first anniversary of the day acquired,
 * as for a sale (federal/8949/partitionTrades.ts). "Various" is a group held at
 * least 12 months (irs-8283-inst-2025::sec::line-1::b04). A date that names
 * only the month settles it unless the gift falls in the anniversary month;
 * then, or with no date, the taxpayer's `heldOverOneYear` answers it.
 * Undefined when nothing tells.
 */
export function heldMoreThanOneYear(gift: NoncashGiftFactValue): boolean | undefined {
  return heldOverOneYearByDates(gift) ?? gift.heldOverOneYear;
}
