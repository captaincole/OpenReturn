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
 *   "special credits").
 * - Line 7, a credit passed through on a Schedule K-1, reduces the entity's
 *   deduction that reaches the taxpayer on the K-1: Schedule CA line 5 column
 *   C, where the K-1 income is, as FTB 3814 line 3 does (QUESTIONS.md).
 * Line 8, last year's carryover, reduced last year's deduction. Each is 0
 * with no FTB 3820 and undefined while the form's lines wait.
 */

import type { BaseFilingInfo } from "../../../filingInfo.js";
import { sum } from "../../../money.js";
import { unsupported, type Unsupported } from "../../../types.js";
import { files3820, highRoadFormLines } from "./creditUsed.js";
import type { Form3820FilingInfo } from "./filingInfo.js";

/* The Schedule CA (540) Part I line whose deduction the credit reduces. */
export type ReducedLine = "line3" | "line5" | "line6";

const OWN_COST_LINE = { schedule_c: "line3", schedule_f: "line6" } as const;

export const HIGH_ROAD_WITH_3801_GAP =
  "FTB 3820 line 7 (a K-1 high-road cannabis credit) reduces the entity's deduction for the same expenditures (ca-3820-inst-2025::sec::e-limitations::b01), and with FTB 3801 filed the K-1's California difference goes through FTB 3801's Schedule E worksheet, which does not take it.";

const isGap = (value: unknown): value is Unsupported =>
  typeof value === "object" && value !== null && "unsupported" in value;

/*
 * The amount the credit takes off the deduction on `line`: "the amount of
 * HRCTC credit allowed", line 6 for the business's own expenditures (the
 * credit figured for this year; QUESTIONS.md) and line 7 for the K-1 credits.
 */
export function highRoadDeductionReduction(
  info: BaseFilingInfo,
  line: ReducedLine,
): number | Unsupported | undefined {
  if (!files3820(info)) return 0;
  const forms = highRoadFormLines(info);
  if (forms === undefined || isGap(forms)) return forms;
  if (line === "line5") return sum(...forms.map((form) => form.line7));
  const own = forms.find((form) => form.kind === "own");
  if (own === undefined || (own.line6 ?? 0) === 0) return 0;
  const deductedOn = (info as Form3820FilingInfo).highRoadOwn?.deductedOn;
  if (deductedOn === undefined) return undefined;
  return OWN_COST_LINE[deductedOn] === line ? (own.line6 ?? 0) : 0;
}

/* The gap for Schedule CA line 5 with FTB 3801 filed and a K-1 credit above 0. */
export const highRoadWith3801Gap = () => unsupported(HIGH_ROAD_WITH_3801_GAP);
