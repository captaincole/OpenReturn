/*
 * The deduction for the same expenditures. "Any deduction or credit otherwise
 * allowed for any qualified expenditure must be reduced by the amount of
 * HRCTC credit allowed" (ca-3820-inst-2025::sec::e-limitations::b01; R&TC
 * 17053.64(h), ca-rtc-2025::sec::s17053.64::h). The engine's Schedule C
 * deducts the business's expenses, so the reduction is a Schedule CA (540)
 * column C addition on the line that holds the deduction, as for FTB 3547 and
 * FTB 3814 (each deductionReduction.ts).
 * Federal law disallows the expenses of a commercial cannabis business (IRC
 * 280E), and every own FTB 3820 is a Type-10 or Type-12 licensee that sells
 * cannabis, so its business is subject to 280E (facts/kinds/section280E.ts,
 * decision facts-4). Schedule CA line 3 column B gives the whole expenses
 * back (schedule-ca/section280E.ts), and this reduction stays in column C
 * (decision schedule-ca-4).
 * - Line 6, the credit on the business's own expenditures: the wages,
 *   benefits, safety and training costs are business expenses on Schedule C
 *   (Schedule CA line 3) or, for a farm, Schedule F (line 6)
 *   (ca-540-sched-ca-inst-2025::sec::line-3-business-income-or-loss::b01:
 *   "special credits"). When line 2 includes capitalized safety equipment
 *   (`safetyIncludesCapitalized`), the credit on that equipment reduces its
 *   California depreciable basis on FTB 3885A rather than year-1 deductions
 *   ("Basis adjustments related to" credits,
 *   ca-540-sched-ca-inst-2025::sec::line-3-business-income-or-loss::b01), so
 *   the column C addition leaves it out (capitalizedSafetyCredit).
 * - Line 7, a credit passed through on a Schedule K-1, reduces the entity's
 *   deduction at the entity level (R&TC 17053.64(h)) and reaches the owner on
 *   California Schedule K-1 column (c) (`caK1ScheduleEAdjustment`), so FTB
 *   3820 adds 0 on Schedule CA line 5 column C (matching 3814 and 3831).
 * Line 8, last year's carryover, reduced last year's deduction. Each is 0
 * with no FTB 3820 and undefined while the form's lines wait.
 */

import type { BaseFilingInfo } from "../../../filingInfo.js";
import { roundDollars } from "../../../money.js";
import type { Unsupported } from "../../../types.js";
import { files3820, highRoadFormLines } from "./creditUsed.js";
import type { Form3820FilingInfo } from "./filingInfo.js";

/* The Schedule CA (540) Part I line whose deduction the credit reduces. */
export type ReducedLine = "line3" | "line5" | "line6";

const OWN_COST_LINE = { schedule_c: "line3", schedule_f: "line6" } as const;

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
  return creditOnExpensedCosts(own, ownInfo);
}

/*
 * DECISION (2026-12-11, by the author, 3820-3): the credit on capitalized
 * safety equipment is line 6 times the equipment's share of line 4.
 * - The instructions: "Any deduction or credit otherwise allowed for any
 *   qualified expenditure must be reduced by the amount of HRCTC credit
 *   allowed" (ca-3820-inst-2025::sec::e-limitations::b01), and "The credit is
 *   allowed ... in an amount equal to 25% of qualified expenditures"
 *   (::general-information::b01): 25% of the equipment's cost.
 * - The form: line 6 is "the smaller of line 5 or $250,000", one amount for
 *   every expenditure, and no line says which expenditures a cut leaves out.
 * Below the $250,000 limit both give 25% of the cost. Above it the engine
 * spreads line 6 over line 4 in proportion: $40,000 of equipment in $1,200,000
 * of expenditures takes $8,333 of the $250,000 credit, not $10,000.
 */
export function capitalizedSafetyCredit(
  lines: { line4?: number; line6?: number },
  capitalized: number,
): number {
  const total = lines.line4 ?? 0;
  if (total <= 0 || capitalized <= 0) return 0;
  return roundDollars(((lines.line6 ?? 0) * Math.min(capitalized, total)) / total);
}

/* Line 6 less the credit on capitalized equipment: the part that reduces this year's deductions. */
export function creditOnExpensedCosts(
  own: { line4?: number; line6?: number },
  ownInfo: { safetyIncludesCapitalized?: boolean; safetyCapitalized?: number } | undefined,
): number | undefined {
  const credit = own.line6 ?? 0;
  if (ownInfo?.safetyIncludesCapitalized !== true) return credit;
  const capitalized = ownInfo.safetyCapitalized;
  if (capitalized === undefined) return undefined;
  return credit - capitalizedSafetyCredit(own, capitalized);
}
