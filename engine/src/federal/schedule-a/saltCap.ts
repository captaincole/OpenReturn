import { atLeast, roundRatio } from "../../money.js";
import type { FilingStatus } from "../../values.js";

/*
 * Line 5e cap, from the 2025 SALT worksheet: $40,000 less 30% of MAGI over
 * the threshold, not below $10,000, then halved for MFS.
 */
//@ pure
export function saltCap(magi: number | undefined, filingStatus: FilingStatus | undefined): number {
  const mfs = filingStatus === "married_filing_separately";
  const excess = magi === undefined ? 0 : atLeast(0, magi - (mfs ? 250000 : 500000));
  const cap = atLeast(10000, 40000 - roundRatio(3 * excess, 10));
  return mfs ? roundRatio(cap, 2) : cap;
}
