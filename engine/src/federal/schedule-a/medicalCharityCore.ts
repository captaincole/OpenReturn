/*
 * Pure core arithmetic for Schedule A medical floor (IRC § 213(a), lines 3–4)
 * and 60% cash charitable contribution limit (IRC § 170(b)(1)(G)(i), Pub. 526
 * Worksheet 2 lines 12–13).
 *
 * Extracted to Lean 4 via LemmaScript and proved against TaxCode.Individual.B.
 */

import { atLeast, atMost, roundRatio } from "../../money.js";

/* Schedule A line 3 (IRC § 213(a)): 7.5% of AGI, floored at 0 so negative AGI never invents deductions beyond expenses paid. */
//@ pure
export function medicalFloor(agi: number): number {
  return atLeast(0, roundRatio(75 * agi, 1000));
}

/* Schedule A line 4 (IRC § 213(a)): medical expenses exceeding 7.5% of AGI, floored at 0. */
//@ pure
export function medicalDeduction(expenses: number, agi: number): number {
  return atLeast(0, atLeast(0, expenses) - medicalFloor(agi));
}

/* Pub. 526 Worksheet 2 line 12 (IRC § 170(b)(1)(G)(i)): 60% of AGI, floored at 0. */
//@ pure
export function cashCharityLimit60(agi: number): number {
  return atLeast(0, roundRatio(60 * agi, 100));
}

/* Pub. 526 Worksheet 2 line 13: cash gifts to 50% limit organizations, capped at 60% of AGI. */
//@ pure
export function cashCharityDeduction60(cashGifts: number, agi: number): number {
  return atMost(cashCharityLimit60(agi), atLeast(0, cashGifts));
}
