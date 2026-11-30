/*
 * Form 8992's lines, read from Schedule A (Form 8992). The U.S. shareholder
 * here is an individual, never a member of a U.S. consolidated group, so every
 * line takes the "not a member" text of the face, which points to Schedule A,
 * line 1 (irs-8992-inst-2025::sec::specific-instructions::b01).
 *
 * The arithmetic is not repeated here: Schedule A computes Form 8992's amounts
 * once (federal/8992-schedule-a/lines.ts, form8992Amounts), because its column
 * (l) multiplies Part II, line 5. This file takes those amounts and applies the
 * printed-zero rule: a line that only copies a Schedule A total is blank when
 * that total is blank (no CFC has an amount in its column). So line 5 here is
 * always the amount column (l) allocates.
 */

import type { Form8992ScheduleAFigures } from "../8992-schedule-a/filingInfo.js";

export interface Form8992PartI {
  /* Line 1: "enter the total from Schedule A (Form 8992), line 1, column (e)" (irs-8992-face-2025::sec::face-part-i::b01). */
  line1?: number;
  /* Line 2: the total of column (f), a positive amount the form prints in parentheses (the face). */
  line2?: number;
  /* Line 3: "Combine lines 1 and 2. If zero or less, stop here" (the face): below 0 prints below 0. */
  line3: number;
}

export interface Form8992PartII {
  /* Line 1: "Enter amount from Part I, line 3" (irs-8992-face-2025::sec::face-part-ii::b01). */
  line1: number;
  /* Line 2: 10% of the column (g) total (the face); blank with no column (g) amount. */
  line2?: number;
  /* Line 3a: the column (j) total; line 3b: the column (i) total (the face). */
  line3a?: number;
  line3b?: number;
  /* Lines 3c, 4 and 5: "If zero or less, enter -0-" (::b01, ::b02): they always print. */
  line3c: number;
  line4: number;
  line5: number;
}

export interface Form8992Lines {
  partI: Form8992PartI;
  /*
   * "If the amount on line 3 is zero or negative, do not complete Part II of
   * Form 8992" (irs-8992-inst-2025::sec::part-i::b01): undefined then.
   */
  partII?: Form8992PartII;
}

/* A Schedule A total as Form 8992 copies it: blank when the column has no amount. */
const copied = (total: number | undefined, amount: number): number | undefined =>
  total === undefined ? undefined : amount;

/* Form 8992's printed lines, from Schedule A's figures and its one computation of the form. */
export function form8992Lines(figures: Form8992ScheduleAFigures): Form8992Lines {
  const totals = figures.totals.amounts;
  const amounts = figures.form8992;
  const partI: Form8992PartI = {
    line1: copied(totals.e, amounts.partILine1),
    line2: copied(totals.f, amounts.partILine2),
    line3: amounts.partILine3,
  };
  const computed = amounts.partII;
  if (computed === undefined) return { partI };
  return {
    partI,
    partII: {
      line1: computed.line1,
      line2: copied(totals.g, computed.line2),
      line3a: copied(totals.j, computed.line3a),
      line3b: copied(totals.i, computed.line3b),
      line3c: computed.line3c,
      line4: computed.line4,
      line5: computed.line5,
    },
  };
}
