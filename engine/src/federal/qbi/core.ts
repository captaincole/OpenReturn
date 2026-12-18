/*
 * Pure core arithmetic for the Qualified Business Income deduction (IRC § 199A;
 * Form 8995, Form 8995-A, and Schedule A (Form 8995-A)) for tax year 2025.
 *
 * Extracted to Lean 4 via LemmaScript and proved against TaxCode.Individual.B.
 */

import { atLeast, atMost, roundRatio } from "../../money.js";
import type { FilingStatus } from "../../values.js";

/* IRC § 199A(e)(2), Rev. Proc. 2024-40 § 3.27: 2025 threshold and phase-in range. */
export const QBI_THRESHOLD_JOINT_2025 = 394_600;
export const QBI_THRESHOLD_OTHER_2025 = 197_300;
export const QBI_RANGE_JOINT_2025 = 100_000;
export const QBI_RANGE_OTHER_2025 = 50_000;

/* Form 8995-A line 24 & Schedule A line 9 ratio scale (five decimal places). */
export const QBI_PHASE_SCALE = 100_000;

/* 2025 threshold amount (Form 8995-A line 21, Schedule A line 6). */
//@ pure
export function qbiThreshold2025(status: FilingStatus): number {
  return status === "married_filing_jointly" ? QBI_THRESHOLD_JOINT_2025 : QBI_THRESHOLD_OTHER_2025;
}

/* 2025 phase-in range (Form 8995-A line 23, Schedule A line 8). */
//@ pure
export function qbiRange2025(status: FilingStatus): number {
  return status === "married_filing_jointly" ? QBI_RANGE_JOINT_2025 : QBI_RANGE_OTHER_2025;
}

/* Phase-in ratio scaled by QBI_PHASE_SCALE (Form 8995-A line 24, Schedule A line 9). */
//@ pure
export function qbiPhaseRatioScaled(overThreshold: number, range: number): number {
  if (range <= 0) return 0;
  return roundRatio(overThreshold * QBI_PHASE_SCALE, range);
}

/* Schedule A (Form 8995-A) line 10: applicable percentage scaled by QBI_PHASE_SCALE. */
//@ pure
export function sstbApplicablePercentScaled(ratioScaled: number): number {
  return atLeast(0, QBI_PHASE_SCALE - ratioScaled);
}

/* Schedule A (Form 8995-A) lines 11–13: amount times applicable percentage, rounded half-up. */
//@ pure
export function sstbApplicableAmount(amount: number, applicableScaled: number): number {
  return roundRatio(amount * applicableScaled, QBI_PHASE_SCALE);
}

/*
 * IRC § 199A(d)(3)(B) SSTB applicable share for one amount (QBI, W-2 wages, or UBIA):
 * full amount at/below threshold, 0 at/above threshold + range, Schedule A lines 9–13
 * inside the phase-in range.
 */
//@ pure
export function sstbShare2025(status: FilingStatus, taxableIncome: number, amount: number): number {
  const threshold = qbiThreshold2025(status);
  const range = qbiRange2025(status);
  if (taxableIncome <= threshold) return amount;
  if (taxableIncome >= threshold + range) return 0;
  const ratio = qbiPhaseRatioScaled(taxableIncome - threshold, range);
  return sstbApplicableAmount(amount, sstbApplicablePercentScaled(ratio));
}

/* 20% of an amount, rounded half-up (Form 8995 lines 5/9/14, Form 8995-A lines 3/31/36). */
//@ pure
export function qbiTwentyPercent(amount: number): number {
  return roundRatio(20 * amount, 100);
}

/* Form 8995-A lines 5–10: greater of 50% of W-2 wages or 25% of W-2 wages + 2.5% of UBIA. */
//@ pure
export function qbiWageOrPropertyLimit(w2Wages: number, ubia: number): number {
  const fiftyPctWages = roundRatio(50 * w2Wages, 100);
  const twentyFivePctWages = roundRatio(25 * w2Wages, 100);
  const twoPointFivePctUbia = roundRatio(25 * ubia, 1_000);
  return atLeast(fiftyPctWages, twentyFivePctWages + twoPointFivePctUbia);
}

/*
 * IRC § 199A(b)(3) / Form 8995-A lines 11–13 and Part III (lines 17–26):
 * phase-in of the W-2 wage / UBIA limit against 20% of QBI.
 */
//@ pure
export function qbiPhaseInComponent(
  status: FilingStatus,
  taxableIncome: number,
  twentyPctQbi: number,
  wageLimit: number,
): number {
  const threshold = qbiThreshold2025(status);
  const range = qbiRange2025(status);
  if (taxableIncome <= threshold) return twentyPctQbi;
  const lesser = atMost(twentyPctQbi, wageLimit);
  if (taxableIncome <= threshold + range && wageLimit < twentyPctQbi) {
    const scaled = qbiPhaseRatioScaled(taxableIncome - threshold, range);
    const reduction = roundRatio((twentyPctQbi - wageLimit) * scaled, QBI_PHASE_SCALE);
    return atLeast(lesser, twentyPctQbi - reduction);
  }
  return lesser;
}

/* IRC § 199A(b)(2) QBI component for one trade or business (Form 8995-A Part II/III). */
//@ pure
export function qbiComponent2025(
  status: FilingStatus,
  taxableIncome: number,
  qbi: number,
  w2Wages: number,
  ubia: number,
): number {
  return qbiPhaseInComponent(
    status,
    taxableIncome,
    qbiTwentyPercent(qbi),
    qbiWageOrPropertyLimit(w2Wages, ubia),
  );
}

/*
 * IRC § 199A(a) QBI deduction for a single trade or business with no REIT/PTP
 * income, patron reduction, or prior-year loss carryforward (Form 8995 / 8995-A).
 */
//@ pure
export function qbiDeductionSingleBusiness2025(
  status: FilingStatus,
  isSstb: boolean,
  taxableIncome: number,
  netCapitalGain: number,
  qbi: number,
  w2Wages: number,
  ubia: number,
): number {
  const effectiveQbi = isSstb ? sstbShare2025(status, taxableIncome, qbi) : qbi;
  const effectiveW2 = isSstb ? sstbShare2025(status, taxableIncome, w2Wages) : w2Wages;
  const effectiveUbia = isSstb ? sstbShare2025(status, taxableIncome, ubia) : ubia;
  const component = atLeast(
    0,
    qbiComponent2025(status, taxableIncome, effectiveQbi, effectiveW2, effectiveUbia),
  );
  const incomeCap = qbiTwentyPercent(atLeast(0, taxableIncome - netCapitalGain));
  return atMost(component, incomeCap);
}
