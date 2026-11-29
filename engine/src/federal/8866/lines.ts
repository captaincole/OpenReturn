/*
 * Form 8866 arithmetic, one prior-year column at a time. Whole dollars: the
 * stated amounts round to the nearest dollar. The interest of each column, the
 * totals of column (c) and the net lines use Form 8697's functions
 * (federal/8697/lines.ts): the two forms state the same rules in the same
 * words, so the engine treats them the same way.
 */

import { roundDollars } from "../../money.js";

/* The recomputation year: the 2025 return (irs-8866-inst-2025::sec::specific-instructions::b01). */
export const RECOMPUTATION_YEAR = 2025;

/*
 * Prior-year columns on one form, (a) and (b): "If there are more than 2 prior
 * tax years, attach additional Forms 8866 as needed"
 * (irs-8866-inst-2025::sec::identifying-number::b01).
 */
export const COLUMNS_PER_FORM = 2;

/* Lines 1–6 of one prior-year column. */
export interface PriorYearLines {
  line1: number;
  line2: number;
  line3: number;
  line4: number;
  line5: number;
  line6: number;
}

export interface PriorYearInputs {
  taxableIncome: number;
  incomeAdjustment: number;
  taxOnAdjustedIncome: number;
  taxAsReported: number;
}

/*
 * Line 1 (the form face; irs-8866-inst-2025::sec::line-1::b01) and line 2
 * (::line-2::b01) as stated; line 3 "Combine lines 1 and 2"; lines 4 and 5 as
 * stated (::lines-4-and-5::b01); line 6 "Subtract line 5 from line 4" (the
 * form face). The pass-through entity rule of line 6 (line 2 times a rate,
 * ::line-6::b01) is for an entity's own return, which the engine does not prepare.
 */
export function priorYearLines(inputs: PriorYearInputs): PriorYearLines {
  const line1 = roundDollars(inputs.taxableIncome);
  const line2 = roundDollars(inputs.incomeAdjustment);
  const line4 = roundDollars(inputs.taxOnAdjustedIncome);
  const line5 = roundDollars(inputs.taxAsReported);
  return { line1, line2, line3: line1 + line2, line4, line5, line6: line4 - line5 };
}

/*
 * The recomputation-year column, lines 1–4 (the form face): line 1 is the 2025
 * return's taxable income, Form 1040 line 15; line 3 combines lines 1 and 2.
 */
export function recomputationYearLine3(
  line1: number | undefined,
  line2: number | undefined,
): number | undefined {
  return line1 === undefined || line2 === undefined ? undefined : line1 + line2;
}
