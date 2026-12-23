/*
 * Pure core arithmetic for Form 8962 Premium Tax Credit (IRC § 36B) for tax year 2025:
 *   - Line 4: 2024 federal poverty line (48 contiguous states and D.C.)
 *   - Line 5: Household income as a percentage of the poverty line (Worksheet 2)
 *   - Line 7: Applicable figure in ten-thousandths (Table 2, 2025 ARPA/IRA rates)
 *   - Line 8a: Annual contribution amount
 *   - Line 11: Annual PTC calculation
 *   - Lines 28–29: Repayment limitation (Table 5) and excess APTC repayment
 *
 * Extracted to Lean 4 via LemmaScript and proved against TaxCode.Individual.D.PremiumTaxCredit.
 */

import { atLeast, atMost, roundRatio, wholeQuotient } from "../../money.js";
import type { FilingStatus } from "../../values.js";

/* Line 4, Table 1-1: 2024 poverty guidelines for 48 contiguous states and D.C. */
export const FPL_2024_CONTIGUOUS_BASE = 15_060;
export const FPL_2024_CONTIGUOUS_PER_PERSON = 5_380;

/* Line 5, Worksheet 2: above 400% of the poverty line, enter 401. */
export const FPL_MULTIPLE_CAP = 4;
export const ABOVE_CAP_PERCENT = 401;

/* Line 7, Table 2 (2025), in ten-thousandths (basis points). */
export const TABLE_2_FLOOR_PERCENT = 150;
export const TABLE_2_BREAK_PERCENT = 300;
export const TABLE_2_CAP_PERCENT = 400;
export const TABLE_2_LOWER_RATE = 4;
export const TABLE_2_AT_BREAK = 600;
export const TABLE_2_AT_CAP = 850;
export const FIGURE_SCALE = 10_000;

/* Line 28, Table 5 (Rev. Proc. 2024-40 § 3.07): 2025 excess APTC repayment caps. */
export const REPAYMENT_CAP_UNDER_200_SINGLE = 375;
export const REPAYMENT_CAP_UNDER_200_OTHER = 750;
export const REPAYMENT_CAP_UNDER_300_SINGLE = 975;
export const REPAYMENT_CAP_UNDER_300_OTHER = 1_950;
export const REPAYMENT_CAP_UNDER_400_SINGLE = 1_625;
export const REPAYMENT_CAP_UNDER_400_OTHER = 3_250;

/* Form 8962 line 4 (Table 1-1): 2024 poverty line for 48 contiguous states and D.C. */
//@ pure
export function fpl2024Contiguous(familySize: number): number {
  return FPL_2024_CONTIGUOUS_BASE + FPL_2024_CONTIGUOUS_PER_PERSON * (familySize - 1);
}

/* Form 8962 line 5 (Worksheet 2): truncated percent of FPL, capped at 401 above 400%. */
//@ pure
export function ptcLine5(fpl: number, householdIncome: number): number {
  if (fpl <= 0) return 0;
  if (householdIncome > fpl * FPL_MULTIPLE_CAP) return ABOVE_CAP_PERCENT;
  if (householdIncome < 0) return 0;
  return wholeQuotient(householdIncome * 100, fpl);
}

/* Form 8962 line 7 (Table 2, 2025): applicable figure in ten-thousandths (basis points). */
//@ pure
export function applicableFigure2025(percent: number): number {
  if (percent <= TABLE_2_FLOOR_PERCENT) return 0;
  if (percent <= TABLE_2_BREAK_PERCENT) {
    return TABLE_2_LOWER_RATE * (percent - TABLE_2_FLOOR_PERCENT);
  }
  if (percent < TABLE_2_CAP_PERCENT) {
    return roundRatio(TABLE_2_AT_BREAK * 2 + 5 * (percent - TABLE_2_BREAK_PERCENT), 2);
  }
  return TABLE_2_AT_CAP;
}

/* Form 8962 line 8a: annual contribution amount rounded half-up to whole dollars. */
//@ pure
export function annualContributionAmount(householdIncome: number, figure: number): number {
  return roundRatio(householdIncome * figure, FIGURE_SCALE);
}

/* Form 8962 lines 5–8a and 11 (annual calculation): credit for full-year same-plan coverage. */
//@ pure
export function ptcAnnualForm2025(
  fpl: number,
  benchmark: number,
  premium: number,
  householdIncome: number,
): number {
  if (fpl <= 0 || householdIncome < fpl) return 0;
  const line5 = ptcLine5(fpl, householdIncome);
  const figure = applicableFigure2025(line5);
  const contribution = annualContributionAmount(householdIncome, figure);
  return atMost(premium, atLeast(0, benchmark - contribution));
}

/*
 * Form 8962 line 28 (Table 5, 2025): repayment cap by filing status and line 5 percent.
 * Returns -1 when line 5 is 400% or more (no repayment cap; line 28 left blank).
 */
//@ pure
export function repaymentCap2025(status: FilingStatus, percent: number): number {
  if (percent < 200) {
    return status === "single" ? REPAYMENT_CAP_UNDER_200_SINGLE : REPAYMENT_CAP_UNDER_200_OTHER;
  }
  if (percent < 300) {
    return status === "single" ? REPAYMENT_CAP_UNDER_300_SINGLE : REPAYMENT_CAP_UNDER_300_OTHER;
  }
  if (percent < 400) {
    return status === "single" ? REPAYMENT_CAP_UNDER_400_SINGLE : REPAYMENT_CAP_UNDER_400_OTHER;
  }
  return -1;
}

/* Form 8962 line 29: excess APTC repayment (line 27 capped by line 28 when below 400% FPL). */
//@ pure
export function excessAptcRepayment2025(
  status: FilingStatus,
  fpl: number,
  householdIncome: number,
  aptc: number,
  credit: number,
): number {
  const excess = atLeast(0, aptc - credit);
  const cap = repaymentCap2025(status, ptcLine5(fpl, householdIncome));
  if (cap < 0) return excess;
  return atMost(cap, excess);
}
