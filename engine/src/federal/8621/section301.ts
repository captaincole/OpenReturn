/*
 * A distribution "taxed according to the rules of section 301"
 * (irs-8621-inst-2025::sec::line-15a::b01, ::line-15c::b01, ::line-8::b02):
 * the part out of earnings and profits is a dividend (section 301(c)(1)), a
 * return of basis is not income (301(c)(2)), and the part beyond the basis
 * is a gain (301(c)(3)). The holder states the last two from the fund's
 * figures; the gain belongs on Form 8949, which the engine does not fill from
 * this form.
 */

import { atLeast } from "../../money.js";

export interface Section301Parts {
  returnOfBasis?: number;
  gainBeyondBasis?: number;
}

const GAIN_BEYOND_BASIS =
  "A PFIC distribution passes the stock's basis: the gain under section 301(c)(3) goes on Form 8949, which the engine does not fill from Form 8621.";

/* Why the distribution cannot be figured: a gain beyond the basis. */
export const section301Gap = (parts: Section301Parts): string | undefined =>
  (parts.gainBeyondBasis ?? 0) > 0 ? GAIN_BEYOND_BASIS : undefined;

/* The dividend part of a distribution with no gap (the same currency as the amount). */
export const dividendPart = (amount: number, parts: Section301Parts): number =>
  atLeast(0, amount - (parts.returnOfBasis ?? 0));

/* The dividend part of a distribution, or the gap. */
export function section301Dividend(amount: number, parts: Section301Parts): number | string {
  return section301Gap(parts) ?? dividendPart(amount, parts);
}
