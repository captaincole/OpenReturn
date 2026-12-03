/*
 * The term of a sale from its dates: Part I (short-term) or Part II
 * (long-term). Long-term means "held for more than 1 year" (26 U.S.C.
 * 1222(3)); "To figure the holding period, begin counting on the day after you
 * received the property and include the day you disposed of it"
 * (irs-8949-inst-2025::sec::short-term-or-long-term::b01). The day count is
 * heldMoreThanOneYear (4797/dates.ts), the one rule for every form.
 */

import { INHERITED } from "../../facts/index.js";
import { heldMoreThanOneYear } from "../4797/dates.js";

export type Term = "short" | "long";

interface DateParts {
  month: number;
  day: number;
  /* As printed: two or four digits. */
  year: number;
  twoDigitYear: boolean;
}

const CENTURY = 100;
const FIRST_YEAR_OF_THIS_CENTURY = 2000;

function isDigits(text: string): boolean {
  return text.length > 0 && [...text].every((char) => char >= "0" && char <= "9");
}

/* "MM/DD/YYYY" or "MM/DD/YY" as the broker prints it; undefined for anything else. */
function printedDateParts(text: string): DateParts | undefined {
  const parts = text.trim().split("/");
  if (parts.length !== 3 || !parts.every(isDigits)) return undefined;
  const [month, day, year] = parts.map(Number) as [number, number, number];
  const yearDigits = parts[2]!.length;
  if (yearDigits !== 2 && yearDigits !== 4) return undefined;
  return { month, day, year, twoDigitYear: yearDigits === 2 };
}

/*
 * A two-digit year is the latest year with those digits that is not after
 * `latest`: property sold in 2025 and acquired "06/15/98" was acquired in
 * 1998, not 2098, since it was acquired before it was sold.
 */
function fullYear(parts: DateParts, latest: number): number {
  if (!parts.twoDigitYear) return parts.year;
  const sameCentury = latest - (latest % CENTURY) + parts.year;
  return sameCentury <= latest ? sameCentury : sameCentury - CENTURY;
}

/* YYYY-MM-DD, or undefined when the parts are not a day of the calendar (02/30). */
function isoDate(year: number, month: number, day: number): string | undefined {
  const date = new Date(Date.UTC(year, month - 1, day));
  const valid =
    date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
  if (!valid) return undefined;
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${year}-${pad(month)}-${pad(day)}`;
}

/*
 * Inherited property: "report the disposition as a long-term gain (or loss)
 * regardless of how long you held the property"
 * (irs-8949-inst-2025::sec::short-term-or-long-term::b02; 26 U.S.C. 1223(9)),
 * and "Enter "INHERITED" in column (b)" (sec::part-ii::b16).
 */
function isInherited(dateAcquired: string): boolean {
  return dateAcquired.trim().toUpperCase() === INHERITED;
}

/*
 * The term the dates settle, or undefined when they cannot: an acquisition
 * date that is blank or "VARIOUS" ("you must still report the short-term gain
 * (or loss) on the sale on Part I and the long-term gain (or loss) on Part
 * II", sec::part-ii::b16), or a date that is not one. A two-digit year of sale
 * is in this century: the sales of a 2025 return are.
 */
export function termOfDates(
  dateAcquired: string | undefined,
  dateSold: string | undefined,
): Term | undefined {
  if (dateAcquired !== undefined && isInherited(dateAcquired)) return "long";
  /* A stored fact can lack the date of sale, whatever its type says: then the dates settle nothing. */
  const soldParts = dateSold === undefined ? undefined : printedDateParts(dateSold);
  const acquiredParts = dateAcquired === undefined ? undefined : printedDateParts(dateAcquired);
  if (soldParts === undefined || acquiredParts === undefined) return undefined;
  const soldYear = fullYear(soldParts, FIRST_YEAR_OF_THIS_CENTURY + CENTURY - 1);
  const sold = isoDate(soldYear, soldParts.month, soldParts.day);
  const acquired = isoDate(
    fullYear(acquiredParts, soldYear),
    acquiredParts.month,
    acquiredParts.day,
  );
  if (sold === undefined || acquired === undefined) return undefined;
  return heldMoreThanOneYear(acquired, sold) ? "long" : "short";
}
