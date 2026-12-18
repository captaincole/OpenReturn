/*
 * Pure core arithmetic for Schedule 1-A (Additional Deductions, Pub. L. 119-21):
 *   - Part II:  Qualified tips deduction (IRC § 224)
 *   - Part III: Qualified overtime compensation deduction (IRC § 225)
 *   - Part IV:  Qualified passenger vehicle loan interest deduction (IRC § 163(h)(4))
 *   - Part V:   Enhanced deduction for seniors (IRC § 151(d)(5)(C))
 *
 * Extracted to Lean 4 via LemmaScript and proved against TaxCode.Individual.B.
 */

import { atLeast, atMost, roundRatio, stepsOf, wholeQuotient } from "../../money.js";
import type { FilingStatus } from "../../values.js";

/* Part II (IRC § 224): $25,000 limit, $150k/$300k threshold, $100 per whole $1,000 over. */
export const TIPS_LIMIT = 25_000;
export const TIPS_THRESHOLD = 150_000;
export const TIPS_THRESHOLD_JOINT = 300_000;
export const TIPS_REDUCTION_PER_STEP = 100;

/* Part III (IRC § 225): $12,500/$25,000 limit, $150k/$300k threshold, $100 per whole $1,000 over. */
export const OVERTIME_LIMIT = 12_500;
export const OVERTIME_LIMIT_JOINT = 25_000;
export const OVERTIME_THRESHOLD = 150_000;
export const OVERTIME_THRESHOLD_JOINT = 300_000;
export const OVERTIME_REDUCTION_PER_STEP = 100;

/* Part IV (IRC § 163(h)(4)): $10,000 limit, $100k/$200k threshold, $200 per $1,000 or part over. */
export const CAR_LOAN_LIMIT = 10_000;
export const CAR_LOAN_THRESHOLD = 100_000;
export const CAR_LOAN_THRESHOLD_JOINT = 200_000;
export const CAR_LOAN_REDUCTION_PER_STEP = 200;

/* Parts II–IV divide MAGI over threshold by $1,000. */
export const PHASE_OUT_STEP = 1_000;

/* Part V (IRC § 151(d)(5)(C)): $6,000 per qualifying senior, reduced 6% above $75k/$150k. */
export const SENIOR_AMOUNT = 6_000;
export const SENIOR_THRESHOLD = 75_000;
export const SENIOR_THRESHOLD_MFJ = 150_000;

/* Lines 11 and 19 (whole thousands rounded down): IRC §§ 224(b)(2)(A), 225(b)(2)(A). */
//@ pure
export function wholeThousandSteps(excess: number): number {
  return wholeQuotient(atLeast(0, excess), PHASE_OUT_STEP);
}

/* Line 28 (thousands or portion thereof rounded up): IRC § 163(h)(4)(C)(ii)(I). */
//@ pure
export function ceilingThousandSteps(excess: number): number {
  return stepsOf(atLeast(0, excess), PHASE_OUT_STEP);
}

/* Part V line 32: MAGI threshold ($150,000 MFJ, else $75,000). */
//@ pure
export function seniorThreshold(status: FilingStatus): number {
  if (status === "married_filing_jointly") return SENIOR_THRESHOLD_MFJ;
  return SENIOR_THRESHOLD;
}

/* Part V line 34: 6% of positive MAGI excess, rounded half up to whole dollars. */
//@ pure
export function seniorPhaseOut(excess: number): number {
  return roundRatio(6 * atLeast(0, excess), 100);
}

/* Part V line 35: enhanced deduction per qualifying senior. */
//@ pure
export function seniorPerPerson(status: FilingStatus, magi: number): number {
  const excess = magi - seniorThreshold(status);
  return atLeast(0, SENIOR_AMOUNT - seniorPhaseOut(excess));
}

/* Part V line 37: total enhanced deduction for seniors (MFS ineligible). */
//@ pure
export function seniorDeduction(
  status: FilingStatus,
  magi: number,
  headQualifies: boolean,
  spouseQualifies: boolean,
): number {
  if (status === "married_filing_separately") return 0;
  const headCount = headQualifies ? 1 : 0;
  const spouseCount = status === "married_filing_jointly" && spouseQualifies ? 1 : 0;
  return (headCount + spouseCount) * seniorPerPerson(status, magi);
}

/* Part II line 13 (IRC § 224): qualified tips deduction (MFS ineligible; valid SSN required). */
//@ pure
export function tipsDeduction(
  status: FilingStatus,
  qualifiedTips: number,
  magi: number,
  earnerSsn: boolean,
): number {
  if (status === "married_filing_separately" || !earnerSsn) return 0;
  const threshold = status === "married_filing_jointly" ? TIPS_THRESHOLD_JOINT : TIPS_THRESHOLD;
  const capped = atMost(TIPS_LIMIT, atLeast(0, qualifiedTips));
  const reduction = TIPS_REDUCTION_PER_STEP * wholeThousandSteps(magi - threshold);
  return atLeast(0, capped - reduction);
}

/* Part III line 21 (IRC § 225): qualified overtime deduction (MFS ineligible; valid SSN required). */
//@ pure
export function overtimeDeduction(
  status: FilingStatus,
  qualifiedOvertime: number,
  magi: number,
  earnerSsn: boolean,
): number {
  if (status === "married_filing_separately" || !earnerSsn) return 0;
  const limit = status === "married_filing_jointly" ? OVERTIME_LIMIT_JOINT : OVERTIME_LIMIT;
  const threshold =
    status === "married_filing_jointly" ? OVERTIME_THRESHOLD_JOINT : OVERTIME_THRESHOLD;
  const capped = atMost(limit, atLeast(0, qualifiedOvertime));
  const reduction = OVERTIME_REDUCTION_PER_STEP * wholeThousandSteps(magi - threshold);
  return atLeast(0, capped - reduction);
}

/* Part IV line 30 (IRC § 163(h)(4)): qualified car loan interest deduction (VIN required; MFS eligible). */
//@ pure
export function carLoanDeduction(
  status: FilingStatus,
  carLoanInterest: number,
  magi: number,
  vinReported: boolean,
): number {
  if (!vinReported) return 0;
  const threshold =
    status === "married_filing_jointly" ? CAR_LOAN_THRESHOLD_JOINT : CAR_LOAN_THRESHOLD;
  const capped = atMost(CAR_LOAN_LIMIT, atLeast(0, carLoanInterest));
  const reduction = CAR_LOAN_REDUCTION_PER_STEP * ceilingThousandSteps(magi - threshold);
  return atLeast(0, capped - reduction);
}
