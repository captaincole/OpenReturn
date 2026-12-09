/*
 * FTB 3554, New Employment Credit: the arithmetic, pure. Written by hand from
 * ca-3554-booklet-2025; the booklet's four examples are the unit tests
 * (tests/unit/state/ca/3554/lines.test.ts).
 */

import { atLeast, roundDollars, roundToPlaces, sum } from "../../../money.js";

/* "$16.50 per hour from January 1, 2025, through December 31, 2025" (ca-3554-booklet-2025::sec::f-minimum-wage::b01). */
export const CALIFORNIA_MINIMUM_WAGE_2025 = 16.5;

/* "Qualified wage must exceed: $24.75" for all other qualified taxpayers, 150% of $16.50 (::e-qualified-wages::b05). */
export const QUALIFIED_WAGE_FLOOR = 24.75;

/* "Qualified wage must exceed: $16.50" for a qualified SEAL taxpayer, 100% of $16.50 (::e-qualified-wages::b03). */
export const SEAL_QUALIFIED_WAGE_FLOOR = 16.5;

/* "Maximum qualified hourly wage: $57.75", 350% of $16.50 (::e-qualified-wages::b03, ::b05). */
export const MAXIMUM_QUALIFIED_HOURLY_WAGE = 57.75;

/* "multiplying the qualified wages for all qualified employees by 35%" (::e-qualified-wages::b01). */
export const APPLICABLE_CREDIT_PERCENTAGE = 0.35;

/* Lines 3 and 4: "not to exceed 2,000 hours per employee", "Divide line 3 by 2000" (the form; ::base-year::b02). */
export const FULL_TIME_HOURS_PER_YEAR = 2000;

/* Line 7: "Divide line 6 by 52" (the form). */
export const WEEKS_PER_YEAR = 52;

/*
 * "A reasonable way to do this would be to divide the annualized salary by
 * 2,000 hours" (::e-qualified-wages::b01); the DECISION in creditLines.ts.
 */
export const SALARY_HOURS_PER_YEAR = 2000;

/*
 * Lines 4, 7, 8, 12, 15, 16, 17 and 19: "enter the result as a decimal
 * (rounded to four decimal places)" (::base-year::b02, ::part-ii-available-credit::b01,
 * ::all-other-qualified-taxpayers::b01).
 */
export const DECIMAL_PLACES = 4;

/* Line 19: "not to exceed 1.0000" (the form). */
export const MAXIMUM_APPLICABLE_PERCENTAGE = 1;

/*
 * "Is hired on or after January 1, 2020" (::all-taxpayers::b01): the 60-month
 * period of qualified wages (::e-qualified-wages::b01) reaches 2025 only for
 * an employee hired on or after this date.
 */
export const EARLIEST_HIRE_DATE = "2020-01-01";

/* The first and last days of the 2025 taxable year (a calendar year). */
export const TAX_YEAR_START = "2025-01-01";
export const TAX_YEAR_END = "2025-12-31";

/* "a $5,000,000 limitation on the application of business credits" (::h-limitations::b01). */
export const BUSINESS_CREDIT_LIMIT = 5_000_000;

/* Line 25b: "If you are not a corporation, enter 0" (the form). The engine figures individual returns only. */
export const ASSIGNED_CREDIT_OF_AN_INDIVIDUAL = 0;

/* The Credit Table: "234 | Current Credits: New Employment | Form: FTB 3554 | Offset Tax in Section: A2" (ca-540-sched-p-inst-2025::sec::credit-table::b02). */
export const NEW_EMPLOYMENT_CREDIT_CODE = "234";
export const NEW_EMPLOYMENT_CREDIT_NAME = "New Employment";

/* "less than two million dollars ($2,000,000) during the previous taxable year" (::small-business-gross-receipts::b01). */
export const SMALL_BUSINESS_GROSS_RECEIPTS = 2_000_000;

/*
 * Line B: "Semiconductor manufacturing or semiconductor research and
 * development with a NAICS code that begins with 3344. Electric airplane
 * manufacturing with a NAICS Code that begins with 3364. Lithium production or
 * manufacturing of lithium batteries and the NAICS code of the business is
 * 212390, 325180, or 335910" (the form; ::seal-industries::b02).
 */
export const SEAL_CODE_PREFIXES = ["3344", "3364"] as const;
export const SEAL_CODES = ["212390", "325180", "335910"] as const;

/*
 * The excluded businesses: "Temporary Help | NAICS 561320", "Retail Trade
 * Services | NAICS Sector 44-45", "711110", "722511, 722513, 722514, and
 * 722515", "713210 and 721120", "722410" (::g-excluded-businesses::b02).
 */
export const EXCLUDED_CODE_PREFIXES = ["44", "45"] as const;
export const EXCLUDED_CODES = [
  "561320",
  "711110",
  "722511",
  "722513",
  "722514",
  "722515",
  "713210",
  "721120",
  "722410",
] as const;

/*
 * FTB 3554 PBA chart roll-up codes that combine an excluded NAICS code
 * (561320 Temporary Help, 711110 Theater Companies and Dinner Theaters,
 * 713210 Casinos; R&TC 17053.73(b)(14)(C)(i), (iii), (iv)) with non-excluded
 * industries (e.g., 561311, 711130, 713290).
 */
export const EXCLUDED_ROLLUP_PBA_CODES = ["561300", "711100", "713200"] as const;

/* A ratio of the form, to four decimal places. */
export const toFourPlaces = (value: number): number => roundToPlaces(value, DECIMAL_PLACES);

/* Line 3 or 11: the hours of the part-year hourly employees, each at most 2,000. */
export const cappedHours = (hours: readonly number[]): number =>
  sum(...hours.map((each) => Math.min(atLeast(0, each), FULL_TIME_HOURS_PER_YEAR)));

/* Line 6 or 14: the weeks of the part-year salaried employees. */
export const totalWeeks = (weeks: readonly number[]): number =>
  sum(...weeks.map((each) => atLeast(0, each)));

/* Line 4 or 12: "Divide line 3 by 2000". */
export const hourlyEquivalents = (hours: number): number =>
  toFourPlaces(hours / FULL_TIME_HOURS_PER_YEAR);

/* Line 7 or 15: "Divide line 6 by 52". */
export const salariedEquivalents = (weeks: number): number => toFourPlaces(weeks / WEEKS_PER_YEAR);

/* Line 8 or 16: "Add lines 1, 4 and 7" (or 9, 12 and 15). */
export const fullTimeEquivalents = (fullYear: number, hourly: number, salaried: number): number =>
  toFourPlaces(fullYear + hourly + salaried);

/* Line 17: "Subtract line 8 from line 16"; "it cannot be less than 0" (::example-3::b01). */
export const netIncrease = (line16: number, line8: number): number =>
  atLeast(0, toFourPlaces(line16 - line8));

/* Line 19: "Divide line 17 by line 18 (not to exceed 1.0000)". */
export const applicablePercentage = (line17: number, line18: number): number =>
  Math.min(MAXIMUM_APPLICABLE_PERCENTAGE, toFourPlaces(line17 / line18));

/*
 * Worksheet 1 column (d): "col. (b) – col. (c)", the hourly wage above the
 * floor, with the wage at most $57.75 ("does not exceed 350%",
 * ::e-qualified-wages::b01). Never below 0.
 */
export const qualifiedWagePerHour = (hourlyWage: number, floor: number): number =>
  atLeast(0, Math.min(hourlyWage, MAXIMUM_QUALIFIED_HOURLY_WAGE) - floor);

/* Worksheet 1 column (g): "col. (d) × col. (e) × col (f)", with cents. */
export const worksheetRowCredit = (perHour: number, hours: number): number =>
  perHour * atLeast(0, hours) * APPLICABLE_CREDIT_PERCENTAGE;

/* Line 20: Worksheet 1 line 2, "Round your answer to the nearest whole dollar amount" (::all-other-qualified-taxpayers::b01). */
export const tentativeCredit = (rows: readonly number[]): number => roundDollars(sum(...rows));

/* Line 21: "Multiply line 20 by line 19", to the nearest dollar. */
export const creditGenerated = (line20: number, line19: number): number =>
  roundDollars(line20 * line19);

/* Line 22: the K-1 credits, with cents while adding; only the total is rounded. */
export const passThroughTotal = (credits: readonly number[]): number =>
  roundDollars(sum(...credits));

/* Line 23: last year's line 26 in whole dollars. */
export const priorYearCarryover = (carryover: number): number =>
  roundDollars(atLeast(0, carryover));

/* Line 24: "Add line 21, line 22, and line 23"; a blank line counts 0. */
export const totalAvailable = (
  line21: number | undefined,
  line22: number | undefined,
  line23: number,
): number => sum(line21, line22, line23);

/* Line 26: "Add lines 25a, 25b, and 25c, subtract the result from line 24". */
export const carryoverToFutureYears = (
  line24: number,
  line25a: number,
  line25b: number,
  line25c: number,
): number => atLeast(0, line24 - sum(line25a, line25b, line25c));

/* Line 27: the stated recapture in whole dollars. */
export const recaptureOf = (recapture: number): number => roundDollars(atLeast(0, recapture));
