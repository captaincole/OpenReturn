/*
 * The California standard deduction and the two answers that change it.
 * Schedule CA (540) Part II line 30 and Form 540 line 18 both read this file,
 * so the two lines agree (540/taxableIncome.ts).
 *
 * - Someone can claim the filer as a dependent (Form 540 line 6): "claim the
 *   greater of the standard deduction or your itemized deductions. See the
 *   instructions for "California Standard Deduction Worksheet for Dependents""
 *   (ca-540-sched-ca-inst-2025::sec::line-29-california-itemized-deductions::b03;
 *   ca-540-inst-2025::sec::california-standard-deduction-worksheet-for-dependents::b01;
 *   ca-rtc-2025::sec::s17073.5::c applies IRC section 63(c)(5)).
 * - A separate return whose spouse/RDP itemizes: "If your filing status is
 *   married/RDP filing separately and your spouse itemizes, enter the amount
 *   from line 29 (even if the standard deduction is larger)"
 *   (ca-540-sched-ca-inst-2025::sec::line-30-amount-from-line-29-or-standard-deduction::b01;
 *   ca-rtc-2025::sec::s17073.5::c applies IRC section 63(c)(6)(A)).
 */

import { lookupStandardDeduction } from "../../../data/standardDeduction.js";
import { atLeast, sum } from "../../../money.js";
import type { FilingStatus } from "../../../values.js";
import type { Form540Answers } from "../540/filingInfo.js";
import { dependentStandardDeduction } from "../540/lines.js";

/* The stated answers that change the deduction (facts/kinds/caDependentOfAnother.ts, caSeparateReturnSpouse.ts). */
export type DeductionAnswers =
  | Pick<
      Form540Answers,
      "claimableTaxpayer" | "claimableSpouse" | "claimableWaits" | "spouseItemizes"
    >
  | undefined;

/* A form accessor read by field id across forms. */
type CrossFormRead = { readonly [fieldId: string]: unknown };

/*
 * The earned income of the federal Standard Deduction Worksheet for
 * Dependents, the California worksheet's line 1: "Generally, your earned
 * income is the total of the amount(s) you reported on Form 1040 or 1040-SR,
 * line 1z, and Schedule 1, lines 3, 6, 8r, 8t, and 8u minus the amount, if
 * any, on Schedule 1, line 15" (irs-1040-inst-2025::sec::line-16::b04).
 */
export function californiaEarnedIncome(form: CrossFormRead): number {
  return sum(
    form["form-1040.line.1z"],
    form["schedule-1.0.line.3"],
    form["schedule-1.0.line.6"],
    form["schedule-1.0.line.8r"],
    form["schedule-1.0.line.8t"],
    form["schedule-1.0.line.8u"],
    -sum(form["schedule-1.1.line.15"]),
  );
}

/* Form 540 line 6: someone can claim the filer, or on a joint return either spouse. */
export const claimableAsDependent = (status: FilingStatus, answers: DeductionAnswers): boolean =>
  answers?.claimableTaxpayer === true ||
  (status === "married_filing_jointly" && answers?.claimableSpouse === true);

/* A separate return whose spouse/RDP itemizes: no standard deduction. */
export const spouseItemizesSeparately = (
  status: FilingStatus,
  answers: DeductionAnswers,
): boolean => status === "married_filing_separately" && answers?.spouseItemizes === true;

/*
 * The chart's standard deduction, or the Worksheet for Dependents' when someone
 * can claim the filer. Waits while line 6's answer waits (claimable-1).
 */
export function californiaStandardDeduction(
  form: CrossFormRead,
  status: FilingStatus,
  answers: DeductionAnswers,
): number | undefined {
  if (answers?.claimableWaits === true) return undefined;
  return claimableAsDependent(status, answers)
    ? dependentStandardDeduction(californiaEarnedIncome(form), status)
    : lookupStandardDeduction("state-ca", 2025, status);
}

/*
 * Schedule CA line 30 and Form 540 line 18: line 29 (0 with no itemized
 * deductions) on a separate return whose spouse itemizes, else the larger of
 * line 29 and the standard deduction.
 */
export function standardOrItemized(
  form: CrossFormRead,
  status: FilingStatus,
  answers: DeductionAnswers,
  itemized: number | undefined,
): number | undefined {
  if (spouseItemizesSeparately(status, answers)) return itemized ?? 0;
  const standard = californiaStandardDeduction(form, status, answers);
  return standard === undefined ? undefined : atLeast(standard, itemized ?? 0);
}
