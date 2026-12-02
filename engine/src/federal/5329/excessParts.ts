/*
 * Form 5329 Parts III to VIII as pure functions. Parts III to VII share one
 * shape (lines 9–17, 18–25, 26–33, 34–41, 42–49): last year's excess, less the
 * room and the distributions that absorb it, plus this year's excess, taxed at
 * 6% of the smaller of the total and the accounts' year-end value. Part III has
 * one more line (12). Part VIII is only this year's excess (lines 50 and 51).
 */

import { atLeast, roundDollars, sum } from "../../money.js";

/* Lines 17, 25, 33, 41, 49 and 51: "Enter 6% (0.06) of the smaller of". */
export const EXCESS_CONTRIBUTION_TAX_RATE = 0.06;

/* One part's inputs, each in dollars as stated (rounded here). */
export interface ExcessPartInputs {
  /* Line 9, 18, 26, 34 or 42: last year's excess; 0 when the 2024 tax line was 0. */
  priorExcess: number;
  /* Line 10, 19, 27, 35 or 43: the room left under this year's limit. */
  shortfall: number;
  /* Line 11, 20, 28, 36 or 44: this year's distributions that count. */
  distributions: number;
  /* Line 12 (Part III only): prior excess returned in 2025. */
  priorReturned?: number;
  /* Line 15, 23, 31, 39 or 47: this year's excess contributions. */
  excess2025: number;
  /* The accounts' value on December 31, 2025; undefined while the answer is missing. */
  yearEndValue: number | undefined;
}

/*
 * The part's lines. "If zero, go to line 15" (line 9 and its peers): with no
 * prior excess the lines from the prior line to the "prior year excess" line
 * are blank. The tax waits (undefined) while a total above 0 has no year-end value.
 */
export interface ExcessPartLines {
  prior?: number;
  shortfall?: number;
  distributions?: number;
  priorReturned?: number;
  absorbed?: number;
  priorRemaining?: number;
  excess2025: number;
  total: number;
  tax: number | undefined;
}

/* The 6% tax on the smaller of the total and the year-end value; 0 with no total. */
export function excessTax(total: number, yearEndValue: number | undefined): number | undefined {
  if (total <= 0) return 0;
  if (yearEndValue === undefined) return undefined;
  return roundDollars(EXCESS_CONTRIBUTION_TAX_RATE * Math.min(total, roundDollars(yearEndValue)));
}

export function excessPartLines(inputs: ExcessPartInputs): ExcessPartLines {
  const prior = roundDollars(inputs.priorExcess);
  const excess2025 = roundDollars(atLeast(0, inputs.excess2025));
  if (prior <= 0) {
    return { excess2025, total: excess2025, tax: excessTax(excess2025, inputs.yearEndValue) };
  }
  const shortfall = roundDollars(atLeast(0, inputs.shortfall));
  const distributions = roundDollars(atLeast(0, inputs.distributions));
  const priorReturned =
    inputs.priorReturned === undefined ? undefined : roundDollars(atLeast(0, inputs.priorReturned));
  // Line 13 (21, 29, 37, 45): "Add lines 10, 11, and 12".
  const absorbed = sum(shortfall, distributions, priorReturned);
  // Line 14 (22, 30, 38, 46): "Subtract line 13 from line 9. If zero or less, enter -0-".
  const priorRemaining = atLeast(0, prior - absorbed);
  // Line 16 (24, 32, 40, 48): "Add lines 14 and 15".
  const total = priorRemaining + excess2025;
  return {
    prior,
    shortfall,
    distributions,
    priorReturned,
    absorbed,
    priorRemaining,
    excess2025,
    total,
    tax: excessTax(total, inputs.yearEndValue),
  };
}

/*
 * The prior-year excess this year's room absorbs, which the deduction form
 * takes too: "the smaller of: Form 5329, line 10; or The excess, if any, of
 * Form 5329, line 9, over the sum of Form 5329, lines 11 and 12"
 * (irs-5329-inst-2025::sec::line-10::b01; line 35 for Form 8853 line 5,
 * ::line-35::b01; line 43 for Form 8889 line 13, ::line-43::b01).
 */
export function absorbedIntoDeduction(lines: ExcessPartLines): number {
  if (lines.prior === undefined) return 0;
  const left = atLeast(0, lines.prior - sum(lines.distributions, lines.priorReturned));
  return Math.min(lines.shortfall ?? 0, left);
}

/* Part VIII, lines 50 and 51: this year's excess and its 6% tax. */
export function ablePartLines(
  excess2025: number,
  yearEndValue: number | undefined,
): { excess2025: number; tax: number | undefined } {
  const excess = roundDollars(atLeast(0, excess2025));
  return { excess2025: excess, tax: excessTax(excess, yearEndValue) };
}
