/*
 * Column (g) of lines 1b, 2, 3, 8b, 9 and 10: the column (g) totals of every
 * Form 8949 with the line's boxes checked. "Enter each total here and include
 * on your Schedule D, line 1b (if Box A or Box G above is checked), line 2 (if
 * Box B or Box H above is checked), or line 3 (if Box C or Box I above is
 * checked)" (Form 8949, line 2). The amounts come from Form 8949's per-box
 * totals (8949/copyPlan.ts totalsByBox), the one path from the sales.
 */

import type { Form8949Box } from "../../facts/index.js";
import { formatDollars, roundDollars, sum, sumOrBlank } from "../../money.js";
import { unsupported, type Unsupported } from "../../types.js";
import type { BoxTotals } from "../8949/copyPlan.js";
import type { ScheduleDFilingInfo } from "./filingInfo.js";

/*
 * Lines 3 and 10 also hold the qualified opportunity fund rows (codes Z and Y)
 * that Form 8997 reports and Form 8949 does not print yet
 * (irs-8949-inst-2025::sec::how-to-report-an-election-to-defer-tax-on::b01, b02;
 * how-to-report-gain-previously-deferred-in-a::b01).
 */
export const QOF_TERM: Record<string, "shortTerm" | "longTerm"> = {
  "3": "shortTerm",
  "10": "longTerm",
};

export function qofGapOf(line: string, info: ScheduleDFilingInfo): string | undefined {
  const term = QOF_TERM[line];
  return term === undefined ? undefined : info.qofScheduleDGaps?.[term];
}

function boxTotalsOf(boxes: readonly Form8949Box[], info: ScheduleDFilingInfo): BoxTotals[] {
  return boxes.map((box) => info.form8949BoxTotals?.[box]).filter((total) => total !== undefined);
}

/*
 * A line with Form 8949 sales has the boxes' column (g) total, 0 when no sale
 * has an adjustment (printed blank by blankZeroDollars). Lines 3 and 10 add
 * the QOF rows; there a box counts only when a row prints a column (g) amount,
 * so a line with neither stays blank.
 */
export function columnG(
  line: string,
  boxes: readonly Form8949Box[],
  info: ScheduleDFilingInfo,
): number | Unsupported | undefined {
  const totals = boxTotalsOf(boxes, info);
  const gap = totals.find((total) => total.gap !== undefined)?.gap ?? qofGapOf(line, info);
  if (gap !== undefined) return unsupported(gap);
  if (totals.some((total) => total.waits === true)) return undefined;
  const term = QOF_TERM[line];
  if (term === undefined) {
    return totals.length > 0
      ? roundDollars(sum(...totals.map((total) => total.adjustment)))
      : undefined;
  }
  const adjusted = totals.filter((total) => total.adjusted === true);
  const rows =
    adjusted.length > 0
      ? roundDollars(sum(...adjusted.map((total) => total.adjustment)))
      : undefined;
  return sumOrBlank(rows, info.qofColumnG?.[term]);
}

/*
 * Lines 1b, 2, 8b and 9 print a 0 total blank, the way Form 8949 leaves an
 * unadjusted column (g) blank ("For most transactions, you don't need to
 * complete columns (f) and (g) and can leave them blank",
 * irs-8949-inst-2025::sec::part-ii::b30).
 */
export function blankZeroDollars(value: number): string {
  return value === 0 ? "" : formatDollars(value);
}
