/*
 * Form 8911, Rev. December 2025: pure arithmetic. Each Schedule A (Form 8911)
 * is one single item of refueling property (federal/8911-schedule-a/lines.ts);
 * Form 8911 adds them and limits the personal part to the tax.
 */

import { atLeast, roundDollars, sumOrBlank } from "../../money.js";

/* Form 8911 lines 1 and 4: the totals of Schedule A lines 16 and 21; blank with none. */
export function scheduleATotal(amounts: ReadonlyArray<number | undefined>): number | undefined {
  return sumOrBlank(...amounts);
}

/* Form 8911 Part I: line 2 the K-1 credits, line 3 "Add lines 1 and 2". */
export function partITotals(line1: number | undefined, k1Credit: number | undefined) {
  const line2 = k1Credit === undefined || k1Credit === 0 ? undefined : roundDollars(k1Credit);
  return { line1, line2, line3: sumOrBlank(line1, line2) };
}

export interface NetRegularTax {
  line5: number;
  line6a?: number;
  line6b?: number;
  line6c: number;
  /* Line 7: "If zero or less, enter -0- and stop here". */
  line7: number;
}

/* Lines 5–7 (blank form): regular tax before credits, less the credits that come first. */
export function netRegularTax(
  line5: number,
  line6a: number | undefined,
  line6b: number | undefined,
): NetRegularTax {
  const line6c = sumOrBlank(line6a, line6b) ?? 0;
  return { line5, line6a, line6b, line6c, line7: atLeast(0, line5 - line6c) };
}

/*
 * Lines 9 and 10 (blank form): line 7 less the tentative minimum tax; "If zero
 * or less, enter -0- and stop here", so line 10 stays blank. Line 10 is the
 * smaller of line 4 and line 9; the part that does not fit is lost
 * (irs-8911-inst-2025::sec::line-10::b01).
 */
export function personalCreditLines(line4: number, line7: number, line8: number) {
  const line9 = atLeast(0, line7 - line8);
  return { line9, line10: line9 === 0 ? undefined : Math.min(line4, line9) };
}
