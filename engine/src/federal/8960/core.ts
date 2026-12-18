/*
 * Pure core arithmetic for Form 8960 Part III (Net Investment Income Tax,
 * IRC § 1411): statutory MAGI thresholds (line 14), excess MAGI (line 15),
 * lesser of NII and excess MAGI (line 16), and the 3.8% tax (line 17).
 *
 * Extracted to Lean 4 via LemmaScript and proved against TaxCode.Individual.A.
 */

import { atLeast, atMost, roundRatio } from "../../money.js";
import type { FilingStatus } from "../../values.js";

/* IRC § 1411(b): $250,000 MFJ/QSS, $125,000 MFS, $200,000 Single/HOH (not indexed). */
//@ pure
export function niitThreshold(status: FilingStatus): number {
  if (status === "married_filing_jointly" || status === "qualifying_surviving_spouse") {
    return 250000;
  }
  if (status === "married_filing_separately") return 125000;
  return 200000;
}

/* Form 8960 line 15: excess of MAGI over the applicable threshold, floored at 0. */
//@ pure
export function magiExcess(magi: number, threshold: number): number {
  return atLeast(0, magi - threshold);
}

/* Form 8960 line 16: smaller of net investment income (line 12, non-negative) and excess MAGI (line 15). */
//@ pure
export function niitTaxBase(nii: number, excess: number): number {
  return atMost(excess, atLeast(0, nii));
}

/* Form 8960 line 17: 3.8% (38/1000) of line 16, rounded half up to whole dollars. */
//@ pure
export function niitTax(base: number): number {
  return roundRatio(38 * base, 1000);
}

/* Complete Part III NIIT calculation for an individual (IRC § 1411(a)(1)). */
//@ pure
export function computeNiit(status: FilingStatus, nii: number, magi: number): number {
  const threshold = niitThreshold(status);
  const excess = magiExcess(magi, threshold);
  return niitTax(niitTaxBase(nii, excess));
}
