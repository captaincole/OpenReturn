/*
 * Pure arithmetic for Schedule 1 lines 7, 8m with 24c, and 24b
 * (irs-1040-inst-2025, each line's block named above its rule).
 */

import { atLeast } from "../../money.js";
import type { FilingStatus } from "../../values.js";

/*
 * Line 24c: "If your adjusted gross income is not more than $1,000,000
 * ($500,000 if married filing separately), these amounts are nontaxable"
 * (irs-1040-inst-2025::sec::line-8m::b01).
 */
export const OLYMPIC_AGI_LIMIT = 1_000_000;
export const OLYMPIC_AGI_LIMIT_SEPARATE = 500_000;

export function olympicAgiLimit(status: FilingStatus | undefined): number {
  return status === "married_filing_separately" ? OLYMPIC_AGI_LIMIT_SEPARATE : OLYMPIC_AGI_LIMIT;
}

/*
 * Line 24c: the medals and prize money on line 8m when the adjusted gross
 * income "including the amount of your medals and prize money" is not more
 * than the limit; 0 when it is (::line-8m::b01).
 */
export function olympicExclusion(
  medals: number,
  agiWithMedals: number,
  status: FilingStatus | undefined,
): number {
  return agiWithMedals <= olympicAgiLimit(status) ? medals : 0;
}

/*
 * Line 7: "subtract the amount you repaid from the total amount you received.
 * Enter the result on line 7" (irs-1040-inst-2025::sec::line-7::b01), cents kept.
 */
export function unemploymentAfterRepayment(received: number, repaid: number): number | undefined {
  // A 2025 repayment of 2025 compensation is never more than what was paid; more is an earlier year's (Pub. 525).
  return repaid > received ? undefined : atLeast(0, received - repaid);
}

/*
 * Line 24b: the deductible expenses of the rental on line 8l
 * (irs-1040-inst-2025::sec::line-24b::b01). Expenses above the income make a
 * net loss, which the passive activity rules limit (Form 8582): undefined then.
 */
export function rentalExpenseDeduction(income: number, expenses: number): number | undefined {
  return expenses > income ? undefined : expenses;
}
