/*
 * The deduction for the same expenditures. "Any deduction or credit otherwise
 * allowed for any qualified expenditure must be reduced by the amount of
 * HRCTC credit allowed" (ca-3820-inst-2025::sec::e-limitations::b01; R&TC
 * 17053.64(h), ca-rtc-2025::sec::s17053.64::h). The engine's Schedule C
 * deducts the business's expenses, so the reduction is a Schedule CA (540)
 * column C addition on the line that holds the deduction, as for FTB 3547 and
 * FTB 3814 (each deductionReduction.ts).
 * Known gap: federal law disallows the expenses of a commercial cannabis
 * business (IRC 280E; ca-540-sched-ca-inst-2025::sec::line-3-business-income-or-loss::b04),
 * and every own FTB 3820 is a Type-10 or Type-12 licensee that sells cannabis.
 * The engine's Schedule C applies no 280E disallowance (FTB 4197 QUESTIONS.md
 * item 8). With it, line 3 would take the expenses less this reduction in
 * column B instead: line 3's California amount is the same, but Schedule C,
 * the self-employment tax and every federal line after them change
 * (QUESTIONS.md, "Proposals for a discussion").
 * - Line 6, the credit on the business's own expenditures: the wages,
 *   benefits, safety and training costs are business expenses on Schedule C
 *   (Schedule CA line 3) or, for a farm, Schedule F (line 6)
 *   (ca-540-sched-ca-inst-2025::sec::line-3-business-income-or-loss::b01:
 *   "special credits"). When line 2 includes capitalized safety equipment
 *   (`safetyIncludesCapitalized`), the credit on that equipment reduces its
 *   California depreciable basis on FTB 3885A rather than year-1 deductions,
 *   which is reported as a named gap.
 * - Line 7, a credit passed through on a Schedule K-1, reduces the entity's
 *   deduction at the entity level (R&TC 17053.64(h)) and reaches the owner on
 *   California Schedule K-1 column (c) (`caK1ScheduleEAdjustment`), so FTB
 *   3820 adds 0 on Schedule CA line 5 column C (matching 3814 and 3831).
 * Line 8, last year's carryover, reduced last year's deduction. Each is 0
 * with no FTB 3820 and undefined while the form's lines wait.
 */

import type { BaseFilingInfo } from "../../../filingInfo.js";
import { unsupported, type Unsupported } from "../../../types.js";
import { files3820, highRoadFormLines } from "./creditUsed.js";
import type { Form3820FilingInfo } from "./filingInfo.js";

/* The Schedule CA (540) Part I line whose deduction the credit reduces. */
export type ReducedLine = "line3" | "line5" | "line6";

const OWN_COST_LINE = { schedule_c: "line3", schedule_f: "line6" } as const;

export const CAPITALIZED_SAFETY_GAP =
  "FTB 3820 line 2 includes capitalized safety equipment, so the HRCTC credit on that equipment reduces its California depreciable basis on FTB 3885A rather than year-1 deductions on Schedule CA (540) line 3 or 6 (ca-3820-inst-2025::sec::e-limitations::b01; ca-540-sched-ca-inst-2025::sec::line-3-business-income-or-loss::b01; R&TC 17053.64(h)); the engine does not figure that basis adjustment.";

const isGap = (value: unknown): value is Unsupported =>
  typeof value === "object" && value !== null && "unsupported" in value;

/*
 * The amount the credit takes off the deduction on `line`: "the amount of
 * HRCTC credit allowed", line 6 for the business's own expenditures (the
 * credit figured for this year; QUESTIONS.md) and 0 for line 5 (pass-through
 * entities reduce deductions at the entity level).
 */
export function highRoadDeductionReduction(
  info: BaseFilingInfo,
  line: ReducedLine,
): number | Unsupported | undefined {
  if (!files3820(info) || line === "line5") return 0;
  const forms = highRoadFormLines(info);
  if (forms === undefined || isGap(forms)) return forms;
  const own = forms.find((form) => form.kind === "own");
  if (own === undefined || (own.line6 ?? 0) === 0) return 0;
  const ownInfo = (info as Form3820FilingInfo).highRoadOwn;
  const deductedOn = ownInfo?.deductedOn;
  if (deductedOn === undefined) return undefined;
  if (OWN_COST_LINE[deductedOn] !== line) return 0;
  if (ownInfo?.safetyIncludesCapitalized === true && (ownInfo.safety ?? 0) > 0) {
    return unsupported(CAPITALIZED_SAFETY_GAP);
  }
  return own.line6 ?? 0;
}
