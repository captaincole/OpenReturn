/*
 * The IRA Deduction Worksheet—Schedule 1, Line 20 (irs-1040-inst-2025::sec::your-ira-spouse-s-ira::b01–b03,
 * ::ira-deduction-worksheet-continued::b01–b03): one column for one person's
 * IRA, and on a joint return a column for each spouse (jointIraColumns).
 */

import { atLeast, sum } from "../../money.js";
import type { FilingStatus } from "../../values.js";
import { IRA_SINGLE_OR_APART_TOP, iraDollarLimit, iraWorksheetLine7 } from "./adjustmentsCore.js";
import { PUB_590A_GAP } from "./pub590a.js";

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

/* One spouse's column on a joint return. */
export interface JointIraColumnInputs {
  /* Line 11a or 11b, with last year's excess that this year's room absorbs. */
  contributions: number;
  coveredByPlan: boolean;
  age50OrOlder: boolean;
  /* The person's own part of line 10: wages, and self-employment earnings after their deductions. */
  compensation: number;
  rothContributions: number;
}

/* The worksheet's last lines for one spouse. */
export interface JointIraColumn {
  /* The compensation that limits this column (Pub. 590-A Worksheet 1-2 line 5). */
  line10: number;
  line11: number;
  /* The most the person can deduct, cents kept: line 20 rounds the total. */
  line12: number;
}

/* ::your-ira-spouse-s-ira::b01, line 2: "enter $246,000 for the person who wasn't covered by a plan". */
const JOINT_NOT_COVERED_TOP = 246_000;

/*
 * Lines 2, 6 and 7 for one spouse, through the one-column rule. A covered
 * spouse has the line 2 amount and percentages printed for a qualifying
 * surviving spouse ($146,000; 35% or 40%). A spouse who is not covered, with a
 * covered spouse, has $246,000 with the $10,000 range and the percentages of a
 * single person (70% or 80%), so the single line 2 amount moves up to it
 * (usc-26-2025::sec::s219::g-2, ::g-3, ::g-7).
 */
function jointLine7(person: JointIraColumnInputs, spouseCovered: boolean, line5: number): number {
  const { age50OrOlder } = person;
  if (person.coveredByPlan) {
    return iraWorksheetLine7("qualifying_surviving_spouse", true, age50OrOlder, false, line5);
  }
  const line5AsSingle = line5 - (JOINT_NOT_COVERED_TOP - IRA_SINGLE_OR_APART_TOP);
  return iraWorksheetLine7("single", spouseCovered, age50OrOlder, false, line5AsSingle);
}

function jointColumn(
  person: JointIraColumnInputs,
  spouseCovered: boolean,
  line5: number,
  line10: number,
): JointIraColumn {
  const line11 = person.contributions;
  const line12 = Math.min(jointLine7(person, spouseCovered, line5), line10, line11);
  return { line10, line11, line12 };
}

/*
 * The compensation the spouse with more leaves for the other: reduced by "the
 * amount allowed as a deduction", "any designated nondeductible contribution"
 * and "any contribution ... to a Roth IRA" (usc-26-2025::sec::s219::c-1). A
 * nondeductible contribution is within the dollar limit
 * (usc-26-2025::sec::s408::o-2-A, ::o-2-B); the rest is an excess contribution.
 */
function leftForTheOther(person: JointIraColumnInputs, column: JointIraColumn): number {
  const mostContributed = Math.min(
    iraDollarLimit(person.age50OrOlder),
    column.line10,
    column.line11,
  );
  const nondeductible = atLeast(0, mostContributed - column.line12);
  const used = sum(column.line12, nondeductible, person.rothContributions);
  return atLeast(0, person.compensation - used);
}

/*
 * DECISION (2026-12-22, by the author, schedule-1-1): how much compensation
 * limits each column on a joint return. Text A, the worksheet: line 10 adds
 * the compensation of both spouses, and "On line 12a, enter the smallest of
 * line 7a, 10, or 11a. On line 12b, enter the smallest of line 7b, 10, or 11b"
 * (irs-1040-inst-2025::sec::ira-deduction-worksheet-continued::b02, ::b03), once
 * line 10 reaches the two dollar limits. Text B, the statute: only the spouse
 * whose compensation "is less than the compensation includible in the gross
 * income of such individual's spouse" adds the other's, less the other's
 * deduction, nondeductible and Roth IRA contributions
 * (usc-26-2025::sec::s219::c-1, ::c-2; irs-pub-590a-2025::sec::how-much-can-you-deduct::b02).
 * The engine follows Text B, because the statute decides when dollars differ.
 */
export function jointIraColumns(
  taxpayer: JointIraColumnInputs,
  spouse: JointIraColumnInputs,
  line5: number,
): { taxpayer: JointIraColumn; spouse: JointIraColumn } {
  const taxpayerAlone = jointColumn(taxpayer, spouse.coveredByPlan, line5, taxpayer.compensation);
  const spouseAlone = jointColumn(spouse, taxpayer.coveredByPlan, line5, spouse.compensation);
  if (taxpayer.compensation < spouse.compensation) {
    const line10 = taxpayer.compensation + leftForTheOther(spouse, spouseAlone);
    return {
      taxpayer: jointColumn(taxpayer, spouse.coveredByPlan, line5, line10),
      spouse: spouseAlone,
    };
  }
  if (spouse.compensation < taxpayer.compensation) {
    const line10 = spouse.compensation + leftForTheOther(taxpayer, taxpayerAlone);
    return {
      taxpayer: taxpayerAlone,
      spouse: jointColumn(spouse, taxpayer.coveredByPlan, line5, line10),
    };
  }
  return { taxpayer: taxpayerAlone, spouse: spouseAlone };
}

/* The part of a person's contributions a limit can allow. */
const withinDollarLimit = (person: Omit<JointIraColumnInputs, "compensation" | "coveredByPlan">) =>
  Math.min(iraDollarLimit(person.age50OrOlder), person.contributions);

/*
 * True when at least this much compensation limits neither column, whichever
 * spouse has any more of it: together it covers every contribution, and the
 * larger amount alone covers either spouse's.
 */
export function compensationCoversBoth(
  taxpayer: Omit<JointIraColumnInputs, "coveredByPlan">,
  spouse: Omit<JointIraColumnInputs, "coveredByPlan">,
): boolean {
  const contributed = sum(
    withinDollarLimit(taxpayer),
    withinDollarLimit(spouse),
    taxpayer.rothContributions,
    spouse.rothContributions,
  );
  const together = taxpayer.compensation + spouse.compensation;
  const larger = Math.max(taxpayer.compensation, spouse.compensation);
  const largerContribution = Math.max(withinDollarLimit(taxpayer), withinDollarLimit(spouse));
  return together >= contributed && larger >= largerContribution;
}
