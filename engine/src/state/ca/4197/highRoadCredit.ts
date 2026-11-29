/*
 * FTB 3820's credit in the CBIS row of Part I: one source for the amount.
 * Column (c) takes "the total credits generated this year from the trade or
 * business activity" and column (d) "the total credits claimed/used this
 * year" (ca-4197-inst-2025::sec::column-a::b02, ::b03). The high-road
 * cannabis credit is earned only by a licensed commercial cannabis business
 * (ca-3820-inst-2025::sec::b-qualified-taxpayer::b01), so the business's own
 * FTB 3820 is a credit of this activity: column (c) adds its line 6 and
 * column (d) its line 10a. The stated credits of the activity fact are the
 * other credits (caTaxExpenditure.ts). A K-1's FTB 3820 is Part II's, whose
 * columns (d) and (e) stay as stated from the entity's schedule.
 */

import type { BaseFilingInfo } from "../../../filingInfo.js";
import type { ResolverInputs } from "../../../resolverInputs.js";
import { unsupported, type Unsupported } from "../../../types.js";
import { highRoadClaimedByForm, highRoadFormLines } from "../3820/creditUsed.js";
import { resolve3820Info } from "../3820/resolveInfo.js";
import type { Figure4197 } from "./filingInfo.js";
import { gapOf, isGap4197 } from "./lines.js";

const isGap = (value: unknown): value is Unsupported =>
  typeof value === "object" && value !== null && "unsupported" in value;

/* The own form's line 6; 0 with no own FTB 3820, undefined while it waits. */
export function highRoadGenerated(inputs: ResolverInputs): Figure4197 {
  const info = resolve3820Info(inputs);
  if (info.highRoadOwn === undefined) return 0;
  const forms = highRoadFormLines(info);
  if (forms === undefined) return undefined;
  if (isGap(forms)) return gapOf(forms.reason);
  return forms.find((form) => form.kind === "own")?.line6 ?? 0;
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
