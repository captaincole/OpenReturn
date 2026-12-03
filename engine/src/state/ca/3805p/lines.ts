/*
 * FTB 3805P Part II arithmetic, as pure functions: lines 7 and 8 from lines 5
 * and 6 (ca-3805p-face-2025::sec::face-part-ii::b01).
 */

import { atLeast, roundDollars } from "../../../money.js";

/*
 * Line 8: "Multiply line 7 by 2½% (.025)" (the form face). California's rate,
 * where the federal Form 5329 line 8 takes 10%; it is the same rate as Part I
 * line 4 (ca-3805p-inst-2025::sec::part-ii-additional-tax-on-certain-distributions-from-education-accounts-and-able-accounts::b02:
 * "The 2½% (.025) additional tax does not apply to distributions that are ...").
 */
export const CA_EDUCATION_ABLE_TAX_RATE = 0.025;

/*
 * Line 7: "Amount subject to additional tax. Subtract line 6 from line 5." A
 * blank line 6 (nothing excepted) reads as 0. Line 6 holds "Distributions
 * included on line 5", so it is never more than line 5; the result is never
 * below 0.
 */
export function partIILine7(line5: number, line6: number | undefined): number {
  return atLeast(0, line5 - (line6 ?? 0));
}

/* Line 8: line 7 × 2½%, to the nearest dollar (AGENTS.md, whole-dollar rounding). */
export function partIILine8(line7: number): number {
  return roundDollars(line7 * CA_EDUCATION_ABLE_TAX_RATE);
}
