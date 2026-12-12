/*
 * Form 6781's amounts on Schedule D. Lines 4 and 11 take line 8 − 11a + 13a and
 * line 9 − 11b + 13b. With section 1256 gain deferred into a QOF this year
 * (Form 8997, code A), lines 8 and 9 go on Form 8949 instead: "enter it in Part
 * I of a Form 8949 with box B checked (if you received a Form 1099-B or
 * substitute statement for every transaction included on line 1) or box C
 * checked (if you can't check box B). Enter 'Form 6781, Part I' on line 1 in
 * column (a). Enter the gain or (loss) in column (h)"
 * (irs-6781-form-2025::sec::line-8::b01; line 9, Part II, box E or F,
 * ::line-9::b01). Form 8949's box total then includes the row, and Schedule D
 * line 2 or 3 (9 or 10) takes that total; Part II's amounts stay on lines 4 and
 * 11. Form 8949 does not print the row: its totals name it (8997/resolveInfo.ts).
 */

import type { PartAmount } from "../../lineAmount.js";
import type { ScheduleDFilingInfo } from "./filingInfo.js";

const deferred = (info: ScheduleDFilingInfo): boolean =>
  info.mustFile?.["form-6781"]?.value === true && info.qofSection1256Deferred === true;

/*
 * Line 4 or 11's part from Form 6781: the whole amount, or Part II's alone while
 * section 1256 gain is deferred into a QOF.
 */
export function form6781Part(
  info: ScheduleDFilingInfo,
  line: "scheduleDLine4" | "scheduleDLine11",
): PartAmount {
  if (info.mustFile?.["form-6781"]?.value !== true) return "none";
  if (!deferred(info)) return info.form6781?.[line];
  return info.form6781?.[line === "scheduleDLine4" ? "partIIOnlyLine4" : "partIIOnlyLine11"];
}

/* The Schedule D line of the "Form 6781, Part I" row: 2 or 3 (box B or C), 9 or 10 (box E or F). */
const ROW_LINES = {
  "2": { boxB: true, field: "line8" },
  "3": { boxB: false, field: "line8" },
  "9": { boxB: true, field: "line9" },
  "10": { boxB: false, field: "line9" },
} as const;

/*
 * Column (h) of line 2, 3, 9 or 10: the "Form 6781, Part I" row in the line's
 * box, "none" when the row is in another box or there is none. With no line 1
 * row box B cannot be checked, so the row is in box C (F).
 */
export function form6781RowPart(line: string, info: ScheduleDFilingInfo): PartAmount {
  const row = ROW_LINES[line as keyof typeof ROW_LINES];
  const plan = info.form6781;
  if (row === undefined || !deferred(info) || plan === undefined) return "none";
  if ((plan.form8949BoxB === true) !== row.boxB) return "none";
  return plan[row.field];
}
