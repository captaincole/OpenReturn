/*
 * What Schedule C reads from Form 8990. The lowered interest reaches lines 16a
 * and 16b through businessesOnReturn (reduction.ts). When the limit waits on an
 * answer or cannot be figured, the business carries a hold, and lines 16a, 16b
 * and every line that adds them (28 to 31) wait or carry the gap, so the return
 * never deducts the full interest when the limit may apply
 * (irs-1040sc-inst-2025::sec::lines-16a-and-16b::b02: figure the limit "before
 * completing lines 16a and 16b").
 */

import type { BusinessFactValue } from "../../facts/kinds/business.js";
import { unsupported, type Unsupported } from "../../types.js";

/*
 * - gap: the reason the business's interest is unsupported;
 * - waits: the limit waits on an answer, so the line is blank for now;
 * - undefined: the line takes the business's interest as it is.
 */
export function businessInterestGap(
  business: BusinessFactValue | undefined,
): Unsupported | "waits" | undefined {
  const hold = business?.interestLimitHold;
  if (hold === undefined) return undefined;
  return hold.kind === "waits"
    ? "waits"
    : unsupported(
        `Form 8990 limits this business's interest, and the limit cannot be figured: ${hold.reason}`,
      );
}
