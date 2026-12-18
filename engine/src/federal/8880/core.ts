/*
 * Pure core arithmetic for Form 8880 (Credit for Qualified Retirement Savings
 * Contributions, IRC § 25B): eligibility, AGI rate table (line 9), per-person
 * capped qualified contribution (lines 5–6), and tentative credit (line 10).
 *
 * Extracted to Lean 4 via LemmaScript and proved against TaxCode.Individual.D.
 */

import { atLeast, atMost, roundRatio } from "../../money.js";
import type { FilingStatus } from "../../values.js";

/* Line 6: at most $2,000 per person (irs-8880-form-2025::sec::face-page-1::b02). */
export const CONTRIBUTION_LIMIT_PER_PERSON = 2_000;

/*
 * The Caution: no credit when line 11a is more than $39,500 ($59,250 head of
 * household, $79,000 married filing jointly)
 * (irs-8880-form-2025::sec::face-page-1::b01, ::who-can-take-this-credit::b01).
 */
export const AGI_LIMIT_JOINT = 79_000;
export const AGI_LIMIT_HEAD_OF_HOUSEHOLD = 59_250;
export const AGI_LIMIT_OTHER = 39_500;

/* The Caution's AGI limit for a filing status. */
//@ pure
export function agiLimit(status: FilingStatus): number {
  if (status === "married_filing_jointly") return AGI_LIMIT_JOINT;
  if (status === "head_of_household") return AGI_LIMIT_HEAD_OF_HOUSEHOLD;
  return AGI_LIMIT_OTHER;
}

/* Line 9: the digit after "0." (5 = 50%, 2 = 20%, 1 = 10%, 0 = 0%) for line 8 and filing status. */
//@ pure
export function line9Digit(line8: number, status: FilingStatus): number {
  if (status === "married_filing_jointly") {
    if (line8 <= 47_500) return 5;
    if (line8 <= 51_000) return 2;
    if (line8 <= 79_000) return 1;
    return 0;
  }
  if (status === "head_of_household") {
    if (line8 <= 35_625) return 5;
    if (line8 <= 38_250) return 2;
    if (line8 <= 59_250) return 1;
    return 0;
  }
  if (line8 <= 23_750) return 5;
  if (line8 <= 25_500) return 2;
  if (line8 <= 39_500) return 1;
  return 0;
}

/* IRC § 25B(c): 18 or older, not claimed as a dependent, not a full-time student. */
//@ pure
export function saversEligible(
  age18OrOlder: boolean,
  claimedAsDependent: boolean,
  fullTimeStudent: boolean,
): boolean {
  if (!age18OrOlder) return false;
  if (claimedAsDependent) return false;
  if (fullTimeStudent) return false;
  return true;
}

/* Form 8880 lines 5–6 for one person: contributions less distributions, clamped to [0, $2,000]. */
//@ pure
export function eligibleContribution(contributions: number, distributions: number): number {
  return atMost(CONTRIBUTION_LIMIT_PER_PERSON, atLeast(0, contributions - distributions));
}

/* Line 10: line 7 times the line 9 rate (digit / 10), rounded half up to whole dollars. */
//@ pure
export function line10(line7Amount: number, digit: number): number {
  return roundRatio(line7Amount * digit, 10);
}

/* Tentative Saver's credit for one eligible individual (Form 8880 line 10). */
//@ pure
export function singlePersonCredit(
  status: FilingStatus,
  agi: number,
  contributions: number,
  distributions: number,
): number {
  const qualified = eligibleContribution(contributions, distributions);
  return line10(qualified, line9Digit(agi, status));
}

/* Tentative Saver's credit for two eligible spouses (Form 8880 line 7 = 6a + 6b, then line 10). */
//@ pure
export function twoPersonCredit(
  status: FilingStatus,
  agi: number,
  contribYou: number,
  distYou: number,
  contribSpouse: number,
  distSpouse: number,
): number {
  const line7Total =
    eligibleContribution(contribYou, distYou) + eligibleContribution(contribSpouse, distSpouse);
  return line10(line7Total, line9Digit(agi, status));
}
