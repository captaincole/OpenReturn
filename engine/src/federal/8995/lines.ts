/* Form 8995 lines 7, 8, 9 and 17: the REIT/PTP component and its carryforward. Pure arithmetic. */

import { atLeast, numberOrBlank, roundDollars, sum } from "../../money.js";

/* Lines 5, 9 and 14: "Multiply line ... by 20% (0.20)" (irs-8995-face-2025::sec::face-page-1::b02). */
export const QBI_RATE = 0.2;

/*
 * Line 7, "Qualified REIT dividends and qualified PTP (loss) carryforward from
 * the prior year" (irs-8995-face-2025::sec::face-page-1::b02): last year's line
 * 17, which "must be carried forward to next year"
 * (irs-8995-inst-2025::sec::line-17::b01), with "the qualified portion of PTP
 * (loss) carryforward allowed in calculating taxable income in the current
 * year" (irs-8995-inst-2025::sec::line-7::b01). The form prints the box in
 * parentheses, so the line holds the loss as a positive amount. Blank with none.
 */
export function line7PriorYearLoss(stated: number | undefined): number | undefined {
  return stated !== undefined && stated > 0 ? roundDollars(stated) : undefined;
}

/*
 * Line 8: "Combine lines 6 and 7. If zero or less, enter -0-"
 * (irs-8995-face-2025::sec::face-page-1::b02). Line 6 is signed ("Enter income
 * as a positive number and losses as a negative number",
 * irs-8995-inst-2025::sec::line-6::b01); line 7 is a loss in parentheses, so it
 * is subtracted.
 */
export function line8ReitPtpTotal(line6: unknown, line7: unknown): number {
  return atLeast(0, sum(line6) - sum(line7));
}

/* Lines 5, 9 and 14: 20% of the line above, rounded; blank while that line is blank. */
export function twentyPercentOf(value: unknown): number | undefined {
  const amount = numberOrBlank(value);
  return amount === undefined ? undefined : roundDollars(amount * QBI_RATE);
}

/*
 * Line 17: "Combine lines 6 and 7. If greater than zero, enter -0-"
 * (irs-8995-face-2025::sec::face-page-1::b03), the amount that "must be carried
 * forward to next year" (irs-8995-inst-2025::sec::line-17::b01). Printed in
 * parentheses: the loss as a positive amount.
 */
export function line17ReitPtpCarryforward(line6: unknown, line7: unknown): number {
  return atLeast(0, sum(line7) - sum(line6));
}
