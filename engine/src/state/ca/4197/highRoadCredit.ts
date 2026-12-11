/*
 * FTB 3820's credit in the CBIS row of Part I: one source for the amount.
 * Column (c) takes "the total credits generated this year from the trade or
 * business activity" and column (d) "the total credits claimed/used this
 * year" (ca-4197-inst-2025::sec::column-a::b02, ::b03). The high-road
 * cannabis credit is earned only by a licensed commercial cannabis business
 * (ca-3820-inst-2025::sec::b-qualified-taxpayer::b01), so the business's own
 * FTB 3820 is a credit of this activity: column (c) adds its line 6 and
 * column (d) its line 10a, and column (b) takes line 6 off the deductions. The stated credits of the activity fact are the
 * other credits (caTaxExpenditure.ts). A K-1's FTB 3820 is Part II's, whose
 * columns (d) and (e) stay as stated from the entity's schedule.
 */

import type { BaseFilingInfo } from "../../../filingInfo.js";
import { atLeast } from "../../../money.js";
import type { ResolverInputs } from "../../../resolverInputs.js";
import { unsupported, type Unsupported } from "../../../types.js";
import { highRoadClaimedByForm, highRoadFormLines } from "../3820/creditUsed.js";
import { creditOnExpensedCosts } from "../3820/deductionReduction.js";
import { resolve3820Info } from "../3820/resolveInfo.js";
import type { Figure4197 } from "./filingInfo.js";
import { gapOf, isGap4197 } from "./lines.js";

const isGap = (value: unknown): value is Unsupported =>
  typeof value === "object" && value !== null && "unsupported" in value;

/* The own FTB 3820 files, so FTB 4197's CBIS row reports its line 6 and line 10a. */
export const highRoadOwnFormFiles = (inputs: ResolverInputs): boolean =>
  resolve3820Info(inputs).highRoadOwn !== undefined;

/* The own form's line 6; 0 with no own FTB 3820, undefined while it waits. */
export function highRoadGenerated(inputs: ResolverInputs): Figure4197 {
  const info = resolve3820Info(inputs);
  if (info.highRoadOwn === undefined) return 0;
  const forms = highRoadFormLines(info);
  if (forms === undefined) return undefined;
  if (isGap(forms)) return gapOf(forms.reason);
  return forms.find((form) => form.kind === "own")?.line6 ?? 0;
}

/*
 * Column (b): Schedule C line 28 plus line 30 "using California amounts"
 * (ca-4197-inst-2025::sec::column-a::b02). "Any deduction ... for any
 * qualified expenditure must be reduced by the amount of HRCTC credit
 * allowed" (ca-3820-inst-2025::sec::e-limitations::b01), and Schedule CA
 * (540) takes the own form's line 6 off the same business's deductions
 * (3820/deductionReduction.ts), so the California amount is the schedules'
 * deductions less line 6. With no own FTB 3820 the deductions stay as they are.
 */
export function deductionsLessHighRoad(deductions: Figure4197, inputs: ResolverInputs): Figure4197 {
  if (deductions === undefined || isGap4197(deductions)) return deductions;
  const info = resolve3820Info(inputs);
  if (info.highRoadOwn === undefined) return deductions;
  const forms = highRoadFormLines(info);
  if (forms === undefined) return undefined;
  if (isGap(forms)) return gapOf(forms.reason);
  const own = forms.find((form) => form.kind === "own");
  // The credit on capitalized safety equipment lowers its basis, not this year's deductions (3820/deductionReduction.ts).
  const credit = own === undefined ? 0 : creditOnExpensedCosts(own, info.highRoadOwn);
  return credit === undefined ? undefined : atLeast(0, deductions - credit);
}

/* The stated credits plus FTB 3820's; a gap or a wait holds the total. */
export function withHighRoad(stated: Figure4197, highRoad: Figure4197): Figure4197 {
  if (isGap4197(stated)) return stated;
  if (isGap4197(highRoad)) return highRoad;
  if (stated === undefined || highRoad === undefined) return undefined;
  return stated + highRoad;
}

/* Column (d): the stated credits used plus the own form's line 10a. */
export function claimedWithHighRoad(
  stated: Figure4197,
  read: (fieldId: string) => unknown,
  info: BaseFilingInfo,
): number | Unsupported | undefined {
  if (isGap4197(stated)) return unsupported(stated.gap);
  const own = (info as { highRoadOwn?: unknown }).highRoadOwn;
  if (own === undefined) return stated;
  const claimed = highRoadClaimedByForm(read, info);
  if (claimed === undefined || isGap(claimed)) return claimed;
  if (stated === undefined) return undefined;
  return stated + (claimed[0] ?? 0);
}
