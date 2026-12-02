/*
 * Schedule H line 23 worksheets (irs-1040sh-inst-2025::sec::worksheet-1-credit-for-late-contributions):
 * Worksheet 1, the credit for contributions paid late (b01, b02), and Worksheet 2,
 * the credit reduction state (b03, b04). "If you paid state contributions late
 * and you're also in a credit reduction state, complete Worksheet 1 before
 * completing Worksheet 2" (line-23::b01).
 */

import type { UnemploymentState } from "../../facts/index.js";
import { atLeast, roundDollars, sum } from "../../money.js";
import type { StateUnemploymentRow } from "./filingInfo.js";

/* Worksheet 1 line 6, and section-b::b01: late contributions earn "90% of the credit". */
export const LATE_CONTRIBUTION_CREDIT_SHARE = 0.9;

export interface Worksheet1 {
  line1: number;
  line2: number;
  line3: number;
  line4: number;
  line5: number;
  line6: number;
  line7: number;
  line8: number;
}

/* Worksheet 1, lines 1 to 8 (b01). */
export function worksheet1(line19: number, line22: number, paidLate: number): Worksheet1 {
  const line1 = line22;
  const line2 = line19;
  const line3 = atLeast(0, line1 - line2);
  const line4 = roundDollars(paidLate);
  const line5 = Math.min(line3, line4);
  const line6 = roundDollars(line5 * LATE_CONTRIBUTION_CREDIT_SHARE);
  const line7 = line2 + line6;
  const line8 = Math.min(line1, line7);
  return { line1, line2, line3, line4, line5, line6, line7, line8 };
}

/* One state of Worksheet 2 line 3 with a reduction rate above 0. */
export interface CreditReductionRow {
  state: UnemploymentState;
  futaWages: number;
  rate: number;
  creditReduction: number;
}

export interface Worksheet2 {
  line1: number;
  line2: number;
  line3: CreditReductionRow[];
  line4: number;
  line5: number;
}

/* The Worksheet 2 rates (partII.ts), passed in to keep this file free of the table. */
export type RateOf = (state: UnemploymentState) => number;

/*
 * Worksheet 2 line 3: "For each state with a credit reduction rate greater than
 * zero, enter the FUTA taxable wages, multiply by the reduction rate, and then
 * enter the credit reduction amount" (b03). Undefined while a state's FUTA
 * wages are not stated.
 */
export function creditReductionRows(
  accounts: readonly StateUnemploymentRow[],
  rateOf: RateOf,
): CreditReductionRow[] | undefined {
  const states = [...new Set(accounts.map((row) => row.state))].filter(
    (state) => rateOf(state) > 0,
  );
  const rows = states.map((state) => {
    const ofState = accounts.filter((row) => row.state === state);
    if (ofState.some((row) => row.futaWagesInState === undefined)) return undefined;
    const futaWages = roundDollars(sum(...ofState.map((row) => row.futaWagesInState)));
    const rate = rateOf(state);
    return { state, futaWages, rate, creditReduction: roundDollars(futaWages * rate) };
  });
  return rows.every((row) => row !== undefined) ? rows : undefined;
}

/*
 * Worksheet 2 (b03, b05). Line 1: the smaller of lines 19 and 22, or Worksheet 1
 * line 8. Line 5: "Subtract line 4 ... from line 1 ... If zero or less, enter -0-."
 */
export function worksheet2Of(
  line1: number,
  line2: number,
  line3: CreditReductionRow[],
): Worksheet2 {
  const line4 = sum(...line3.map((row) => row.creditReduction));
  return { line1, line2, line3, line4, line5: atLeast(0, line1 - line4) };
}
