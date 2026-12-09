/*
 * FTB 3540 arithmetic (2025). Pure functions of whole-dollar amounts; the
 * filing info and the credit chain call them (creditUsed.ts, bindings.ts).
 */

import { atLeast, roundDollars, roundToPlaces, sum, wholePart } from "../../../money.js";

export const TAX_YEAR = 2025;

/*
 * "For taxable years beginning on or after January 1, 2024, and before January
 * 1, 2027, there is a $5,000,000 limitation on the application of business
 * credits" (ca-3540-inst-2025::sec::credit-limitation::b01).
 */
export const BUSINESS_CREDIT_LIMIT = 5_000_000;

/* Column (e): "If you are not a corporation, enter 0" (ca-3540-inst-2025::sec::column-a::b02). */
export const ASSIGNED_CREDIT_OF_AN_INDIVIDUAL = 0;

/* Part I has five lines, 1a to 1e (the form). */
export const PART_I_LINES = ["1a", "1b", "1c", "1d", "1e"] as const;

/* Line 2a column (b): "360 months less number of months facility operated ÷ 360 months" (the form). */
export const FARMWORKER_HOUSING_MONTHS = 360;

/* Line 2b column (b): "Remaining term of 5 years ÷ 5 years" (the form; ca-3540-inst-2025::sec::credit-218-2::b01). */
export const ENVIRONMENTAL_CREDIT_YEARS = 5;

/* Column (b) prints one digit, the decimal point and four decimals: "Enter 6 digits including decimal" (the form). */
export const PRORATION_PLACES = 4;

/* Column (c): the carryover available from prior years, in whole dollars, never below 0. */
export const columnC = (carryover: number) => roundDollars(atLeast(0, carryover));

/*
 * Column (d) without Schedule P (540): the carryover "may be limited by ...
 * your tax liability" (ca-3540-inst-2025::sec::column-a::b01): the smaller of
 * column (c) and the tax left, never below 0.
 */
export const usedUpToTax = (available: number, taxLeft: number) =>
  Math.min(available, atLeast(0, taxLeft));

/*
 * Column (g): "Subtract the amount in column (d), column (e), and column (f)
 * from the amount in column (c)" (ca-3540-inst-2025::sec::column-a::b03).
 */
export const columnG = (available: number, used: number, assigned: number, elected: number) =>
  available - sum(used, assigned, elected);

/*
 * DECISION (2026-11-28, by the author): column (c) multiplies column (a) by
 * column (b) as printed, rounded to four decimals, not by the exact fraction.
 * - The form: column (b) has one box before the point and four after it (the
 *   blank form; its field asks for "6 digits including decimal"), and column
 *   (c) is "Credit recapture amount column (a) x column (b)"
 *   (ca-3540-face-2025::sec::face-part-ii::b01).
 * - The instructions: "the portion of the credit claimed that represents the
 *   portion of the 360-month period must be recaptured"
 *   (ca-3540-inst-2025::sec::b-credit-recapture-definition::b01), and for
 *   code 218 "The total credit claimed is multiplied by a fraction"
 *   (ca-3540-inst-2025::sec::credit-218-2::b01): the exact share.
 * The form's arithmetic wins over a sentence that it cannot reproduce; the
 * difference is at most a few dollars ($30,000 at 240 months: $9,999, not
 * $10,000). Code 218's fifths are exact at four places, so only line 2a moves.
 */
/*
 * A recapture is due only inside its period: housing that stops "within 360
 * months after completion" (ca-3540-inst-2025::sec::b-credit-recapture-definition::b01),
 * a facility sold "within five years of the taxable year during which the
 * credit was first claimed" (ca-3540-inst-2025::sec::credit-218-2::b01).
 * After it, Part II has no line: blank, not a share of 0.
 */
export const farmworkerHousingRecaptureDue = (monthsOperated: number) =>
  monthsOperated < FARMWORKER_HOUSING_MONTHS;
export const environmentalCreditRecaptureDue = (yearsRemaining: number) => yearsRemaining > 0;

/* Line 2a column (b): the share of the 360 months the facility did not operate, four places. */
export function farmworkerHousingProration(monthsOperated: number): number {
  const left = atLeast(0, FARMWORKER_HOUSING_MONTHS - monthsOperated);
  return roundToPlaces(left / FARMWORKER_HOUSING_MONTHS, PRORATION_PLACES);
}

/* Line 2b column (b): the remaining term over five years, four places. */
export function environmentalCreditProration(yearsRemaining: number): number {
  const left = Math.min(ENVIRONMENTAL_CREDIT_YEARS, atLeast(0, yearsRemaining));
  return roundToPlaces(left / ENVIRONMENTAL_CREDIT_YEARS, PRORATION_PLACES);
}

/* Column (c): "column (a) x column (b)" (the form), whole dollars. */
export const recaptureAmount = (totalClaimed: number, proration: number) =>
  roundDollars(totalClaimed * proration);

/* Column (b) as the form prints it: "0.6667". */
export function prorationText(proration: number): string {
  const whole = wholePart(proration);
  const decimals = roundToPlaces((proration - whole) * 10 ** PRORATION_PLACES, 0);
  return `${whole}.${String(decimals).padStart(PRORATION_PLACES, "0")}`;
}
