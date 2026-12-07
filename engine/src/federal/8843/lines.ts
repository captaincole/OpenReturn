/*
 * Form 8843: the day counts and the yes-or-no lines, as pure functions. The
 * form computes no tax. Its numbers are days, so nothing here rounds: the test
 * weighs 2024 by 1/3 and 2023 by 1/6, and the sums are compared in sixths of a
 * day.
 */

/*
 * The substantial presence test: "at least 31 days during 2025; and 183 days
 * during the period 2025, 2024, and 2023, counting all the days of physical
 * presence in 2025 but only 1/3 the number of days of presence in 2024 and
 * only 1/6 the number of days in 2023"
 * (irs-8843-form-2025::sec::substantial-presence-test::b01).
 */
export const CURRENT_YEAR_MINIMUM_DAYS = 31;
export const THREE_YEAR_MINIMUM_DAYS = 183;
const SIXTHS_PER_DAY = 6;
const SIXTHS_OF_A_2024_DAY = 2;
const SIXTHS_OF_A_2023_DAY = 1;

/* Line 8: "any part of 2 of the preceding 6 calendar years (2019 through 2024)" (face-part-ii::b01). */
export const PRECEDING_YEARS_FIRST = 2019;
export const PRECEDING_YEARS_LAST = 2024;
export const TEACHER_LIMIT_YEARS = 2;
/* The Exception, condition 1: "3 (or fewer) of the 6 prior calendar years" (part-ii-teachers-and-trainees-2::b02). */
export const TEACHER_EXCEPTION_MOST_YEARS = 3;
/* Line 12: "for any part of more than 5 calendar years" (face-part-iii::b01). */
export const STUDENT_LIMIT_YEARS = 5;
export const TAX_YEAR = 2025;
/*
 * Transition rule: stated periods of exempt status apply only to periods
 * occurring after 1984 (26 CFR § 301.7701(b)-3(b)(7)(iv)).
 */
export const FIRST_EXEMPT_YEAR = 1985;

export interface DaysOfPresence {
  daysPresent2025: number;
  daysPresent2024: number;
  daysPresent2023: number;
  /* Line 4b as the form prints it: the days this form leaves out of 2025. */
  daysExcluded2025: number;
  otherDaysNotCounted2025: number;
  daysNotCounted2024: number;
  daysNotCounted2023: number;
}

export interface SubstantialPresence {
  counted2025: number;
  counted2024: number;
  counted2023: number;
  /* counted2025 + counted2024 / 3 + counted2023 / 6, in sixths of a day. */
  weightedSixths: number;
  met: boolean;
}

/* The days a year counts: the days present less the days the test leaves out, never below 0. */
export const countedDays = (present: number, notCounted: number): number =>
  Math.max(0, present - notCounted);

export function substantialPresence(days: DaysOfPresence): SubstantialPresence {
  const counted2025 = countedDays(
    days.daysPresent2025,
    days.daysExcluded2025 + days.otherDaysNotCounted2025,
  );
  const counted2024 = countedDays(days.daysPresent2024, days.daysNotCounted2024);
  const counted2023 = countedDays(days.daysPresent2023, days.daysNotCounted2023);
  const weightedSixths =
    counted2025 * SIXTHS_PER_DAY +
    counted2024 * SIXTHS_OF_A_2024_DAY +
    counted2023 * SIXTHS_OF_A_2023_DAY;
  const met =
    counted2025 >= CURRENT_YEAR_MINIMUM_DAYS &&
    weightedSixths >= THREE_YEAR_MINIMUM_DAYS * SIXTHS_PER_DAY;
  return { counted2025, counted2024, counted2023, weightedSixths, met };
}

/* The weighted total in days (180 in the Pub. 519 example); a fraction stays a fraction. */
export const weightedDays = (presence: SubstantialPresence): number =>
  presence.weightedSixths / SIXTHS_PER_DAY;

/* The distinct calendar years after 1984 and before 2025 in the list (26 CFR § 301.7701(b)-3(b)(7)(iv)). */
const priorYears = (years: readonly number[]): number[] =>
  [...new Set(years)].filter((year) => year >= FIRST_EXEMPT_YEAR && year < TAX_YEAR);

/* The years of the list that fall in the 6 preceding calendar years, 2019 to 2024. */
export const exemptPrecedingYears = (years: readonly number[]): number =>
  priorYears(years).filter((year) => year >= PRECEDING_YEARS_FIRST && year <= PRECEDING_YEARS_LAST)
    .length;

/* Line 8: Yes when exempt as a teacher, trainee or student for any part of 2 of 2019 to 2024. */
export const line8Yes = (years: readonly number[]): boolean =>
  exemptPrecedingYears(years) >= TEACHER_LIMIT_YEARS;

/*
 * DECISION (2026-11-28, by the author, 8843-1): line 12 counts 2025. The form
 * asks "Were you exempt as a teacher, trainee, or student for any part of more
 * than 5 calendar years?" (irs-8843-form-2025::sec::face-part-iii::b01), with
 * no "preceding", where line 8 says "the preceding 6 calendar years (2019
 * through 2024)" (face-part-ii::b01). Read with the prior years only, a
 * student would be exempt for 6 years; the statute stops the exemption "For
 * any calendar year after the 5th calendar year for which an individual was an
 * exempt individual" (usc-26-2025::sec::s7701::b-5-E). The engine counts the
 * prior years and 2025, so a student's 6th year is Yes.
 */
export const line12Yes = (years: readonly number[]): boolean =>
  priorYears(years).length + 1 > STUDENT_LIMIT_YEARS;

/*
 * A teacher or trainee may exclude the days unless line 8 is Yes. With Yes,
 * only under the Exception: 3 or fewer of the 6 prior years, and the foreign
 * employer conditions (part-ii-teachers-and-trainees-2::b02, b03). undefined:
 * the answer about the foreign employer is still needed.
 */
export function teacherMayExclude(
  years: readonly number[],
  foreignEmployerException: boolean | undefined,
): boolean | undefined {
  if (!line8Yes(years)) return true;
  if (exemptPrecedingYears(years) > TEACHER_EXCEPTION_MOST_YEARS) return false;
  return foreignEmployerException;
}

/*
 * A student may exclude the days unless line 12 is Yes; with Yes, only when the
 * student establishes no intent to reside permanently (part-iii-students-2::b01).
 */
export function studentMayExclude(
  years: readonly number[],
  noIntentToResidePermanently: boolean | undefined,
): boolean | undefined {
  if (!line12Yes(years)) return true;
  return noIntentToResidePermanently;
}

/* Line 4b as printed: the days claimed, or 0 when the person may not exclude them. */
export const line4b = (claimed: number, mayExclude: boolean): number => (mayExclude ? claimed : 0);

export type Residency2025 = "resident_all_year" | "nonresident" | "dual_status";

/* The residency starting date that makes a first year of residency a whole year. */
export const FIRST_DAY_OF_TAX_YEAR = `${TAX_YEAR}-01-01`;
const LAST_DAY_OF_PREVIOUS_YEAR = `${TAX_YEAR - 1}-12-31`;
const LAST_DAY_OF_TAX_YEAR = `${TAX_YEAR}-12-31`;
const MS_PER_DAY = 86_400_000;

function utcDayMs(iso: string): number {
  const [year, month, day] = iso.split("-").map(Number);
  return Date.UTC(year!, month! - 1, day!);
}

/*
 * Maximum 2025 days excludable for a medical condition: the days in
 * (intendedDepartureDate, actualDepartureDate] ∩ [2025-01-01, 2025-12-31]
 * (26 CFR § 301.7701(b)-3(c)(1), (c)(4) Examples 1–2).
 */
export function medicalMaxExcludedDays(
  intendedDepartureDate: string,
  actualDepartureDate: string,
): number {
  const start =
    intendedDepartureDate > LAST_DAY_OF_PREVIOUS_YEAR
      ? intendedDepartureDate
      : LAST_DAY_OF_PREVIOUS_YEAR;
  const end =
    actualDepartureDate < LAST_DAY_OF_TAX_YEAR ? actualDepartureDate : LAST_DAY_OF_TAX_YEAR;
  return Math.max(0, (utcDayMs(end) - utcDayMs(start)) / MS_PER_DAY);
}

/*
 * Which return the form goes with. Not met: a nonresident alien for 2025. Met:
 * a resident to December 31 unless residency ends in 2025; else a dual-status
 * year (dual-status-aliens::b01). The residency starts on January 1 when the
 * person was a resident during 2024
 * (irs-pub-519-2025::sec::department-of-the-treasury-3::b02); else on the
 * residency starting date, "generally the first day you are present in the
 * United States during that calendar year"
 * (irs-pub-519-2025::sec::first-year-of-residency::b01), so a starting date of
 * January 1 is a resident all year too. undefined: the 2024 answer, or for a
 * first year the starting date, is still needed.
 */
export function residency2025(
  met: boolean,
  residentDuring2024: boolean | undefined,
  residencyEndsIn2025: boolean,
  startsJanuary1?: boolean,
): Residency2025 | undefined {
  if (!met) return "nonresident";
  if (residentDuring2024 === undefined) return undefined;
  if (residencyEndsIn2025) return "dual_status";
  if (residentDuring2024) return "resident_all_year";
  if (startsJanuary1 === undefined) return undefined;
  return startsJanuary1 ? "resident_all_year" : "dual_status";
}
