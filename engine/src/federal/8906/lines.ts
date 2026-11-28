/*
 * Form 8906 (2025), lines 1 to 5: pure arithmetic. Line 1 counts cases, not
 * dollars: it keeps the lot formula's decimals, to three places as the
 * instructions' example prints them (9.375). Lines 3 to 5 are whole dollars
 * (the 1040 rule, irs-1040-inst-2025::sec::rounding-off-to-whole::b01).
 */

import type { DistilledSpiritsLot } from "../../facts/kinds/distilledSpirits.js";
import { isStandardCasesLot } from "../../facts/kinds/distilledSpirits.js";
import { roundDollars, roundToPlaces, sum } from "../../money.js";

/*
 * Line 2: "Average tax-financing cost per case", printed 0.29717
 * (irs-8906-form-2025::sec::face-page-1::b01): the cost "for the most recent
 * calendar year ending before the beginning of the tax year"
 * (irs-8906-form-2025::sec::how-to-figure-the-credit::b01), 2024 for a 2025
 * calendar-year return.
 */
export const AVERAGE_TAX_FINANCING_COST_PER_CASE = 0.29717;

/*
 * "Divide the number of liters in the lot by 9", then "Multiply the result by
 * a fraction, the numerator of which is the stated proof of the lot and the
 * denominator of which is 80" (irs-8906-form-2025::sec::specific-instructions::b01).
 * A case is "twelve 80-proof 750-milliliter bottles": 9 liters at 80 proof.
 * Section 5011(d)(2) counts a lot by "dividing the number of liters in such lot
 * by 9" only (usc-26-2025::sec::s5011::d); the engine follows the form's own
 * formula, with the proof fraction (QUESTIONS.md, "Two texts conflict").
 */
export const LITERS_PER_CASE = 9;
export const CASE_PROOF = 80;
export const MILLILITERS_PER_LITER = 1000;

/* Line 1 keeps three decimal places: "The result is 9.375, which is the number of cases in the lot" (specific-instructions::b02). */
export const CASE_DECIMAL_PLACES = 3;

/* The cases in one lot, unrounded: a standard case counts 1; any other lot by the formula. */
export function casesInLot(lot: DistilledSpiritsLot): number {
  if (isStandardCasesLot(lot)) return lot.standardCases;
  const liters = (lot.bottles * lot.bottleMilliliters) / MILLILITERS_PER_LITER;
  return (liters / LITERS_PER_CASE) * (lot.proof / CASE_PROOF);
}

/* Line 1: "Total number of cases of distilled spirits": every lot added, rounded once to three places. */
export const line1Of = (lots: ReadonlyArray<DistilledSpiritsLot>): number =>
  roundToPlaces(sum(...lots.map(casesInLot)), CASE_DECIMAL_PLACES);

/* Line 3: "Multiply line 1 by line 2", to the nearest dollar. */
export const line3Of = (line1: number): number =>
  roundDollars(line1 * AVERAGE_TAX_FINANCING_COST_PER_CASE);

/* Line 5: "Add lines 3 and 4"; a blank line counts 0. */
export const line5Of = (line3: number | undefined, line4: number | undefined): number =>
  sum(line3, line4);
