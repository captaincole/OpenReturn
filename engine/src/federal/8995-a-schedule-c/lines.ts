/*
 * Schedule C (Form 8995-A) arithmetic, pure. Lines 2, 3, 5 and 6 print in
 * parentheses: each is a positive amount here. The order of the instructions:
 * line 1 column (a), then lines 2 to 5, then line 1 columns (b) and (c)
 * (irs-8995a-inst-2025::sec::schedule-c-form-8995-a-loss-netting-and::b01).
 */

import { atLeast, roundDollars, sum } from "../../money.js";

/*
 * Line 2 (irs-8995a-inst-2025::sec::line-2::b01): last year's line 6 (or Form
 * 8995 line 16), plus "the QBI portion of losses or deductions suspended from use
 * in calculating taxable income in the year generated that are included in
 * taxable income in the current year". The parts keep their cents and the total
 * is rounded once (1040 instructions, "Rounding Off to Whole Dollars"). Blank
 * when there is none.
 */
export function carryforwardFromPriorYears(
  stated: number | undefined,
  carriedQbiLosses: readonly number[],
): number | undefined {
  const total = roundDollars(sum(stated, ...carriedQbiLosses));
  return total > 0 ? total : undefined;
}

/* Line 3: the negative amounts of line 1 column (a), and line 2. */
export function totalLosses(columnA: readonly number[], line2: number | undefined): number {
  const losses = columnA.filter((amount) => amount < 0).map((amount) => 0 - amount);
  return sum(0, line2, ...losses);
}

/* Line 4: the positive amounts of line 1 column (a). */
export function totalIncome(columnA: readonly number[]): number {
  return sum(0, ...columnA.filter((amount) => amount > 0));
}

/* Line 5: "the smaller of the absolute value of line 3 or line 4". */
export const lossesNetted = (line3: number, line4: number): number => Math.min(line3, line4);

/* Line 6: line 3 less line 5; "If zero or more, enter -0-". */
export const netLossCarryforward = (line3: number, line5: number): number =>
  atLeast(0, line3 - line5);

/*
 * Line 1 column (b) of the row at `index` (irs-8995a-inst-2025::sec::line-2::b01):
 * "Apportion the amount from line 5 among all your trades or businesses with QBI,
 * but not loss, in proportion to their QBI." Each share is the rounded running
 * total less the one before it, so the shares add up to line 5 exactly. Blank on a
 * row with no QBI.
 */
export function nettingShare(
  columnA: readonly number[],
  line4: number,
  line5: number,
  index: number,
): number | undefined {
  if (!(columnA[index] > 0)) return undefined;
  const runningShare = (count: number) => {
    const income = sum(0, ...columnA.slice(0, count).map((amount) => atLeast(0, amount)));
    return roundDollars((line5 * income) / line4);
  };
  return runningShare(index + 1) - runningShare(index);
}

/* Line 1 column (c): (a) less the reduction in (b); "If zero or less, enter -0-". */
export function adjustedQbi(columnA: number, reduction: number | undefined): number | undefined {
  if (columnA <= 0) return 0;
  return reduction === undefined ? undefined : atLeast(0, columnA - reduction);
}

export interface ScheduleCLines {
  columnB: Array<number | undefined>;
  columnC: Array<number | undefined>;
  line2: number | undefined;
  line3: number;
  line4: number;
  line5: number;
  line6: number;
}

/* The whole schedule from column (a) and line 2's parts, for tests and checks. */
export function scheduleCLines(
  columnA: readonly number[],
  stated: number | undefined,
  carriedQbiLosses: readonly number[] = [],
): ScheduleCLines {
  const line2 = carryforwardFromPriorYears(stated, carriedQbiLosses);
  const line3 = totalLosses(columnA, line2);
  const line4 = totalIncome(columnA);
  const line5 = lossesNetted(line3, line4);
  const columnB = columnA.map((_, index) => nettingShare(columnA, line4, line5, index));
  const columnC = columnA.map((amount, index) => adjustedQbi(amount, columnB[index] ?? 0));
  return { columnB, columnC, line2, line3, line4, line5, line6: netLossCarryforward(line3, line5) };
}
