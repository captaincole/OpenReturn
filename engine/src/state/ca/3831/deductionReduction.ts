/*
 * The wage deduction the credit reduces. "The qualified taxpayer must reduce
 * any wage deduction claimed on their income tax returns by the amount of the
 * HHTC allowed for the taxable year, including any credit carried forward to
 * future years" (ca-3831-form-2025::sec::f-limitations::b01); R&TC
 * 17053.80(f): the deduction for wages paid to an eligible individual "shall
 * be reduced by the amount of the credit allowed by this section"
 * (ca-rtc-2025::sec::s17053.80::f). Federal law has no such credit, so the
 * federal deduction stays whole and California's is smaller: the difference
 * is a Schedule CA (540) column C adjustment on the line that holds the
 * deduction, as for FTB 3814 (3814/deductionReduction.ts).
 * - Line 1, the credit allowed for 2025 on the taxpayer's own employees, used
 *   or carried forward: Schedule C goes to Schedule CA line 3 column C,
 *   Schedule F to line 6 column C
 *   (ca-540-sched-ca-inst-2025::sec::line-3-business-income-or-loss::b01,
 *   ::line-6-farm-income-or-loss::b01: "special credits").
 * - Line 2, the credits passed through on a Schedule K-1: the pass-through
 *   entity is the qualified taxpayer/employer that reduces its own wage
 *   deduction on its California entity return (R&TC 17053.80(b)(8), (f);
 *   ca-3831-form-2025::sec::f-limitations::b01), reflected on California
 *   Schedule K-1 column (c) (`caK1ScheduleEAdjustment`), so FTB 3831 adds 0
 *   on Schedule CA line 5 column C.
 * - Line 3, last year's carryover: its wages were reduced in the year the
 *   credit was allowed, so it reduces nothing now.
 * Each is 0 with no FTB 3831 and undefined while the form's lines wait.
 */

import type { BaseFilingInfo } from "../../../filingInfo.js";
import type { Unsupported } from "../../../types.js";
import { files3831, homelessHiringLines } from "./creditUsed.js";
import type { Form3831FilingInfo } from "./filingInfo.js";

/* The Schedule CA (540) Part I line whose deduction the credit reduces. */
export type ReducedLine = "line3" | "line5" | "line6";

const OWN_WAGES_LINE = { schedule_c: "line3", schedule_f: "line6" } as const;

export function homelessHiringDeductionReduction(
  info: BaseFilingInfo,
  line: ReducedLine,
): number | Unsupported | undefined {
  if (!files3831(info) || line === "line5") return 0;
  const form = info as Form3831FilingInfo;
  const lines = homelessHiringLines(form);
  if (lines === undefined) return undefined;
  const business = form.form3831?.business;
  if (business === undefined || OWN_WAGES_LINE[business.wagesDeductedOn] !== line) return 0;
  if (lines.own?.gap !== undefined) return lines.own.gap;
  return lines.own?.line1 ?? 0;
}
