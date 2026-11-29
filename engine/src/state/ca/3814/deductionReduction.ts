/*
 * The deduction for the same donated items. Federal law has no such credit,
 * so the federal deduction stays whole and California's is smaller: the
 * difference is a Schedule CA (540) adjustment on the line that holds the
 * deduction, as for FTB 3547 (3547/deductionReduction.ts).
 * - Line 2, the credit on the taxpayer's own donations, reduces the deduction
 *   the taxpayer took for the cost of the items: Schedule C goes to Schedule
 *   CA line 3 column C, Schedule F to line 6 column C
 *   (ca-540-sched-ca-inst-2025::sec::line-3-business-income-or-loss::b04,
 *   ::line-6-farm-income-or-loss::b01: "special credits").
 * - Line 3, the credits passed through on a Schedule K-1, reduces the
 *   entity's deduction that reaches the taxpayer on the K-1: Schedule CA
 *   line 5 column C, where the K-1 income is (QUESTIONS.md).
 * - A charitable deduction for the food (Schedule A) is a gap on Schedule CA
 *   Part II line 12 column B: the engine does not figure that column.
 * Each is 0 with no FTB 3814 and undefined while the form's lines wait.
 */

import type { BaseFilingInfo } from "../../../filingInfo.js";
import { unsupported, type Unsupported } from "../../../types.js";
import { files3814, freshFruitLines } from "./creditUsed.js";
import type { Form3814FilingInfo } from "./filingInfo.js";

/* The Schedule CA (540) Part I line whose deduction the credit reduces. */
export type ReducedLine = "line3" | "line5" | "line6";

const OWN_COST_LINE = { schedule_c: "line3", schedule_f: "line6" } as const;

const isGap = (value: unknown): value is Unsupported =>
  typeof value === "object" && value !== null && "unsupported" in value;

const CHARITABLE_DEDUCTION_GAP = unsupported(
  "FTB 3814 line 2 reduces the charitable deduction taken on Schedule A for the donated food (ca-3814-inst-2025::sec::line-1::b01; R&TC 17053.88.5(c)), a Schedule CA (540) line 12 column B subtraction; the engine does not figure line 12 column B for it.",
);

/*
 * DECISION (2026-11-28, by the author): the deduction falls by the credit
 * figured on this year's donations, line 2 (and line 3 for the K-1 credits),
 * not by line 5.
 * - The instructions: "Any deduction allowed for these same costs must be
 *   reduced by the amount of credit figured for the current taxable year (the
 *   amount shown on line 5)" (ca-3814-inst-2025::sec::line-1::b01). Line 5
 *   also holds line 4, last year's carryover.
 * - The statute: the deduction "shall be reduced by the amount of the credit
 *   provided in subdivision (a)" (ca-rtc-2025::sec::s17053.88.5::c), 15% of
 *   the qualified value of this year's donations (::a).
 * The carryover is a credit figured in an earlier year, whose deduction was
 * reduced in that year, so the engine follows the words "for the current
 * taxable year" and the statute: line 2 plus line 3, as FTB 3547 uses its
 * line 4 (the current credit without the carryover).
 */
export function freshFruitDeductionReduction(
  info: BaseFilingInfo,
  line: ReducedLine,
): number | Unsupported | undefined {
  if (!files3814(info)) return 0;
  const form = info as Form3814FilingInfo;
  const lines = freshFruitLines(form);
  if (lines === undefined || isGap(lines)) return lines;
  if (line === "line5") return lines.line3;
  if (lines.line2 === 0) return 0;
  const deductedOn = form.freshFruitDeductedOn;
  if (deductedOn === undefined) return undefined;
  if (deductedOn === "schedule_a" || deductedOn === "not_deducted") return 0;
  return OWN_COST_LINE[deductedOn] === line ? lines.line2 : 0;
}

/* Schedule CA (540) line 12 column B: a gap when the cost was a charitable deduction, else undefined. */
export function freshFruitCharitableGap(info: BaseFilingInfo): Unsupported | undefined {
  if (!files3814(info)) return undefined;
  const form = info as Form3814FilingInfo;
  return form.freshFruitDeductedOn === "schedule_a" ? CHARITABLE_DEDUCTION_GAP : undefined;
}
