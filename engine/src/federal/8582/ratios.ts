/*
 * The ratio columns of Parts VI, VII and IX: each loss over the total of its
 * column, the total 1.00 (irs-8582-inst-2025::sec::part-vi::b03,
 * part-vii-allocation-of-unallowed-losses::b01,
 * part-ix-activities-with-losses-reported-on-two::b04), and each ratio times
 * the amount it shares.
 */

import { roundDollars, sum } from "../../money.js";

/* Ratios carry five decimal places, as the answer key prints them (1.00000). */
const RATIO_DIGITS = 5;
export const RATIO_SCALE = 100000;

/* Each loss's share of the total, scaled; the last takes the remainder so the ratios total 1.00. */
export function scaledRatios(losses: number[]): number[] {
  const total = sum(...losses);
  const ratios = losses.map((loss) => roundDollars((loss * RATIO_SCALE) / total));
  ratios[ratios.length - 1] = RATIO_SCALE - sum(...ratios.slice(0, -1));
  return ratios;
}

/* Each ratio times the amount; the last takes the remainder so the column totals the amount. */
export function sharesOf(ratios: number[], amount: number): number[] {
  const shares = ratios.map((ratio) => roundDollars((ratio * amount) / RATIO_SCALE));
  shares[shares.length - 1] = amount - sum(...shares.slice(0, -1));
  return shares;
}

/* A scaled ratio as text: 100000 prints "1.00000". */
export function ratioText(scaled: number): string {
  const digits = String(scaled).padStart(RATIO_DIGITS + 1, "0");
  return `${digits.slice(0, -RATIO_DIGITS)}.${digits.slice(-RATIO_DIGITS)}`;
}
