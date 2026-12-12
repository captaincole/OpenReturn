/*
 * Holding periods for Form 4797, from YYYY-MM-DD dates. Plain integer math on
 * the date parts: no rounding of money is involved.
 */

import { INHERITED, type LivestockKind } from "../../facts/kinds/businessPropertySale.js";

interface DateParts {
  year: number;
  month: number;
  day: number;
}

const partsOf = (date: string): DateParts => {
  const [year, month, day] = date.split("-").map(Number);
  return { year: year ?? 0, month: month ?? 0, day: day ?? 0 };
};

const DAYS_TO_ADD = 1;

/* The day after a date, YYYY-MM-DD. */
export function dayAfter(date: string): string {
  const { year, month, day } = partsOf(date);
  return new Date(Date.UTC(year, month - 1, day + DAYS_TO_ADD)).toISOString().slice(0, 10);
}

/*
 * Held more than 1 year: "begin counting on the day after you received the
 * property and include the day you disposed of it"
 * (irs-4797-inst-2025::sec::part-i::b01). So a sale on the first anniversary is
 * 1 year exactly, and the day after it is more. Inherited property counts as
 * held more than 1 year.
 */
export function heldMoreThanOneYear(dateAcquired: string, dateSold: string): boolean {
  if (dateAcquired === INHERITED) return true;
  const acquired = partsOf(dateAcquired);
  const anniversary = `${acquired.year + 1}-${dateAcquired.slice(5)}`;
  return dateSold > anniversary;
}

const MONTHS_PER_YEAR = 12;

/*
 * Full months from one date to another, counted to the same day of a later
 * month (Form 8828's months from the closing date). Section 1250's full months
 * count the day of the sale: fullMonthsHeld.
 */
export function fullMonthsBetween(start: string, end: string): number {
  const from = partsOf(start);
  const to = partsOf(end);
  const months = (to.year - from.year) * MONTHS_PER_YEAR + (to.month - from.month);
  return to.day < from.day ? months - 1 : months;
}

const isoOf = (year: number, month: number, day: number): string =>
  new Date(Date.UTC(year, month - 1, day)).toISOString().slice(0, 10);

/*
 * The date that corresponds to `start` a number of months later: the same day
 * of that month, or the first day of the month after when that month is
 * shorter. A full month ends the day before it.
 */
function correspondingDate(start: DateParts, months: number): string {
  const sameDay = isoOf(start.year, start.month + months, start.day);
  const firstOfMonth = isoOf(start.year, start.month + months, 1);
  return sameDay.slice(0, 7) === firstOfMonth.slice(0, 7)
    ? sameDay
    : isoOf(start.year, start.month + months + 1, 1);
}

/*
 * Full months held on the day of the sale, for the section 1250 percentage and
 * the livestock holding periods. The holding period "shall begin on the day
 * after the date of its acquisition ... if a taxpayer purchases section 1250
 * property on January 1, 1965 ... If he sells the property on October 1, 1966,
 * the holding period on the day of the sale is 21 full months"
 * (cfr-26-2025::sec::s1.1250-4::b-1). A full month runs from a date to "the
 * date before the corresponding date" in a later month, or to the last day of
 * a month that has no corresponding date (cfr-26-2025::sec::s1.1250-1::d-4).
 * So n full months are held once the day after `end` reaches the date n months
 * after the start.
 */
export function fullMonthsHeld(dateAcquired: string, end: string): number {
  const start = partsOf(dayAfter(dateAcquired));
  const after = dayAfter(end);
  const next = partsOf(after);
  const months = (next.year - start.year) * MONTHS_PER_YEAR + (next.month - start.month);
  return correspondingDate(start, months) <= after ? months : months - 1;
}

/*
 * Held for a number of months or more from the date of acquisition (section
 * 1231(b)(3)), counted as the full months of fullMonthsHeld: "begin counting on
 * the day after you received the property and include the day you disposed of
 * it" (irs-4797-inst-2025::sec::part-i::b01).
 */
export function heldAtLeastMonths(dateAcquired: string, dateSold: string, months: number): boolean {
  return fullMonthsHeld(dateAcquired, dateSold) >= months;
}

/* Full years from one date to another, and whether part of a year is left over. */
export function yearsBetween(start: string, end: string): { full: number; partYear: boolean } {
  const from = partsOf(start);
  const to = partsOf(end);
  const beforeAnniversary = to.month < from.month || (to.month === from.month && to.day < from.day);
  const full = to.year - from.year - (beforeAnniversary ? 1 : 0);
  return { full, partYear: `${from.year + full}-${start.slice(5)}` !== end };
}

/* "mo., day, yr.": MM/DD/YYYY, or INHERITED as the instructions say to enter it. */
export function printedDate(date: string): string {
  if (date === INHERITED) return INHERITED;
  const { year, month, day } = partsOf(date);
  return `${String(month).padStart(2, "0")}/${String(day).padStart(2, "0")}/${year}`;
}

/*
 * The months an animal held for draft, breeding, dairy or sporting purposes is
 * held before its sale is a section 1231 transaction: cattle and horses "held
 * for 24 months or more from acquisition date", other livestock 12 months or
 * more (irs-4797-inst-2025::sec::part-i::b01). Poultry never: "Livestock does
 * not include poultry" (part-i::b02), and section 1231(b)(3): "Such term does
 * not include poultry".
 */
const LIVESTOCK_MONTHS: Record<LivestockKind, number | undefined> = {
  cattle_or_horse: 24,
  other_livestock: 12,
  poultry: undefined,
};

/*
 * Held long enough for section 1231: more than 1 year, or an animal's months
 * (an inherited one counts as more than 1 year). The one rule for Form 4797
 * and every form that sends a business sale's gain to it (Form 6252 line 26).
 */
export function heldForSection1231Period(
  dateAcquired: string,
  dateSold: string,
  animal: LivestockKind | undefined,
): boolean {
  if (animal === undefined) return heldMoreThanOneYear(dateAcquired, dateSold);
  const months = LIVESTOCK_MONTHS[animal];
  if (months === undefined) return false;
  if (dateAcquired === INHERITED) return true;
  return heldAtLeastMonths(dateAcquired, dateSold, months);
}
