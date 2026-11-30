/*
 * Schedule X Part I arithmetic, written from the form face
 * (ca-540-sched-x-face-2025::sec::face-part-i::b01) and ca-540-sched-x-inst-2025.
 * Pure functions of whole-dollar amounts; the bindings read the corrected
 * return and the original-return fact (facts/kinds/caAmendedReturn.ts).
 */

import type { CaAmendedReturnFactValue } from "../../../facts/index.js";
import { atLeast, roundDollars, sum } from "../../../money.js";

/*
 * Part II line 2 holds "approximately 600 characters" (the field's own label
 * in the blank PDF); more goes on "a separate sheet that includes your name and
 * SSN or ITIN" (the form face; ca-540-sched-x-inst-2025::sec::line-2::b01).
 */
export const EXPLANATION_CHARACTER_LIMIT = 600;

/* The corrected return's result: what it says is owed, and its refund (0 when none). */
export interface CorrectedResult {
  amountOwed: number;
  refund: number;
}

export interface PartI {
  line1: number;
  line2: number;
  line3: number;
  line4: number;
  line5: number;
  line6: number;
  /* Blank unless line 3 is more than line 6. */
  line7?: number;
  /* Blank unless line 6 is more than line 3. */
  line9?: number;
  line10?: number;
  line11?: number;
}

/* "If line A is more than line B, subtract line B from line A": blank otherwise. */
export function excessOf(more: number, less: number): number | undefined {
  return more > less ? more - less : undefined;
}

/*
 * DECISION (2026-11-29, by the author, schedule-x-2): line 2 is the original
 * return's refund plus its amount applied to estimated tax, not its "overpaid
 * tax" line. The form: "Overpaid tax, if any, as shown on original tax return"
 * (ca-540-sched-x-face-2025::sec::face-part-i::b01), and Form 540 line 97 is
 * "Overpaid tax", before contributions and penalties come out. The
 * instructions: "Enter the overpaid tax (refund + amount applied to your
 * estimated tax, if any) from your original tax return. If the FTB changed
 * your original tax return and the result was an additional overpayment of
 * tax, also include the amount" (ca-540-sched-x-inst-2025::sec::line-2-overpaid-tax::b01).
 * The engine follows the instructions: line 4 is the corrected return's
 * refund, also net of contributions and penalties, so both sides net the same.
 *
 * The face's "or as previously adjusted by the FTB" works both ways: an FTB
 * change that lowered the overpayment before it was refunded takes that
 * amount off, down to 0 (ftbOverpaymentReduction).
 */
export function line2(original: CaAmendedReturnFactValue): number {
  const asFiled = sum(
    original.originalRefund,
    original.originalAppliedToEstimatedTax,
    original.ftbAdditionalOverpayment,
  );
  return roundDollars(atLeast(0, asFiled - sum(original.ftbOverpaymentReduction)));
}

/*
 * Line 5: "the amount actually paid with your original tax return. Also,
 * include any additional payments of tax made after the original tax return
 * was filed. Do not include payments of interest or penalties"
 * (ca-540-sched-x-inst-2025::sec::line-5-tax-paid-with-original-tax-return::b01).
 */
export function line5(original: CaAmendedReturnFactValue): number {
  return roundDollars(sum(original.paidWithOriginalReturn, original.paidAfterFiling));
}

/*
 * Line 10: "You can apply all or part of the amount on line 9 to your 2026
 * estimated tax" (ca-540-sched-x-inst-2025::sec::line-10-amount-you-want-applied-to-your-2026-estimated-tax::b01):
 * the stated amount, never more than line 9. Blank with no line 9 or nothing stated.
 */
export function line10(line9: number | undefined, stated: number | undefined): number | undefined {
  const wanted = roundDollars(stated);
  if (line9 === undefined || wanted === undefined || wanted <= 0) return undefined;
  return Math.min(wanted, line9);
}

/*
 * Lines 1 to 11. Line 3 adds lines 1 and 2, line 6 adds lines 4 and 5; line
 * 7 is the amount owed when line 3 is more, line 9 the refund subtotal when
 * line 6 is more (the form face). Line 11, the refund, is line 9 less line 10
 * (QUESTIONS.md item 3: the 2025 form prints no arithmetic for it).
 */
export function figurePartI(corrected: CorrectedResult, original: CaAmendedReturnFactValue): PartI {
  const line1 = corrected.amountOwed;
  const line4 = corrected.refund;
  const line3 = line1 + line2(original);
  const line6 = line4 + line5(original);
  const line9 = excessOf(line6, line3);
  const applied = line10(line9, original.appliedTo2026EstimatedTax);
  return {
    line1,
    line2: line2(original),
    line3,
    line4,
    line5: line5(original),
    line6,
    line7: excessOf(line3, line6),
    line9,
    line10: applied,
    line11: line9 === undefined ? undefined : line9 - (applied ?? 0),
  };
}
