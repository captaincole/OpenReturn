/*
 * What Schedule C lines 16a and 16b read from Form 8990. When the limit cannot
 * be figured, the interest of each business in line 1 is a gap there, so the
 * return never deducts the full interest with the form filed
 * (irs-1040sc-inst-2025::sec::lines-16a-and-16b::b02: figure the limit "before
 * completing lines 16a and 16b"). The lowered amounts themselves reach
 * Schedule C through businessesOnReturn (reduction.ts).
 */

import type { BaseFilingInfo } from "../../filingInfo.js";
import { unsupported, type Unsupported } from "../../types.js";
import type { Form8990FilingInfo } from "./filingInfo.js";

/*
 * - gap: the reason the business's interest is unsupported;
 * - waits: the limit waits on an answer, so the line is blank for now;
 * - undefined: the line takes the business's interest as it is.
 */
export function businessInterestGap(
  info: BaseFilingInfo,
  businessKey: string | undefined,
): Unsupported | "waits" | undefined {
  const figures = (info as Form8990FilingInfo).form8990;
  if (businessKey === undefined || !figures?.businessesWithInterest.includes(businessKey))
    return undefined;
  // The form files and the small business answers are missing: the limit may apply.
  if (figures.small === undefined) return "waits";
  const partI = figures.partI;
  if (partI === undefined || partI.kind === "figured") return undefined;
  return partI.kind === "waits"
    ? "waits"
    : unsupported(
        `Form 8990 limits this business's interest, and the limit cannot be figured: ${partI.reason}`,
      );
}
