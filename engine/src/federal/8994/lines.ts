/*
 * Form 8994 arithmetic: the Applicable Percentage Worksheet, who is a
 * qualifying employee, the 12-week and hourly limits, the Paid Family and
 * Medical Leave Credit Worksheet (columns (b) to (d)) and lines 1 to 3. Pure
 * functions with the 2025 amounts.
 */

import { atLeast, prorateDollars, roundDollars, sum } from "../../money.js";

/*
 * A qualifying employee's "compensation for the preceding year doesn't exceed
 * an amount equal to 60% of the amount applicable for that year under section
 * 414(q)(1)(B)(i)" (irs-8994-inst-2025::sec::qualifying-employee::b01); the
 * table gives $93,000 for 2025 (compensation-limit-per-year::b01).
 */
export const PRIOR_YEAR_COMPENSATION_LIMIT = 93_000;

/* Applicable Percentage Worksheet line 2: "Minimum percentage required to claim the credit" (applicable-percentage-worksheet::b01). */
export const MINIMUM_RATE_PERCENT = 50;

/* Worksheet line 4: "Multiply the number (percentage points) on line 3 by 0.25 percentage points". */
export const POINTS_PER_RATE_POINT = 0.25;

/* Worksheet line 5: "Base applicable percentage ... 12.5 %". */
export const BASE_APPLICABLE_PERCENT = 12.5;

/* "up to a maximum applicable percentage of 25%" (irs-8994-inst-2025::sec::applicable-percentage::b01). */
export const MAXIMUM_APPLICABLE_PERCENT = 25;

/*
 * "The amount of family and medical leave that may be taken into account with
 * respect to any qualifying employee for any tax year may not exceed 12 weeks"
 * (irs-8994-inst-2025::sec::how-to-figure-the-credit::b01).
 */
export const MAXIMUM_LEAVE_WEEKS = 12;

const PERCENT = 100;

/* One period of family and medical leave an employee took under the policy at one rate of payment. */
export interface LeavePeriod {
  /* The rate of payment the written policy requires for this leave, in percent of the wages normally paid (worksheet line 1). */
  paymentRatePercent: number;
  /* The weeks of leave in the period; a fraction for part of a week. */
  weeks: number;
  /* The hours of leave in the period, for the hourly limit. */
  hours: number;
  /* The wages the employer paid for the period under its policy (column (b)), before the other credits' wages. */
  wagesPaid: number;
  /* The employee had been employed for 1 year or more when this leave was taken. */
  employedOneYearOrMore: boolean;
  /* The part of wagesPaid taken into account for another general business credit. */
  otherCreditWages?: number;
}

/* The answers of one employee that the credit reads. */
export interface LeaveEmployee {
  /* The employee's 2024 compensation from the employer (section 415(c)(3)). */
  priorYearCompensation: number;
  /* The employee's normal hourly wage rate for services performed for the employer. */
  normalHourlyWage: number;
  leave: ReadonlyArray<LeavePeriod>;
}

/*
 * Worksheet lines 1 to 6: "Subtract line 2 from line 1. If the result is less
 * than zero, stop here, skip lines 4 and 5, and enter -0- on line 6"; then
 * line 3 × 0.25 plus 12.5%.
 *
 * DECISION (2026-11-27, by the author): does the worksheet's line 6 stop at
 * 25%? Text A: "Add lines 4 and 5. Enter this applicable percentage"
 * (irs-8994-inst-2025::sec::applicable-percentage-worksheet::b01), with no
 * limit, so a rate of 120% gives 30%. Text B: "the applicable percentage is
 * increased by 0.25 percentage points for each percentage point by which the
 * rate of payment exceeds 50%, up to a maximum applicable percentage of 25%"
 * (column-a-qualifying-employees::b01, the column (c) instruction that sends
 * the reader to the worksheet; applicable-percentage::b01). The engine stops
 * at 25%: the worksheet is optional ("You can use the following Applicable
 * Percentage Worksheet"), and Text B states the rule it computes.
 * docs/rule-decisions.md row A139.
 */
export function applicablePercentOf(paymentRatePercent: number): number {
  const line3 = paymentRatePercent - MINIMUM_RATE_PERCENT;
  if (line3 < 0) return 0;
  const line6 = line3 * POINTS_PER_RATE_POINT + BASE_APPLICABLE_PERCENT;
  return Math.min(line6, MAXIMUM_APPLICABLE_PERCENT);
}

/* The prior-year compensation test (qualifying-employee::b01): "doesn't exceed" the limit. */
export function meetsCompensationTest(employee: LeaveEmployee): boolean {
  return employee.priorYearCompensation <= PRIOR_YEAR_COMPENSATION_LIMIT;
}

/*
 * Question C: "Answer 'Yes' if you paid family and medical leave to at least
 * one qualifying employee during the tax year" (irs-8994-inst-2025::sec::line-c::b01):
 * an employee who meets the compensation test was paid for leave taken after
 * 1 year of employment.
 */
export function paidQualifyingLeave(employee: LeaveEmployee): boolean {
  return (
    meetsCompensationTest(employee) &&
    employee.leave.some((period) => period.employedOneYearOrMore && period.wagesPaid > 0)
  );
}

/*
 * A period that can give a credit: taken while a qualifying employee ("Wages
 * paid to an employee for family and medical leave before an employee becomes
 * a qualifying employee are excluded", how-to-figure-the-credit::b06), at a
 * rate with an applicable percentage above 0.
 */
export const givesCredit = (period: LeavePeriod) =>
  period.employedOneYearOrMore &&
  period.weeks > 0 &&
  period.wagesPaid > 0 &&
  applicablePercentOf(period.paymentRatePercent) > 0;

/* One period as the credit counts it: its weeks, hours and wages within the 12 weeks. */
export interface CountedPeriod {
  applicablePercent: number;
  weeks: number;
  hours: number;
  wages: number;
}

/*
 * The periods within the 12-week limit, in the order recorded (the order the
 * leave was taken); a period that crosses the limit counts in part, its
 * hours and wages by the same fraction. The wages leave out those taken into
 * account for another general business credit: "the term 'wages' doesn't
 * include any amount taken into account for purposes of determining any other
 * general business credit" (how-to-figure-the-credit::b04). A period that
 * gives no credit takes none of the 12 weeks (QUESTIONS.md item 2).
 */
export function countedPeriodsOf(employee: LeaveEmployee): CountedPeriod[] {
  if (!meetsCompensationTest(employee)) return [];
  let weeksLeft = MAXIMUM_LEAVE_WEEKS;
  const counted: CountedPeriod[] = [];
  for (const period of employee.leave.filter(givesCredit)) {
    if (weeksLeft <= 0) break;
    if (period.weeks <= 0) continue;
    const weeks = Math.min(atLeast(0, period.weeks), weeksLeft);
    weeksLeft -= weeks;
    const share = weeks / period.weeks;
    const wages = atLeast(0, period.wagesPaid - sum(period.otherCreditWages));
    counted.push({
      applicablePercent: applicablePercentOf(period.paymentRatePercent),
      weeks,
      hours: atLeast(0, period.hours) * share,
      wages: wages * share,
    });
  }
  return counted;
}

/*
 * Column (d) for one employee, with cents: each counted period's wages times
 * its applicable percentage, up to the hourly limit: "The credit with respect
 * to any qualifying employee for any tax year can't exceed an amount equal to
 * the product of the employee's normal hourly wage rate for each hour ... and
 * the number of hours ... for which family and medical leave is taken"
 * (how-to-figure-the-credit::b01).
 */
export function employeeCreditOf(employee: LeaveEmployee): number {
  const periods = countedPeriodsOf(employee);
  const credit = sum(...periods.map((each) => (each.wages * each.applicablePercent) / PERCENT));
  const limit = atLeast(0, employee.normalHourlyWage) * sum(...periods.map((each) => each.hours));
  return Math.min(credit, limit);
}

/* Line 1: the total of column (d), rounded once (the whole-dollar rule: cents kept while adding). */
export function line1Of(employeeCredits: ReadonlyArray<number>): number {
  return roundDollars(sum(...employeeCredits));
}

/* Line 3: "Add lines 1 and 2." */
export function line3Of(line1: number, line2: number): number {
  return line1 + line2;
}

/*
 * Line 1 split among the businesses and farms that paid the wages, in whole
 * dollars that add to line 1, by each one's column (d) total: "you must
 * reduce your deduction for salaries and wages by the amount on line 1"
 * (irs-8994-inst-2025::sec::line-1::b01), on the schedule that deducts them.
 */
export function creditByEmployer(
  line1: number,
  creditsByEmployer: ReadonlyMap<string, number>,
): Map<string, number> {
  const keys = [...creditsByEmployer.keys()];
  const shares = prorateDollars(
    line1,
    keys.map((key) => creditsByEmployer.get(key) ?? 0),
  );
  return new Map(keys.map((key, index) => [key, shares[index]]));
}
