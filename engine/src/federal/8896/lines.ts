/*
 * Form 8896 (Rev. December 2019), Low Sulfur Diesel Fuel Production Credit,
 * for tax year 2025: pure arithmetic. Each line rounds once (the 1040 rule).
 *
 * The credit has no end date for production: section 45H(a) gives "5 cents for
 * each gallon of low sulfur diesel fuel produced during the taxable year"
 * (usc-26-2025::sec::s45h::a), up to 25% of the facility's qualified costs
 * less the credits of all prior years (45H(b)(1)). The costs are those of
 * 2003 to 2009 (45H(c)(4)), so a 2025 return holds a credit only while the
 * facility's limit is not used up.
 */

import { atLeast, roundDollars, sum, sumOrBlank } from "../../money.js";

/* Line 2: "Multiply line 1 by $0.05" (irs-8896-form-2025::sec::face-page-1::b01). */
export const CREDIT_PER_GALLON = 0.05;

/*
 * Line 3: "Enter 25% of the qualified costs ... if your average daily domestic
 * refinery runs were not more than 155,000 barrels ... If your average daily
 * domestic refinery runs were more than 155,000 barrels, the 25% is reduced
 * (but not below zero) by multiplying it by 1 minus your excess over 155,000
 * barrels divided by 50,000 barrels" (irs-8896-form-2025::sec::form-8896-rev-12-2019-page-2::b01).
 */
export const QUALIFIED_COSTS_PERCENT = 0.25;
export const FULL_PERCENT_RUNS_LIMIT = 155_000;
export const REDUCTION_RANGE_BARRELS = 50_000;

/*
 * The small business refiner tests: runs or retained production "did not
 * exceed 205,000 barrels", and "not more than 1,500 individuals"
 * (irs-8896-form-2025::sec::small-business-refiner::b01). Above 205,000
 * barrels the refiner has no credit and does not file (figures.ts); at it the
 * line 3 percentage is already 0 (155,000 + 50,000).
 */
export const SMALL_REFINER_RUNS_LIMIT = 205_000;

/* Line 2: line 1 × $0.05, whole dollars. */
export const line2Of = (gallons: number): number => roundDollars(gallons * CREDIT_PER_GALLON);

/* Line 3's percentage of qualified costs for the refiner's 2002 runs; never below 0. */
export function qualifiedCostsPercentOf(averageDailyRuns: number): number {
  const excess = atLeast(0, averageDailyRuns - FULL_PERCENT_RUNS_LIMIT);
  return atLeast(0, QUALIFIED_COSTS_PERCENT * (1 - excess / REDUCTION_RANGE_BARRELS));
}

/* Line 3: the percentage of the facility's qualified costs, whole dollars. */
export const line3Of = (qualifiedCosts: number, averageDailyRuns: number): number =>
  roundDollars(qualifiedCosts * qualifiedCostsPercentOf(averageDailyRuns));

/*
 * Line 5: "Subtract line 4 from line 3". Never below 0: the credit for all
 * years "shall not exceed" the limit (usc-26-2025::sec::s45h::b), so prior
 * credits above it leave nothing (QUESTIONS.md).
 */
export const line5Of = (line3: number, line4: number): number => atLeast(0, line3 - line4);

/* Line 6: "Enter the smaller of line 5 or line 2". */
export const line6Of = (line5: number, line2: number): number => Math.min(line5, line2);

/* Lines 1 to 6 of one facility. */
export interface OwnCreditLines {
  line1: number;
  line2: number;
  line3: number;
  line4: number;
  line5: number;
  line6: number;
}

export interface FacilityAmounts {
  gallonsProduced: number;
  qualifiedCosts: number;
  averageDailyRefineryRuns2002: number;
  priorYearCredits: number;
}

/* Lines 1 to 6 from one facility's amounts. Line 1 is gallons, not dollars: it prints as stated. */
export function ownCreditLines(facility: FacilityAmounts): OwnCreditLines {
  const line2 = line2Of(facility.gallonsProduced);
  const line3 = line3Of(facility.qualifiedCosts, facility.averageDailyRefineryRuns2002);
  const line4 = roundDollars(facility.priorYearCredits);
  const line5 = line5Of(line3, line4);
  return {
    line1: facility.gallonsProduced,
    line2,
    line3,
    line4,
    line5,
    line6: line6Of(line5, line2),
  };
}

/*
 * Line 7: each pass-through credit in whole dollars, then the sum (the
 * DECISION above k1LowSulfurCreditsOf in resolveInfo.ts).
 */
export const line7Of = (credits: ReadonlyArray<number>): number =>
  sum(...credits.map((credit) => roundDollars(credit)));

/* Line 8: "Add lines 6 and 7"; blank while both are blank. */
export const line8Of = (line6: number | undefined, line7: number | undefined): number | undefined =>
  sumOrBlank(line6, line7);
