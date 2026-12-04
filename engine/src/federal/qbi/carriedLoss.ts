/*
 * The qualified part (QBI) of a K-1's carried basis loss that is allowed this
 * year, for Form 8995 line 3. "These losses are used for purposes of section
 * 199A and this section in order from the oldest to the most recent on a
 * first-in, first-out (FIFO) basis" (cfr-26-2025::sec::s1.199a-3::b-1-iv-A;
 * irs-8995-inst-2025::sec::specific-instructions-2::b02: "the
 * First-In-First-Out (FIFO) method must be used"), and a loss from before 2018
 * is not qualified.
 */

import type { K1CarriedLossYear } from "../../facts/index.js";
import { sum } from "../../money.js";

/*
 * The allowed loss's qualified part. The order matters only when part of the
 * carried loss is allowed and part of it is qualified: then the years are
 * needed ("waiting" without them). Otherwise every year has the same share.
 */
export function qualifiedPartAllowed(
  allowed: number,
  carried: number,
  qualified: number,
  years: readonly K1CarriedLossYear[] | undefined,
): number | "waiting" {
  const sameShareEveryYear = allowed >= carried || qualified <= 0 || qualified >= carried;
  if (sameShareEveryYear) return (Math.min(allowed, carried) * qualified) / carried;
  if (years === undefined) return "waiting";
  const oldestFirst = [...years].sort((first, second) => first.year - second.year);
  const parts = oldestFirst.map((entry, index) => {
    const before = sum(...oldestFirst.slice(0, index).map((each) => each.loss));
    const used = Math.max(0, Math.min(entry.loss, allowed - before));
    return entry.loss > 0 ? (used * entry.qualified) / entry.loss : 0;
  });
  return sum(...parts);
}
