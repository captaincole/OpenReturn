/*
 * Form 8844 arithmetic: who counts as a qualified zone employee, the $15,000
 * limit on each employee's wages, the 20% credit and its share for each
 * business that paid the wages. Pure functions with the 2025 amounts.
 */

import type { EmpowermentZoneEmployeeFactValue } from "../../facts/index.js";
import { atLeast, prorateDollars, roundDollars, sum } from "../../money.js";
import { isDesignatedZone } from "./zones.js";

/*
 * "The maximum wages that may be taken into account for each employee is
 * limited to $15,000" (irs-8844-inst-2025::sec::specific-instructions::b01).
 */
export const WAGE_LIMIT_PER_EMPLOYEE = 15_000;

/* Line 2: "Multiply line 1 by 20% (0.20)" (irs-8844-face-2025::sec::face-page-1::b01; general-instructions::b01). */
export const CREDIT_RATE = 0.2;

/*
 * A qualified zone employee (irs-8844-inst-2025::sec::empowerment-zones::b02,
 * qualified-zone-employees::b01 to ::b03): lives and works in one of the
 * designated zones (zones.ts), is not
 * a 5% owner, a relative or dependent, or employed at an excluded business,
 * and was employed at least 90 days, unless terminated earlier for misconduct
 * or a disability.
 *
 * DECISION (2026-11-27, by the author): when do the 90 days end for an
 * employee who is still employed at year end? Text A: "Any individual
 * employed by the employer for less than 90 days" is not a qualified zone
 * employee (irs-8844-inst-2025::sec::qualified-zone-employees::b01; the same
 * words in usc-26-2025::sec::s1396::d-2, paragraph (C)), with no end date.
 * Text B: "Generally, an individual is not a qualified zone employee unless
 * employed for at least 90 days" (qualified-zone-employees::b03), and the
 * only exceptions are early terminations, which suggests a person still
 * employed counts once the 90 days pass. The engine counts the days by
 * December 31 (the fact's employedAtLeast90Days): the credit year's answer is
 * known when the year closes, and the default claims less. QUESTIONS.md
 * item 9; docs/rule-decisions.md row A103.
 */
export function isQualifiedZoneEmployee(employee: EmpowermentZoneEmployeeFactValue): boolean {
  return (
    isDesignatedZone(employee.zone) &&
    employee.livesAndWorksInZone &&
    !employee.fivePercentOwner &&
    !employee.relatedToTaxpayer &&
    !employee.excludedBusiness &&
    meetsNinetyDays(employee)
  );
}

/*
 * The 90-day test. "The 90-day requirement does not apply in the following
 * situations. • The employee is terminated because of misconduct ... • The
 * employee becomes disabled before the 90th day. However, if the disability
 * ends before the 90th day, the employer must offer to reemploy the former
 * employee" (irs-8844-inst-2025::sec::qualified-zone-employees::b03): the
 * exception fails "if such disability is removed before the close of such
 * period and the taxpayer fails to offer reemployment" (usc-26-2025::sec::s1396::d-3,
 * paragraph (A)(i)). And "a mere change in the form of conducting the trade or
 * business" (or an acquisition under section 381(a)) is not a termination when
 * the employee stays on and the taxpayer keeps a substantial interest
 * (qualified-zone-employees::b03; s1396::d-3, paragraph (B)), so the days after
 * the change count.
 */
function meetsNinetyDays(employee: EmpowermentZoneEmployeeFactValue): boolean {
  if (employee.employedAtLeast90Days || employee.continuedAfterBusinessFormChange === true) {
    return true;
  }
  if (employee.earlyTermination === "misconduct") return true;
  if (employee.earlyTermination !== "disability") return false;
  const recovered = employee.disabilityEndedBefore90Days === true;
  return !recovered || employee.offeredReemploymentAfterDisability === true;
}

/*
 * The disability answers the 90-day test still needs: whether the disability
 * ended before the 90th day and, if it did, whether the employer offered to
 * reemploy the person. Only when the answer decides whether the employee counts.
 */
export function waitsOnDisabilityAnswer(employee: EmpowermentZoneEmployeeFactValue): boolean {
  if (employee.earlyTermination !== "disability" || employee.employedAtLeast90Days) return false;
  if (employee.continuedAfterBusinessFormChange === true) return false;
  const unanswered =
    employee.disabilityEndedBefore90Days === undefined ||
    (employee.disabilityEndedBefore90Days === true &&
      employee.offeredReemploymentAfterDisability === undefined);
  const ifNotRecovered = { ...employee, disabilityEndedBefore90Days: false };
  return unanswered && isQualifiedZoneEmployee(ifNotRecovered);
}

/*
 * The limit for one employee: "The $15,000 amount for any employee is reduced
 * by the amount of wages ... that are used in figuring the work opportunity
 * credit (Form 5884)" (irs-8844-inst-2025::sec::specific-instructions::b01).
 */
export function wageLimitOf(workOpportunityCreditWages: number | undefined): number {
  return atLeast(0, WAGE_LIMIT_PER_EMPLOYEE - sum(workOpportunityCreditWages));
}

/*
 * The wages of one employee that line 1 takes, with cents: 0 for an employee
 * who does not qualify. The work opportunity credit wages also leave the zone
 * wages: "The term 'qualified zone wages' shall not include wages taken into
 * account in determining the credit under section 51" (usc-26-2025::sec::s1396::c,
 * paragraph (3)(A)). The instructions state only the lower limit; the statute
 * adds the exclusion, which they do not contradict (QUESTIONS.md item 10).
 * The fact's zoneWages includes them: the default is that the work opportunity
 * wages were paid while the person was a zone employee.
 */
export function countedWagesOf(employee: EmpowermentZoneEmployeeFactValue): number {
  return countedWagesOfPerson([employee])[0];
}

/* The zone wages of one fact less its work opportunity credit wages, before the limit; 0 when not qualified. */
function uncappedWagesOf(employee: EmpowermentZoneEmployeeFactValue): number {
  if (!isQualifiedZoneEmployee(employee)) return 0;
  return atLeast(0, atLeast(0, employee.zoneWages) - sum(employee.workOpportunityCreditWages));
}

/*
 * The counted wages of one person, one amount for each of the person's facts
 * (one fact for each business or farm of the return that employs the person).
 * The taxpayer is one employer for all of them, and "Members of a controlled
 * group of corporations and businesses under common control are treated as a
 * single employer in determining the credit. The members share the credit in
 * the same proportion that they paid or incurred qualifying zone wages"
 * (irs-8844-inst-2025::sec::line-2::b01; usc-26-2025::sec::s1397::b). So the
 * person has one $15,000 limit, lowered by all of the person's work
 * opportunity credit wages, and each fact keeps its share of it.
 */
export function countedWagesOfPerson(
  facts: ReadonlyArray<EmpowermentZoneEmployeeFactValue>,
): number[] {
  const uncapped = facts.map(uncappedWagesOf);
  const total = sum(...uncapped);
  const limit = wageLimitOf(sum(...facts.map((each) => each.workOpportunityCreditWages)));
  if (total <= limit) return uncapped;
  return uncapped.map((wages) => (wages * limit) / total);
}

/* Line 1: the total of the employees' counted wages, rounded once (whole-dollar rule). */
export function line1Of(countedWages: ReadonlyArray<number>): number {
  return roundDollars(sum(...countedWages));
}

/* Line 2: line 1 × 20%. */
export function line2Of(line1: number): number {
  return roundDollars(line1 * CREDIT_RATE);
}

/* Line 4: "Add lines 2 and 3." */
export function line4Of(line2: number, line3: number): number {
  return line2 + line3;
}

/*
 * The line 2 credit of each business that paid the wages, in whole dollars
 * that add to line 2: "you must reduce your deduction for salaries and wages
 * ... by the line 2 credit amount" (irs-8844-inst-2025::sec::line-2::b01), on
 * the schedule that deducts them. The shares follow the counted wages.
 */
export function creditByEmployer(
  line2: number,
  wagesByEmployer: ReadonlyMap<string, number>,
): Map<string, number> {
  const keys = [...wagesByEmployer.keys()];
  const shares = prorateDollars(
    line2,
    keys.map((key) => wagesByEmployer.get(key) ?? 0),
  );
  return new Map(keys.map((key, index) => [key, shares[index]]));
}
