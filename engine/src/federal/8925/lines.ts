import type { EmployerOwnedLifeInsuranceFactValue } from "../../facts/index.js";
import { roundDollars } from "../../money.js";

/*
 * Form 8925 (Rev. September 2017) computes nothing: each line is the
 * policyholder's stated answer. The rules here only print the answers and
 * check that they fit the form's own words (the face,
 * irs-8925-form-2025::sec::face-page-1::b01).
 */

/* The printed lines of one Form 8925. */
export interface Form8925Lines {
  /* Line 1: employees at the end of the tax year. */
  line1: number;
  /* Line 2: of line 1, those insured at year end under contracts issued after August 17, 2006. */
  line2: number;
  /* Line 3: the employer-owned life insurance in force on them at year end, whole dollars. */
  line3: number;
  /* Line 4a: a valid consent for each employee on line 2. */
  line4aYes: boolean;
  /* Line 4b: printed only on "No" ("If 'No,' enter the number ..."). */
  line4b?: number;
}

/* Why a copy's lines cannot print: the answers do not fit the form. */
export const NOT_A_COUNT =
  "Lines 1, 2 and 4b count employees (irs-8925-form-2025::sec::face-page-1::b01): each answer must be a whole number of 0 or more.";
export const INSURED_OVER_EMPLOYEES =
  "Line 2 counts only employees included on line 1 (irs-8925-form-2025::sec::face-page-1::b01), so the stated line 2 cannot be more than line 1.";
export const WITHOUT_CONSENT_OVER_INSURED =
  "Line 4b counts only employees included on line 2 (irs-8925-form-2025::sec::face-page-1::b01), so the stated line 4b cannot be more than line 2.";
export const NOT_AN_AMOUNT =
  "Line 3 is the insurance in force in dollars (irs-8925-form-2025::sec::face-page-1::b01): the answer must be an amount of 0 or more.";

/* A count of employees: a whole number, 0 or more. */
function isEmployeeCount(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0;
}

function isDollarAmount(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

/* Why the answers do not fit the form, or undefined when they do. */
export function answersGap(answers: EmployerOwnedLifeInsuranceFactValue): string | undefined {
  const counts = [
    answers.employeesAtYearEnd,
    answers.employeesInsured,
    answers.employeesWithoutValidConsent,
  ];
  if (!counts.every(isEmployeeCount)) return NOT_A_COUNT;
  if (!isDollarAmount(answers.insuranceInForce)) return NOT_AN_AMOUNT;
  if (answers.employeesInsured > answers.employeesAtYearEnd) return INSURED_OVER_EMPLOYEES;
  if (answers.employeesWithoutValidConsent > answers.employeesInsured) {
    return WITHOUT_CONSENT_OVER_INSURED;
  }
  return undefined;
}

/*
 * Lines 1 to 4b, or why they cannot print.
 * - Lines 1 and 2: the stated counts.
 * - Line 3: the stated amount, rounded to the nearest dollar (the 1040 rule,
 *   money.ts): an amount of insurance, not a sum the form adds.
 * - Line 4a: "Does the policyholder have a valid consent for each employee
 *   included on line 2?" Yes when no employee on line 2 lacks one
 *   (irs-8925-form-2025::sec::line-4a::b01 says what makes a consent valid).
 * - Line 4b: "If 'No,' enter the number of employees included on line 2 for
 *   whom the policyholder does not have a valid consent": blank on Yes.
 */
export function form8925Lines(
  answers: EmployerOwnedLifeInsuranceFactValue,
): Form8925Lines | string {
  const gap = answersGap(answers);
  if (gap !== undefined) return gap;
  const line4aYes = answers.employeesWithoutValidConsent === 0;
  return {
    line1: answers.employeesAtYearEnd,
    line2: answers.employeesInsured,
    line3: roundDollars(answers.insuranceInForce),
    line4aYes,
    line4b: line4aYes ? undefined : answers.employeesWithoutValidConsent,
  };
}
