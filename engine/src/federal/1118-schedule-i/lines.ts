/*
 * The arithmetic of Schedule I (Form 1118): pure functions on stated amounts,
 * no facts and no engine. Every amount is rounded to the nearest dollar before
 * it is added, as each box takes whole dollars.
 */

import type { Form1118ScheduleIRow } from "../../facts/index.js";
import { atLeast, roundDollars, sumOrBlank } from "../../money.js";

/*
 * DECISION (2026-11-29, by the author, 1118-schedule-i-2): line 2 uses 21%
 * for every filer, a section 962 elector too. Schedule I: "At the time this
 * schedule went to print, the highest rate of tax specified under section
 * 11(b) was 21%" (irs-1118-schi-form-2025::sec::line-2::b01). Pub. 514, for
 * individuals: the income "multiplied by a fraction equal to your pre-credit
 * U.S. tax liability divided by your worldwide taxable income"
 * (irs-pub-514-2025::sec::taxes-on-combined-foreign-oil-and::b01). The
 * engine follows Schedule I, because a form's own instructions decide how it
 * is filled and Pub. 514 is the guide for Form 1116.
 */
export const HIGHEST_CORPORATE_RATE = 0.21;

/* Part I prints lines A to F; more need an attached page, which the engine does not write. */
export const PART_I_LINES = 6;

/* The amount columns of one Part I line (2 to 13; columns 1(a) and 1(b) are text). */
export interface PartILine {
  col2: number | undefined;
  col3: number | undefined;
  col4: number | undefined;
  col5: number | undefined;
  col6: number | undefined;
  col7: number | undefined;
  col8: number | undefined;
  col9: number | undefined;
  col10: number | undefined;
  col11: number | undefined;
  col12: number | undefined;
  col13: number | undefined;
}

export type PartIColumn = keyof PartILine;
export const PART_I_COLUMNS: readonly PartIColumn[] = [
  "col2",
  "col3",
  "col4",
  "col5",
  "col6",
  "col7",
  "col8",
  "col9",
  "col10",
  "col11",
  "col12",
  "col13",
];

/*
 * Column 10: "For each country, subtract column 9 from column 6"
 * (irs-1118-schi-form-2025::sec::part-i::b03). A line with deductions and no
 * income shows the loss; a line with neither is blank.
 */
export function taxableIncome(col6: number | undefined, col9: number | undefined) {
  if (col6 === undefined && col9 === undefined) return undefined;
  return (col6 ?? 0) - (col9 ?? 0);
}

/*
 * One line of Part I (irs-1118-schi-form-2025::sec::face-part-i::b01): column
 * 6 adds columns 2 to 5, column 9 adds columns 7 and 8, column 10 is column 6
 * less column 9, and column 13 adds columns 11 and 12.
 */
export function partILine(row: Form1118ScheduleIRow): PartILine {
  const col2 = roundDollars(row.extractionIncome);
  const col3 = roundDollars(row.oilRelatedIncome);
  const col4 = roundDollars(row.inclusions);
  const col5 = roundDollars(row.otherIncome);
  const col6 = sumOrBlank(col2, col3, col4, col5);
  const col7 = roundDollars(row.allocableDeductions);
  const col8 = roundDollars(row.apportionedDeductions);
  const col9 = sumOrBlank(col7, col8);
  const col10 = taxableIncome(col6, col9);
  const col11 = roundDollars(row.taxesPaidOrAccrued);
  const col12 = roundDollars(row.taxesDeemedPaid);
  const col13 = sumOrBlank(col11, col12);
  return { col2, col3, col4, col5, col6, col7, col8, col9, col10, col11, col12, col13 };
}

/*
 * The "Totals" line adds lines A to F in each column. "When totaling the
 * column 10 amounts, note that a taxable loss from a foreign country offsets
 * taxable income from other countries" (irs-1118-schi-form-2025::sec::part-i::b03).
 */
export function partITotals(lines: readonly PartILine[]): PartILine {
  const totals = {} as PartILine;
  for (const column of PART_I_COLUMNS) {
    totals[column] = sumOrBlank(...lines.map((line) => line[column]));
  }
  return totals;
}

export interface PartIILines {
  line1: number;
  line2: number;
  line3: number;
  line4: number;
}

/*
 * Part II (irs-1118-schi-form-2025::sec::face-part-ii::b01): line 1 is "the
 * total from Part I, column 10, minus any recapture described in section
 * 907(c)(4)" (::line-1::b01); line 2 multiplies it by the rate; line 3 is
 * column 13's total; line 4 subtracts line 2 from line 3, and 0 when that is
 * zero or less.
 *
 * DECISION (2026-11-29, by the author, 1118-schedule-i-1): when line 1 is
 * zero or less, line 2 is 0, so line 4 is all of line 3 and never more. The
 * face: "Multiply line 1 by the highest rate of tax under section 11(b)" and
 * "subtract line 2 from line 3" (::face-part-ii::b01), which with a loss on
 * line 1 gives a negative line 2 and a reduction above the taxes. The
 * regulation: "FOGEI taxes are reduced by the amount by which they exceed a
 * limitation level" (cfr-26-2025::sec::s1.907(a)-1::a), so the reduction can
 * take away the oil and gas taxes, not more. The engine follows the
 * regulation, because line 4 goes to Schedule G line B, where a larger
 * amount would cut the category's other foreign taxes.
 */
export function partIILines(
  totals: PartILine,
  recapture: number | undefined,
  rate: number = HIGHEST_CORPORATE_RATE,
): PartIILines {
  const line1 = (totals.col10 ?? 0) - (roundDollars(recapture) ?? 0);
  const line2 = line1 > 0 ? roundDollars(line1 * rate) : 0;
  const line3 = totals.col13 ?? 0;
  const line4 = atLeast(0, line3 - line2);
  return { line1, line2, line3, line4 };
}

export interface PartIIILines {
  line1: number;
  line2: number | undefined;
  line3: number | undefined;
}

/*
 * Part III (irs-1118-schi-form-2025::sec::face-part-iii::b01): line 1
 * subtracts Part II line 3 from Part II line 2, "If zero or less, enter -0-
 * and do not complete the remainder of Part III"; line 2 is the carryover;
 * line 3 is the smaller of lines 1 and 2. With no carryover, lines 2 and 3
 * are blank: nothing goes to Schedule B, Part II, line 5.
 */
export function partIIILines(partII: PartIILines, carryover: number | undefined): PartIIILines {
  const line1 = atLeast(0, partII.line2 - partII.line3);
  const line2 = line1 > 0 ? roundDollars(carryover) : undefined;
  const line3 = line2 === undefined ? undefined : Math.min(line1, line2);
  return { line1, line2, line3 };
}
