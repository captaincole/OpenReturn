/*
 * Schedule C (Form 5713), the arithmetic: pure functions, whole dollars on
 * each line. Form 1116 line 34 and the election's credit use timesBoycottFactor
 * too, so line 2a(3) and the reduction on Form 1116 are one number.
 */

import { atLeast, roundDollars, sum } from "../../money.js";

/*
 * A line that multiplies an amount by the international boycott factor of
 * Schedule A (Form 5713) line 3: lines 2a(3), 3a(5), 4a(3) and 6c
 * (irs-5713-schc-form-2025::sec::face-page-1::b01, b02, b03; face-page-2::b01),
 * and Form 1116 line 34 (irs-1116-inst-2025::sec::line-12-2::b05). A
 * calculated line: rounded to the nearest dollar.
 */
export const timesBoycottFactor = (amount: number, factor: number): number =>
  roundDollars(amount * factor);

/* Lines 2a(2), 3a(4), 4a(2), 5a(2) and 6b print the factor as Schedule A line 3 states it. */
export const factorText = (factor: number): string => String(factor);

export interface CreditReductionLines {
  line2a1: number;
  line2a3: number;
  line2a4: number;
}

/*
 * Line 2a: "(3) Reduction of foreign tax credit. Multiply line 2a(1) by line
 * 2a(2)" and "(4) Adjusted foreign tax credit. Subtract line 2a(3) from line
 * 2a(1)" (irs-5713-schc-form-2025::sec::face-page-1::b01).
 */
export function creditReductionLines(creditBefore: number, factor: number): CreditReductionLines {
  const line2a3 = timesBoycottFactor(creditBefore, factor);
  return { line2a1: creditBefore, line2a3, line2a4: creditBefore - line2a3 };
}

/*
 * Line 2b: "Enter the amount from line o, column (4), Schedule B (Form 5713)"
 * (irs-5713-schc-form-2025::sec::face-page-1::b02), stated by category. A
 * document sum: the cents kept, the total rounded.
 */
export const attributableTaxesTotal = (passive: number, general: number): number =>
  roundDollars(sum(passive, general));

export interface SubpartFLines {
  line3a1: number;
  line3a2: number;
  line3a3: number;
  line3a5: number;
}

/*
 * Line 3a (irs-5713-schc-form-2025::sec::face-page-1::b02): (3) "Subtract line
 * 3a(2) from line 3a(1)", (5) "Multiply line 3a(3) by line 3a(4)". Line 3a(3)
 * is at least 0: income already included cannot make the boycott income
 * negative (own reading, QUESTIONS.md).
 */
export function subpartFLines(
  totalIncomeShare: number,
  includedIncomeShare: number,
  factor: number,
): SubpartFLines {
  const line3a1 = roundDollars(totalIncomeShare);
  const line3a2 = roundDollars(includedIncomeShare);
  const line3a3 = atLeast(0, line3a1 - line3a2);
  return { line3a1, line3a2, line3a3, line3a5: timesBoycottFactor(line3a3, factor) };
}

export interface IcDiscLines {
  line4a1: number;
  line4a3: number;
}

/*
 * Line 4a: (1) for a shareholder that is not a C corporation, "your pro rata
 * share of line 8, Part I, Schedule J, Form 1120-IC-DISC"
 * (irs-5713-schc-form-2025::sec::line-4a-1::b01); (3) "Multiply line 4a(1) by
 * line 4a(2)" (face-page-1::b03).
 */
export function icDiscLines(deferralShare: number, factor: number): IcDiscLines {
  const line4a1 = roundDollars(deferralShare);
  return { line4a1, line4a3: timesBoycottFactor(line4a1, factor) };
}

export interface ExtraterritorialLines {
  line6a: number;
  line6c: number;
}

/*
 * Line 6: (a) "Enter amount from line 49 of Form 8873", (c) "Multiply line 6a
 * by 6b. Enter here and on Form 8873, line 50" (irs-5713-schc-form-2025::sec::face-page-2::b01).
 */
export function extraterritorialLines(line49: number, factor: number): ExtraterritorialLines {
  const line6a = roundDollars(line49);
  return { line6a, line6c: timesBoycottFactor(line6a, factor) };
}
