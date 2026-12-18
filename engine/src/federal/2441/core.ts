/*
 * Pure core arithmetic for Form 2441 Part II (Child and Dependent Care Credit,
 * IRC § 21): AGI credit percentage (line 8), § 21(c) dollar limit reduced by
 * § 129 exclusions, § 21(d) earned-income cap (line 6), and tentative credit
 * (line 9a).
 *
 * Extracted to Lean 4 via LemmaScript and proved against TaxCode.Individual.D.
 */

import { atLeast, atMost, roundRatio, stepsOf } from "../../money.js";
import type { FilingStatus } from "../../values.js";

/* Line 8 table (IRC § 21(a)(2) for 2025): 35% through $15,000, -1% per $2,000 step, floor 20%. */
export const TOP_CREDIT_PERCENT = 35;
export const BOTTOM_CREDIT_PERCENT = 20;
export const TOP_PERCENT_AGI_LIMIT = 15_000;
export const PERCENT_STEP_AGI = 2_000;

/* IRC § 21(c): $3,000 for 1 qualifying individual, $6,000 for 2 or more. */
export const ONE_PERSON_EXPENSE_LIMIT = 3_000;
export const TWO_OR_MORE_PERSONS_EXPENSE_LIMIT = 6_000;

/* Line 8: credit percentage (whole percentage points, 20..35) for 2025 AGI. */
//@ pure
export function creditPercent(agi: number): number {
  const steps = stepsOf(atLeast(0, agi - TOP_PERCENT_AGI_LIMIT), PERCENT_STEP_AGI);
  return atLeast(BOTTOM_CREDIT_PERCENT, TOP_CREDIT_PERCENT - steps);
}

/* IRC § 21(c): yearly expense dollar limit reduced by § 129 excluded benefits, floored at 0. */
//@ pure
export function dollarLimit(qualifying: number, excluded129: number): number {
  const base =
    qualifying <= 0
      ? 0
      : qualifying === 1
        ? ONE_PERSON_EXPENSE_LIMIT
        : TWO_OR_MORE_PERSONS_EXPENSE_LIMIT;
  return atLeast(0, base - atLeast(0, excluded129));
}

/* Form 2441 line 9a: line 6 times line 8 percent, rounded half up to whole dollars. */
//@ pure
export function creditLine9a(line6: number, agi: number): number {
  return roundRatio(line6 * creditPercent(agi), 100);
}

/* Complete 2025 Child and Dependent Care Credit (IRC § 21, before § 26 tax liability limit). */
//@ pure
export function dependentCareCredit2025(
  status: FilingStatus,
  qualifying: number,
  expenses: number,
  excluded129: number,
  earnedHead: number,
  earnedSpouse: number,
  agi: number,
): number {
  if (status === "married_filing_separately") return 0;
  const limit = dollarLimit(qualifying, excluded129);
  const capped = atMost(limit, expenses);
  const earnedCap =
    status === "married_filing_jointly" ? atMost(earnedSpouse, earnedHead) : earnedHead;
  const line6 = atLeast(0, atMost(earnedCap, capped));
  return creditLine9a(line6, agi);
}
