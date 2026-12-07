/*
 * FTB 3831, Homeless Hiring Tax Credit: the arithmetic, pure. Written by hand
 * from ca-3831-form-2025; the form's one example is a unit test
 * (tests/unit/state/ca/3831/lines.test.ts).
 */

import { atLeast, roundDollars, sum } from "../../../money.js";

/*
 * The Credit amounts chart (ca-3831-form-2025::sec::credit-amount::b01):
 * "0 - 499 $0; 500 - 999 $2,500; 1000 - 1499 $5,000; 1500 - 1999 $7,500;
 * 2000 or more $10,000". Each band is "at least" its first hour count, as
 * R&TC 17053.80(a)(2) words it ("works at least 500 hours, but fewer than
 * 1,000 hours", ca-rtc-2025::sec::s17053.80::a-2). Highest first.
 */
export const CREDIT_BANDS: ReadonlyArray<{ fromHours: number; credit: number }> = [
  { fromHours: 2000, credit: 10_000 },
  { fromHours: 1500, credit: 7_500 },
  { fromHours: 1000, credit: 5_000 },
  { fromHours: 500, credit: 2_500 },
];

/* Line 1 and Worksheet 1 line 2: "This credit amount is limited to $30,000" (the form; ::face-part-i::b01). */
export const ANNUAL_CREDIT_LIMIT = 30_000;

/*
 * 2025 California statewide minimum wage ($16.50/hr) and the 120% statutory
 * floor ($19.80/hr) required for an eligible employer / qualified taxpayer
 * (R&TC 17053.80(b)(3)(B); ca-3831-form-2025::sec::page-2-ftb-3831-instructions::b01).
 */
export const CA_MINIMUM_WAGE_2025 = 16.5;
export const MIN_QUALIFYING_HOURLY_WAGE = 19.8;

/* "a $5,000,000 limitation on the application of business credits" (::credit-limitation::b01). */
export const BUSINESS_CREDIT_LIMIT = 5_000_000;

/* Line 5b: "If you are not a corporation, enter -0-" (the form). The engine figures individual returns only. */
export const ASSIGNED_CREDIT_OF_AN_INDIVIDUAL = 0;

/* Worksheet 1 has 20 rows for line 1 (the form, page 3). */
export const WORKSHEET_ROWS = 20;

/* The Credit Table: "244 | Current Credits: Homeless Hiring Tax | Form: FTB 3831 | Offset Tax in Section: A2" (ca-540-sched-p-inst-2025::sec::credit-table::b01). */
export const HOMELESS_HIRING_CREDIT_CODE = "244";
export const HOMELESS_HIRING_CREDIT_NAME = "Homeless Hiring Tax";

/* Worksheet 1 column (c): the chart's credit for the hours in column (b). */
export function creditForHours(hours: number): number {
  const band = CREDIT_BANDS.find((each) => hours >= each.fromHours);
  return band === undefined ? 0 : band.credit;
}

/* Worksheet 1 line 2: "Add the amounts in column (c). Enter the smaller of the sum or $30,000". */
export const worksheetTotal = (credits: readonly number[]): number =>
  Math.min(sum(...credits), ANNUAL_CREDIT_LIMIT);

/* Line 2: the K-1 credits, with cents while adding; only the total is rounded. */
export const passThroughTotal = (credits: readonly number[]): number =>
  roundDollars(sum(...credits));

/* Line 3: last year's line 6 in whole dollars. */
export const priorYearCarryover = (carryover: number): number =>
  roundDollars(atLeast(0, carryover));

/* Line 4: "Add line 1 through line 3"; a blank line counts 0. */
export const totalAvailable = (
  line1: number | undefined,
  line2: number | undefined,
  line3: number,
): number => sum(line1, line2, line3);

/* Line 6: "Add lines 5a, 5b, and 5c, subtract the result from line 4". */
export const carryoverToFutureYears = (
  line4: number,
  line5a: number,
  line5b: number,
  line5c: number,
): number => atLeast(0, line4 - sum(line5a, line5b, line5c));
