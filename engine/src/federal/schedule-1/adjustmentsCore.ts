/*
 * Pure core arithmetic for Schedule 1 Part II adjustments:
 *   - Line 11: Educator expenses (IRC § 62(a)(2)(D))
 *   - Line 20: IRA deduction (IRC § 219, Form 1040 IRA Deduction Worksheet)
 *   - Line 21: Student loan interest deduction (IRC § 221)
 *
 * Extracted to Lean 4 via LemmaScript and proved against TaxCode.Individual.A.
 */

import { atLeast, atMost, roundRatio, stepsOf } from "../../money.js";
import type { FilingStatus } from "../../values.js";

/* Line 11 (IRC § 62(a)(2)(D), Rev. Proc. 2024-40): $300 per eligible educator. */
export const EDUCATOR_EXPENSE_LIMIT_2025 = 300;

/* Line 20 (IRC § 219(b)(5), Notice 2024-80): 2025 IRA contribution limits and phase-out. */
export const IRA_LIMIT_UNDER_50 = 7_000;
export const IRA_LIMIT_50_OR_OLDER = 8_000;
export const IRA_SINGLE_OR_APART_TOP = 89_000;
export const IRA_QSS_TOP = 146_000;
export const IRA_MFS_WITH_SPOUSE_TOP = 10_000;
export const IRA_RANGE_SINGLE = 10_000;
export const IRA_RANGE_QSS = 20_000;
export const IRA_MINIMUM_PHASEOUT_LIMIT = 200;

/* Line 21 (IRC § 221, Rev. Proc. 2024-40): $2,500 cap and 2025 MAGI phase-out. */
export const STUDENT_LOAN_CAP = 2_500;
export const STUDENT_LOAN_START_JOINT = 170_000;
export const STUDENT_LOAN_START_OTHER = 85_000;
export const STUDENT_LOAN_RANGE_JOINT = 30_000;
export const STUDENT_LOAN_RANGE_OTHER = 15_000;

/* Line 11: one eligible educator's qualified expenses, capped at $300 and floored at $0. */
//@ pure
export function educatorAllowed(paid: number): number {
  return atMost(EDUCATOR_EXPENSE_LIMIT_2025, atLeast(0, paid));
}

/* Line 11: total educator expense deduction (joint return sums each spouse's capped amount). */
//@ pure
export function educatorDeductionTotal(
  status: FilingStatus,
  taxpayerPaid: number,
  spousePaid: number,
): number {
  const taxpayer = educatorAllowed(taxpayerPaid);
  if (status !== "married_filing_jointly") return taxpayer;
  return taxpayer + educatorAllowed(spousePaid);
}

/* Line 20: base IRA dollar limit ($7,000 under 50, $8,000 age 50 or older). */
//@ pure
export function iraDollarLimit(age50OrOlder: boolean): number {
  return age50OrOlder ? IRA_LIMIT_50_OR_OLDER : IRA_LIMIT_UNDER_50;
}

/*
 * Form 1040 IRA Deduction Worksheet line 7 (single-column statuses: Single,
 * HOH, MFS, QSS). Exact integer equivalent of Pub. 590-A Worksheet 1-2:
 * `ceil(limit * (top - magi) / (10 * range)) * 10`, floored at $200.
 */
//@ pure
export function iraWorksheetLine7(
  status: FilingStatus,
  coveredByPlan: boolean,
  age50OrOlder: boolean,
  livedApartAllYear: boolean,
  magi: number,
): number {
  const limit = iraDollarLimit(age50OrOlder);
  if (!coveredByPlan) return limit;
  const top =
    status === "qualifying_surviving_spouse"
      ? IRA_QSS_TOP
      : status === "married_filing_separately" && !livedApartAllYear
        ? IRA_MFS_WITH_SPOUSE_TOP
        : IRA_SINGLE_OR_APART_TOP;
  if (magi >= top) return 0;
  const line6 = top - magi;
  const range = status === "qualifying_surviving_spouse" ? IRA_RANGE_QSS : IRA_RANGE_SINGLE;
  if (line6 >= range) return limit;
  const roundedUp10 = stepsOf(limit * line6, 10 * range) * 10;
  return atLeast(IRA_MINIMUM_PHASEOUT_LIMIT, roundedUp10);
}

/* Form 1040 IRA Deduction Worksheet line 10: wages + non-negative net SE earnings. */
//@ pure
export function iraCompensation(wagesAndAlimony: number, selfEmploymentEarnings: number): number {
  return atLeast(0, wagesAndAlimony) + atLeast(0, selfEmploymentEarnings);
}

/* Form 1040 IRA Deduction Worksheet line 12 (non-MFJ single-column deduction). */
//@ pure
export function iraDeductionSingle(
  status: FilingStatus,
  coveredByPlan: boolean,
  age50OrOlder: boolean,
  livedApartAllYear: boolean,
  magi: number,
  wagesAndAlimony: number,
  selfEmploymentEarnings: number,
  contributions: number,
): number {
  const line7 = iraWorksheetLine7(status, coveredByPlan, age50OrOlder, livedApartAllYear, magi);
  const line10 = iraCompensation(wagesAndAlimony, selfEmploymentEarnings);
  return atMost(atLeast(0, contributions), atMost(line10, line7));
}

/* Schedule 1 line 21 (IRC § 221): student loan interest deduction in whole dollars. */
//@ pure
export function studentLoanInterestWholeDollars(
  status: FilingStatus,
  claimedAsDependent: boolean,
  interestPaid: number,
  magi: number,
): number {
  if (claimedAsDependent || status === "married_filing_separately") return 0;
  const capped = atLeast(0, atMost(STUDENT_LOAN_CAP, interestPaid));
  const start =
    status === "married_filing_jointly" ? STUDENT_LOAN_START_JOINT : STUDENT_LOAN_START_OTHER;
  const range =
    status === "married_filing_jointly" ? STUDENT_LOAN_RANGE_JOINT : STUDENT_LOAN_RANGE_OTHER;
  const excess = magi - start;
  if (excess <= 0) return capped;
  if (excess >= range) return 0;
  return capped - roundRatio(capped * excess, range);
}
