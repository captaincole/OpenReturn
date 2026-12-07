/*
 * The deduction for the same donated items. Federal law has no such credit,
 * so the federal deduction stays whole and California's is smaller: the
 * difference is a Schedule CA (540) adjustment on the line that holds the
 * deduction, as for FTB 3547 (3547/deductionReduction.ts).
 * - Line 2, the credit on the taxpayer's own donations, reduces the deduction
 *   the taxpayer took for the cost of the items (capped at actual deducted
 *   cost when stated, ca-rtc-2025::sec::s17053.88.5::c): Schedule C goes to
 *   Schedule CA line 3 column C, Schedule F to line 6 column C
 *   (ca-540-sched-ca-inst-2025::sec::line-3-business-income-or-loss::b04,
 *   ::line-6-farm-income-or-loss::b01: "special credits").
 * - Line 3, the credits passed through on a Schedule K-1, reduces the
 *   entity's deduction at the entity level (ca-rtc-2025::sec::s17039::f,
 *   ::s17053.88.5::c) and reaches the owner on California Schedule K-1
 *   column (c) (caK1ScheduleEAdjustment), so FTB 3814 adds 0 on Schedule CA
 *   line 5 column C.
 * - A charitable deduction for the food (Schedule A) is a gap on Schedule CA
 *   Part II line 12 column B: the engine does not figure that column.
 * Each is 0 with no FTB 3814 and undefined while the form's own donations wait.
 */

import type { BaseFilingInfo } from "../../../filingInfo.js";
import { atLeast, roundDollars } from "../../../money.js";
import { unsupported, type Unsupported } from "../../../types.js";
import { donationValues, files3814 } from "./creditUsed.js";
import type { Form3814FilingInfo } from "./filingInfo.js";
import { line2, partILine2 } from "./lines.js";

/* The Schedule CA (540) Part I line whose deduction the credit reduces. */
export type ReducedLine = "line3" | "line5" | "line6";

const OWN_COST_LINE = { schedule_c: "line3", schedule_f: "line6" } as const;

const CHARITABLE_DEDUCTION_GAP = unsupported(
  "FTB 3814 line 2 reduces the charitable deduction taken on Schedule A for the donated food (ca-3814-inst-2025::sec::line-1::b01; R&TC 17053.88.5(c)), a Schedule CA (540) line 12 column B subtraction; the engine does not figure line 12 column B for it.",
);

/*
 * DECISION (2026-11-28, by the author): the deduction falls by the credit
 * figured on this year's donations (line 2, capped at the actual cost
 * deducted when stated), not by line 5.
 * - The instructions: "Any deduction allowed for these same costs must be
 *   reduced by the amount of credit figured for the current taxable year (the
 *   amount shown on line 5)" (ca-3814-inst-2025::sec::line-1::b01). Line 5
 *   also holds line 4, last year's carryover.
 * - The statute: the deduction "shall be reduced by the amount of the credit
 *   provided in subdivision (a)" (ca-rtc-2025::sec::s17053.88.5::c), 15% of
 *   the qualified value of this year's donations (::a).
 * The carryover is a credit figured in an earlier year, whose deduction was
 * reduced in that year, so the engine follows the words "for the current
 * taxable year" and the statute: line 2 only (capped at actual deducted costs
 * when stated); pass-through line 3 reduces the entity's deduction at the
 * entity level (R&TC 17039(f), 17053.88.5(c)), not on individual Schedule CA
 * line 5 column C.
 */
export function freshFruitDeductionReduction(
  info: BaseFilingInfo,
  line: ReducedLine,
): number | undefined {
  if (!files3814(info) || line === "line5") return 0;
  const form = info as Form3814FilingInfo;
  const values = donationValues(form);
  if (values === undefined) return undefined;
  const ownCredit = line2(partILine2(values));
  if (ownCredit === 0) return 0;
  const deductedOn = form.freshFruitDeductedOn;
  if (deductedOn === undefined) return undefined;
  if (deductedOn === "schedule_a" || deductedOn === "not_deducted") return 0;
  const reduction =
    form.freshFruitDeductedCost === undefined
      ? ownCredit
      : Math.min(ownCredit, roundDollars(atLeast(0, form.freshFruitDeductedCost)));
  return OWN_COST_LINE[deductedOn] === line ? reduction : 0;
}

/* Schedule CA (540) line 12 column B: a gap when the cost was a charitable deduction, else undefined. */
export function freshFruitCharitableGap(info: BaseFilingInfo): Unsupported | undefined {
  if (!files3814(info)) return undefined;
  const form = info as Form3814FilingInfo;
  return form.freshFruitDeductedOn === "schedule_a" ? CHARITABLE_DEDUCTION_GAP : undefined;
}
