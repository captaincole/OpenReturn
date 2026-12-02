/*
 * Form 5329 Part IX, the additional tax on excess accumulation in qualified
 * retirement plans, lines 52a to 55, as pure functions of one person's
 * minimum required distributions and what was paid toward them.
 */

import { atLeast, roundDollars, sum } from "../../money.js";

/* Line 54a: "multiply the result by 10% (0.10)", the reduced rate for a shortfall paid out in the correction window. */
export const CORRECTED_ACCUMULATION_RATE = 0.1;
/* Line 54b: "multiply the result by 25% (0.25)" (irs-5329-inst-2025::sec::part-ix-additional-tax-on-excess::b01). */
export const EXCESS_ACCUMULATION_RATE = 0.25;

export interface PartIXInputs {
  minimumRequiredCorrected: number;
  minimumRequiredOther: number;
  distributedCorrected: number;
  distributedOther: number;
  /* The shortfall the person asks the IRS to waive ("RC"), each column. */
  waivedCorrected: number;
  waivedOther: number;
}

export interface PartIXLines {
  line52a: number;
  line52b: number;
  line53a: number;
  line53b: number;
  line54a: number;
  line54b: number;
  line55: number;
}

/* The shortfall of one column, less the waived part, at least 0. */
export const shortfallOf = (required: number, distributed: number, waived: number): number =>
  atLeast(0, atLeast(0, required - distributed) - waived);

/*
 * DECISION (2026-11-29, by the author, 5329-3): line 54a reads "Subtract line
 * 53a from line 52a and multiply the result by 10% (0.10)" (irs-5329-face-2025::sec::face-part-ix::b01);
 * the waiver text says "Subtract this amount from the total shortfall you
 * figured without regard to the waiver, and enter the result on line(s) 54a
 * and/or 54b" (irs-5329-inst-2025::sec::lines-54a-and-54b::b02). The engine
 * takes the rate of the waived-down shortfall: the form's arithmetic wins over
 * a sentence that would put a shortfall, not a tax, on a tax line.
 */
export function partIXLines(inputs: PartIXInputs): PartIXLines {
  const line52a = roundDollars(inputs.minimumRequiredCorrected);
  const line52b = roundDollars(inputs.minimumRequiredOther);
  const line53a = roundDollars(inputs.distributedCorrected);
  const line53b = roundDollars(inputs.distributedOther);
  const shortA = shortfallOf(line52a, line53a, roundDollars(inputs.waivedCorrected));
  const shortB = shortfallOf(line52b, line53b, roundDollars(inputs.waivedOther));
  const line54a = roundDollars(shortA * CORRECTED_ACCUMULATION_RATE);
  const line54b = roundDollars(shortB * EXCESS_ACCUMULATION_RATE);
  return { line52a, line52b, line53a, line53b, line54a, line54b, line55: sum(line54a, line54b) };
}

/* Who must file: "You didn't receive the minimum required distribution" (irs-5329-inst-2025::sec::who-must-file::b02). */
export const hasShortfall = (inputs: PartIXInputs): boolean =>
  inputs.minimumRequiredCorrected > inputs.distributedCorrected ||
  inputs.minimumRequiredOther > inputs.distributedOther;
