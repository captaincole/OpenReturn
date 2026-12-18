/*
 * Pure core arithmetic for the 2025 federal standard deduction (IRC § 63(c), (f),
 * Form 1040 line 12e and Standard Deduction Worksheet for Dependents).
 *
 * Extracted to Lean 4 via LemmaScript and proved against TaxCode.Individual.B.
 */

import { atMost } from "../../money.js";
import type { FilingStatus } from "../../values.js";

/* Standard Deduction Worksheet for Dependents (irs-1040-inst-2025::sec::line-16::b03, ::b04). */
export const DEPENDENT_EARNED_INCOME_TEST = 900;
export const DEPENDENT_EARNED_INCOME_ADDITION = 450;
export const DEPENDENT_MINIMUM = 1_350;
export const DEPENDENT_EXTRA_PER_BOX = 1_600;
export const DEPENDENT_EXTRA_PER_BOX_UNMARRIED = 2_000;

/* IRC § 63(c)(2) & (7)(A) (Pub. L. 119-21 § 70102): 2025 basic standard deduction. */
//@ pure
export function basicStandardDeduction2025(status: FilingStatus): number {
  if (status === "married_filing_jointly" || status === "qualifying_surviving_spouse") {
    return 31500;
  }
  if (status === "head_of_household") return 23625;
  return 15750;
}

/* IRC § 63(f)(3) (Rev. Proc. 2024-40 § 3.15(3)): 2025 additional standard deduction per box. */
//@ pure
export function additionalUnit2025(status: FilingStatus): number {
  if (status === "single" || status === "head_of_household") {
    return DEPENDENT_EXTRA_PER_BOX_UNMARRIED;
  }
  return DEPENDENT_EXTRA_PER_BOX;
}

/* IRC § 63(c)(5): basic standard deduction for an individual claimable as a dependent. */
//@ pure
export function dependentBasicDeduction2025(status: FilingStatus, earnedIncome: number): number {
  const line2 =
    earnedIncome > DEPENDENT_EARNED_INCOME_TEST
      ? earnedIncome + DEPENDENT_EARNED_INCOME_ADDITION
      : DEPENDENT_MINIMUM;
  return atMost(basicStandardDeduction2025(status), line2);
}

/* Number of § 63(f) age-65+ / blind boxes for one person (0, 1, or 2). */
//@ pure
export function personAgeBlindBoxes(age65OrOlder: boolean, blind: boolean): number {
  const ageBox = age65OrOlder ? 1 : 0;
  const blindBox = blind ? 1 : 0;
  return ageBox + blindBox;
}

/* Total § 63(f) age-65+ / blind boxes on Form 1040 line 12d. */
//@ pure
export function totalAgeBlindBoxes(
  status: FilingStatus,
  taxpayer65: boolean,
  taxpayerBlind: boolean,
  hasSpouse: boolean,
  spouse65: boolean,
  spouseBlind: boolean,
  spouseNoIncomeNotDependent: boolean,
): number {
  const taxpayerBoxes = personAgeBlindBoxes(taxpayer65, taxpayerBlind);
  if (!hasSpouse) return taxpayerBoxes;
  if (status === "married_filing_jointly") {
    return taxpayerBoxes + personAgeBlindBoxes(spouse65, spouseBlind);
  }
  if (status === "married_filing_separately") {
    if (spouseNoIncomeNotDependent) {
      return taxpayerBoxes + personAgeBlindBoxes(spouse65, spouseBlind);
    }
    return taxpayerBoxes;
  }
  return taxpayerBoxes;
}

/* Complete 2025 federal standard deduction (IRC § 63(c)(1), (c)(5), (c)(6)(A), (f)). */
//@ pure
export function computeStandardDeduction2025(
  status: FilingStatus,
  spouseItemizesSeparately: boolean,
  claimableAsDependent: boolean,
  earnedIncome: number,
  boxes: number,
): number {
  if (status === "married_filing_separately") {
    if (spouseItemizesSeparately) return 0;
  }
  const basic = claimableAsDependent
    ? dependentBasicDeduction2025(status, earnedIncome)
    : basicStandardDeduction2025(status);
  return basic + boxes * additionalUnit2025(status);
}
