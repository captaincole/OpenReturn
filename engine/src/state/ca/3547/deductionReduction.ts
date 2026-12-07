/*
 * The deduction for the same costs. "This credit is taken in lieu of any
 * deduction otherwise allowable for the same eligible transportation costs.
 * Any deduction allowed for these same costs must be reduced by the amount of
 * credit figured for the current taxable year (the amount shown on line 4)"
 * (ca-3547-form-2025::sec::d-definitions::b04). Federal law has no such
 * credit, so the federal deduction stays whole and California's is smaller:
 * the difference is a Schedule CA (540) column C addition, on the line that
 * holds the deduction.
 * - Line 2, the credit on the taxpayer's own costs, reduces the deduction the
 *   taxpayer took: Schedule C goes to Schedule CA line 3, Schedule F to line 6
 *   (ca-540-sched-ca-inst-2025::sec::line-3-business-income-or-loss::b04,
 *   ::line-6-farm-income-or-loss::b01: "special credits"). A charitable
 *   out-of-pocket deduction on Schedule A is a blocking gap on Schedule CA
 *   Part II lines 11 and 14 column B (`agTransportCharitableGap`).
 * - Line 3, the credits passed through on a Schedule K-1, reduces the
 *   entity's deduction that reaches the taxpayer on the K-1: Schedule CA
 *   line 5 column C only when no California Schedule K-1 column (c) adjustment
 *   (`caK1ScheduleEAdjustment`) is stated; when California K-1 column (c) is
 *   stated on a non-FTB 3801 return, it already reflects the entity-level
 *   deduction reduction, so line 3 is not added again (QUESTIONS.md).
 * Each is 0 with no FTB 3547 and undefined while the form's lines wait.
 */

import type { BaseFilingInfo } from "../../../filingInfo.js";
import { unsupported, type Unsupported } from "../../../types.js";
import type { ScheduleCaFilingInfo } from "../schedule-ca/filingInfo.js";
import { agTransportLines, files3547 } from "./creditUsed.js";
import type { Form3547FilingInfo } from "./filingInfo.js";

/* The Schedule CA (540) line whose deduction the credit reduces. */
export type ReducedLine = "line3" | "line5" | "line6";

const OWN_COSTS_LINE = { schedule_c: "line3", schedule_f: "line6" } as const;

const CHARITABLE_DEDUCTION_GAP = unsupported(
  "FTB 3547 line 2 reduces the charitable deduction taken on Schedule A line 11 for the donated agricultural product transportation costs (ca-3547-form-2025::sec::d-definitions::b04; ca-rtc-2025::sec::s17053.12::b), a Schedule CA (540) Part II line 11 column B subtraction; the engine does not figure line 11 column B for it.",
);

/* The column C amount the credit adds on one Schedule CA (540) line. */
export function agTransportDeductionReduction(
  info: BaseFilingInfo,
  line: ReducedLine,
): number | undefined {
  if (!files3547(info)) return 0;
  const form = info as Form3547FilingInfo & Pick<ScheduleCaFilingInfo, "caK1ScheduleEAdjustment">;
  const lines = agTransportLines(form);
  if (lines === undefined) return undefined;
  if (line === "line5") {
    if (
      typeof form.caK1ScheduleEAdjustment === "number" &&
      info.mustFile?.["form-3801"]?.value !== true
    ) {
      return 0;
    }
    return lines.line3;
  }
  const deductedOn = form.agTransportDeductedOn;
  if (deductedOn === undefined) return undefined;
  if (deductedOn === "not_deducted" || deductedOn === "schedule_a") return 0;
  return OWN_COSTS_LINE[deductedOn] === line ? lines.line2 : 0;
}

/* Schedule CA (540) Part II lines 11 and 14 column B: a gap when own costs were deducted on Schedule A, else undefined. */
export function agTransportCharitableGap(info: BaseFilingInfo): Unsupported | undefined {
  if (!files3547(info)) return undefined;
  const form = info as Form3547FilingInfo;
  if (form.agTransportDeductedOn !== "schedule_a") return undefined;
  if (form.agTransportCosts !== undefined && form.agTransportCosts <= 0) return undefined;
  return CHARITABLE_DEDUCTION_GAP;
}
