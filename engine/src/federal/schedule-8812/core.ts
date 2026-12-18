/*
 * Pure core arithmetic for Schedule 8812 (Credits for Qualifying Children and
 * Other Dependents, IRC § 24): phaseout threshold & reduction (lines 9–11),
 * credit after phaseout (line 12), nonrefundable credit (line 14), and
 * Additional Child Tax Credit (Part II-A / II-B, lines 16a–27).
 *
 * Extracted to Lean 4 via LemmaScript and proved against TaxCode.Individual.D.
 */

import { atLeast, atMost, roundRatio, stepsOf } from "../../money.js";
import type { FilingStatus } from "../../values.js";

export const CHILD_TAX_CREDIT_PER_CHILD = 2_200;
export const OTHER_DEPENDENT_CREDIT = 500;
export const PHASEOUT_THRESHOLD_MFJ = 400_000;
export const PHASEOUT_THRESHOLD_OTHER = 200_000;
export const PHASEOUT_STEP = 1_000;
export const PHASEOUT_PER_STEP = 50;
export const ADDITIONAL_CREDIT_PER_CHILD = 1_700;
export const EARNED_INCOME_FLOOR = 2_500;
export const PART_II_B_MINIMUM = 5_100;

/* Line 9: $400,000 married filing jointly; $200,000 all other filing statuses (IRC § 24(h)(3)). */
//@ pure
export function ctcThreshold(status: FilingStatus): number {
  return status === "married_filing_jointly" ? PHASEOUT_THRESHOLD_MFJ : PHASEOUT_THRESHOLD_OTHER;
}

/* Line 10: excess over threshold rounded up to the next multiple of $1,000. */
//@ pure
export function ctcPhaseoutExcess(status: FilingStatus, magi: number): number {
  const excess = atLeast(0, magi - ctcThreshold(status));
  return stepsOf(excess, PHASEOUT_STEP) * PHASEOUT_STEP;
}

/* Line 11: $50 per $1,000 (or fraction thereof) of MAGI over the threshold (IRC § 24(b)(1)). */
//@ pure
export function ctcPhaseoutReduction(status: FilingStatus, magi: number): number {
  const excess = atLeast(0, magi - ctcThreshold(status));
  return PHASEOUT_PER_STEP * stepsOf(excess, PHASEOUT_STEP);
}

/* Line 12: tentative CTC + ODC less phaseout reduction, floored at 0. */
//@ pure
export function ctcAfterPhaseout(
  status: FilingStatus,
  magi: number,
  children: number,
  others: number,
): number {
  const tentative = children * CHILD_TAX_CREDIT_PER_CHILD + others * OTHER_DEPENDENT_CREDIT;
  return atLeast(0, tentative - ctcPhaseoutReduction(status, magi));
}

/* Line 14: nonrefundable CTC + ODC limited by Credit Limit Worksheet A (floored at 0). */
//@ pure
export function ctcNonrefundable(
  status: FilingStatus,
  magi: number,
  children: number,
  others: number,
  taxLeft: number,
): number {
  return atMost(atLeast(0, taxLeft), ctcAfterPhaseout(status, magi, children, others));
}

/* Lines 19–20 (Worksheet B lines 4–5): 15% of earned income over $2,500, rounded half up. */
//@ pure
export function earnedIncomeCredit15Percent(earned: number): number {
  return earned > EARNED_INCOME_FLOOR ? roundRatio(15 * (earned - EARNED_INCOME_FLOOR), 100) : 0;
}

/* Schedule 8812 Part II-A / II-B (line 27): refundable Additional Child Tax Credit. */
//@ pure
export function actcForm(
  status: FilingStatus,
  magi: number,
  children: number,
  others: number,
  taxLeft: number,
  earned: number,
  ssTaxes: number,
  eic: number,
): number {
  const line12 = ctcAfterPhaseout(status, magi, children, others);
  const line14 = atMost(atLeast(0, taxLeft), line12);
  const line16a = line12 - line14;
  const line16b = children * ADDITIONAL_CREDIT_PER_CHILD;
  const line17 = atMost(line16b, line16a);
  const line20 = earnedIncomeCredit15Percent(earned);
  const line25 = children >= 3 ? atLeast(0, ssTaxes - eic) : 0;
  const line26 = atLeast(line25, line20);
  return atMost(line26, line17);
}
