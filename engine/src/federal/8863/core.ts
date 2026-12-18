/*
 * Pure core arithmetic for Form 8863 (Education Credits: American Opportunity
 * Credit and Lifetime Learning Credit, IRC § 25A): per-student AOTC (Part III
 * lines 27–30), tentative LLC (Part II lines 11–12), MAGI phase-out rounded to
 * three decimal places (lines 2–7 and 13–18), and the 40% refundable AOTC split
 * (lines 8–9).
 *
 * Extracted to Lean 4 via LemmaScript and proved against TaxCode.Individual.D.
 */

import { atLeast, atMost, roundRatio } from "../../money.js";
import type { FilingStatus } from "../../values.js";

/* Lines 2 and 13: 2025 MAGI limit (IRC § 25A(d)). */
export const MAGI_LIMIT_JOINT = 180_000;
export const MAGI_LIMIT_OTHER = 90_000;
/* Lines 5 and 16: phase-out range ($160,000–$180,000; $80,000–$90,000). */
export const PHASEOUT_RANGE_JOINT = 20_000;
export const PHASEOUT_RANGE_OTHER = 10_000;
/* Lines 6 and 17: decimal rounded to three places (thousandths). */
export const RATIO_SCALE = 1_000;
/* Line 27: at most $4,000 of adjusted qualified education expenses per student. */
export const AOC_EXPENSE_LIMIT = 4_000;
/* Lines 28 and 30: 100% of the first $2,000, plus 25% of the next $2,000. */
export const AOC_FIRST_TIER = 2_000;
/* Line 11: at most $10,000 of expenses per return for the Lifetime Learning Credit. */
export const LLC_EXPENSE_LIMIT = 10_000;

//@ pure
export function magiLimit(joint: boolean): number {
  return joint ? MAGI_LIMIT_JOINT : MAGI_LIMIT_OTHER;
}

//@ pure
export function phaseOutRange(joint: boolean): number {
  return joint ? PHASEOUT_RANGE_JOINT : PHASEOUT_RANGE_OTHER;
}

/* Form 8863 line 27: adjusted qualified education expenses, capped at $4,000 and floored at $0. */
//@ pure
export function aotcLine27(adjusted: number): number {
  return atMost(AOC_EXPENSE_LIMIT, atLeast(0, adjusted));
}

/* Form 8863 line 28: excess of line 27 over $2,000, floored at $0. */
//@ pure
export function aotcLine28(adjusted: number): number {
  return atLeast(0, aotcLine27(adjusted) - AOC_FIRST_TIER);
}

/* Form 8863 line 29: 25% of line 28, rounded half up to whole dollars. */
//@ pure
export function aotcLine29(adjusted: number): number {
  return roundRatio(25 * aotcLine28(adjusted), 100);
}

/* Form 8863 line 30 (IRC § 25A(b)(1)): 100% of first $2,000 plus 25% of next $2,000. */
//@ pure
export function aotcPerStudent(adjusted: number): number {
  return atMost(AOC_FIRST_TIER, aotcLine27(adjusted)) + aotcLine29(adjusted);
}

/* Form 8863 line 11: qualified expenses for Lifetime Learning Credit, capped at $10,000. */
//@ pure
export function llcLine11(expenses: number): number {
  return atMost(LLC_EXPENSE_LIMIT, atLeast(0, expenses));
}

/* Form 8863 line 12 (IRC § 25A(c)(1)): 20% of line 11, rounded half up to whole dollars. */
//@ pure
export function llcTentative(expenses: number): number {
  return roundRatio(20 * llcLine11(expenses), 100);
}

/*
 * Form 8863 lines 6 and 17 as an integer count of thousandths (0..1000):
 * 1000 when room >= range, 0 when room <= 0, else room / range rounded to
 * three decimal places.
 */
//@ pure
export function phaseOutThousandths(room: number, range: number): number {
  if (range <= 0) return 0;
  const clamped = atLeast(0, atMost(range, room));
  return roundRatio(RATIO_SCALE * clamped, range);
}

/* Form 8863 lines 7 and 18: credit multiplied by the three-decimal phase-out factor. */
//@ pure
export function applyPhaseOut(credit: number, thousandths: number): number {
  return roundRatio(credit * thousandths, RATIO_SCALE);
}

/* Form 8863 MAGI phase-out (lines 2–7 and 13–18) with three-decimal rounding. */
//@ pure
export function eduPhaseForm(joint: boolean, magi: number, credit: number): number {
  const limit = magiLimit(joint);
  const range = phaseOutRange(joint);
  const thousandths = phaseOutThousandths(limit - magi, range);
  return applyPhaseOut(credit, thousandths);
}

/* Form 8863 line 8 (IRC § 25A(i)): 40% of line 7 when eligible for the refundable part. */
//@ pure
export function aotcRefundablePart(aotc: number, refundable: boolean): number {
  return refundable ? roundRatio(40 * aotc, 100) : 0;
}

/* Form 8863 line 9: nonrefundable AOTC (line 7 less line 8). */
//@ pure
export function aotcNonrefundablePart(aotc: number, refundable: boolean): number {
  return aotc - aotcRefundablePart(aotc, refundable);
}

//@ pure
export function isJoint(status: FilingStatus): boolean {
  if (status === "married_filing_jointly") return true;
  return false;
}

/* Complete 2025 Form 8863 refundable AOTC (MFS ineligible per IRC § 25A(g)(6)). */
//@ pure
export function educationAotcRefundable(
  status: FilingStatus,
  magi: number,
  tentativeAotc: number,
  kiddie: boolean,
): number {
  if (status === "married_filing_separately") return 0;
  if (kiddie) return 0;
  const aotc = eduPhaseForm(isJoint(status), magi, tentativeAotc);
  return aotcRefundablePart(aotc, true);
}

/* Complete 2025 Form 8863 nonrefundable AOTC (line 9 before Credit Limit Worksheet). */
//@ pure
export function educationAotcNonrefundable(
  status: FilingStatus,
  magi: number,
  tentativeAotc: number,
  kiddie: boolean,
): number {
  if (status === "married_filing_separately") return 0;
  const aotc = eduPhaseForm(isJoint(status), magi, tentativeAotc);
  if (kiddie) return aotc;
  return aotcNonrefundablePart(aotc, true);
}

/* Complete 2025 Form 8863 Lifetime Learning Credit after MAGI phase-out (line 18). */
//@ pure
export function educationLlc(status: FilingStatus, magi: number, llcExpenses: number): number {
  if (status === "married_filing_separately") return 0;
  return eduPhaseForm(isJoint(status), magi, llcTentative(llcExpenses));
}
