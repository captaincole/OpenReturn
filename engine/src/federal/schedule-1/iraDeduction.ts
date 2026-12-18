/*
 * The IRA Deduction Worksheet—Schedule 1, Line 20 (irs-1040-inst-2025::sec::your-ira-spouse-s-ira::b01–b03,
 * ::ira-deduction-worksheet-continued::b01–b03), for one person's IRA (one
 * column). A joint return has two columns and its own limits; the engine does
 * not figure it.
 */

import { atLeast, sum } from "../../money.js";
import type { FilingStatus } from "../../values.js";
import { iraDollarLimit, iraWorksheetLine7 } from "./adjustmentsCore.js";
import { PUB_590A_GAP } from "./pub590a.js";

export const JOINT_RETURN_GAP =
  "The IRA Deduction Worksheet for a joint return (two columns, the spouse's coverage and Pub. 590-A when both kinds of IRA got contributions) is not modeled.";
export const ADOPTION_GAP =
  "W-2 box 12 code T: a person covered by a plan who excludes adoption benefits figures the IRA deduction in Pub. 590-A, which is not modeled.";
export const SPOUSE_COVERAGE_GAP =
  "Married filing separately and living with the spouse: the person counts as covered if the spouse was, and no fact gives the spouse's coverage.";
export const NONDEDUCTIBLE_DISAGREES =
  "The stated nondeductible contributions differ from what the IRA Deduction Worksheet leaves (Form 8606 line 1); deducting less than the worksheet allows is not modeled.";

/* The answers that decide whether the engine figures the worksheet. */
export interface IraWorksheetScope {
  status: string | undefined;
  coveredByPlan: boolean;
  adoptionBenefits: boolean;
  livedApartAllYear: boolean | undefined;
  pub590aWorksheets: boolean;
}

/*
 * Why the engine does not figure the worksheet (Schedule 1 line 20, and Form
 * 8606 line 1 from it), or undefined. irs-1040-inst-2025::sec::were-you-covered-by-a-retirement::b02:
 * adoption benefits send a covered person to Pub. 590-A; married filing
 * separately and living with the spouse, the spouse's coverage counts too.
 */
export function iraWorksheetGap(scope: IraWorksheetScope): string | undefined {
  if (scope.pub590aWorksheets) return PUB_590A_GAP;
  if (scope.status === "married_filing_jointly") return JOINT_RETURN_GAP;
  if (scope.coveredByPlan && scope.adoptionBenefits) return ADOPTION_GAP;
  if (
    !scope.coveredByPlan &&
    scope.status === "married_filing_separately" &&
    scope.livedApartAllYear === false
  )
    return SPOUSE_COVERAGE_GAP;
  return undefined;
}

/* Line 7's amount before the phase-out: $7,000, or $8,000 at 50 or older. */
export const contributionLimit = (age50OrOlder: boolean | undefined) =>
  iraDollarLimit(age50OrOlder === true);

/* Line 10: lines 8 and 9; a self-employment loss counts as 0. */
export const worksheetLine10 = (wagesAndAlimony: number, selfEmploymentEarnings: number) =>
  sum(wagesAndAlimony, atLeast(0, selfEmploymentEarnings));

/* Form 8606 line 1 (irs-8606-inst-2025::sec::line-1::b01): the smaller of lines 10 and 11, less line 12. */
export const nondeductibleLeftover = (line10: number, contributions: number, line12: number) =>
  atLeast(0, Math.min(line10, contributions) - line12);

export interface IraDeductionInputs {
  status: string | undefined;
  contributions: number;
  /* Line 1a: a retirement plan at work (W-2 box 13) or a self-employed SEP, SIMPLE or qualified plan. */
  coveredByPlan: boolean;
  age50OrOlder: boolean;
  /* Married filing separately: lived apart from the spouse all year. */
  livedApartAllYear: boolean | undefined;
  /* Line 3: Form 1040 line 9. */
  totalIncome: number;
  /* Line 4: Schedule 1 lines 11 through 19a, plus 23 and 25. */
  otherAdjustments: number;
  /* Line 8: wages, salaries, tips, and the alimony on Schedule 1 line 2a. */
  wagesAndAlimony: number;
  /* Line 9: net earnings from self-employment, less Schedule 1 lines 15 and 16. */
  selfEmploymentEarnings: number;
}

/* Lines 1–7: the most the person can deduct before the earned income limit; undefined while an answer waits. */
function line7(inputs: IraDeductionInputs): number | undefined {
  if (!inputs.coveredByPlan) return iraDollarLimit(inputs.age50OrOlder);
  if (inputs.status === "married_filing_separately" && inputs.livedApartAllYear === undefined) {
    return undefined;
  }
  const status = (inputs.status ?? "single") as FilingStatus;
  const line5 = inputs.totalIncome - inputs.otherAdjustments;
  return iraWorksheetLine7(
    status,
    inputs.coveredByPlan,
    inputs.age50OrOlder,
    inputs.livedApartAllYear === true,
    line5,
  );
}

/* Line 12: the smallest of line 7, line 10 and line 11; Schedule 1 line 20. */
export function iraDeduction(inputs: IraDeductionInputs): number | undefined {
  const most = line7(inputs);
  if (most === undefined) return undefined;
  const line10 = worksheetLine10(inputs.wagesAndAlimony, inputs.selfEmploymentEarnings);
  return Math.min(most, line10, inputs.contributions);
}
