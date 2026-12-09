/*
 * Form 8994 arithmetic. The published examples with numbers are in the
 * Instructions for Form 8994 (Rev. December 2024): the Applicable Percentage
 * examples and the How To Figure the Credit examples. The rest are the stated
 * rules and their limits: the $93,000 compensation test, the 12-week limit,
 * the hourly limit, the wages of other credits, rounding and the split of
 * line 1 among the employers.
 */

import { describe, expect, it } from "vitest";
import {
  BASE_APPLICABLE_PERCENT,
  MAXIMUM_APPLICABLE_PERCENT,
  MAXIMUM_LEAVE_WEEKS,
  PRIOR_YEAR_COMPENSATION_LIMIT,
  applicablePercentOf,
  countedPeriodsOf,
  creditByEmployer,
  employeeCreditOf,
  givesCredit,
  line1Of,
  line3Of,
  paidQualifyingLeave,
  type LeaveEmployee,
  type LeavePeriod,
} from "../../../../src/federal/8994/lines.js";
import { sum } from "../../../../src/money.js";

const period = (value: Partial<LeavePeriod> = {}): LeavePeriod => ({
  paymentRatePercent: 75,
  weeks: 4,
  hours: 160,
  wagesPaid: 3000,
  employedOneYearOrMore: true,
  ...value,
});

const employee = (
  leave: LeavePeriod[] = [period()],
  value: Partial<LeaveEmployee> = {},
): LeaveEmployee => ({ priorYearCompensation: 52000, normalHourlyWage: 25, leave, ...value });

describe("Form 8994 constants", () => {
  it("are the amounts of the 2025 instructions", () => {
    // compensation-limit-per-year::b01: 2025, $155,000, $93,000.
    expect(PRIOR_YEAR_COMPENSATION_LIMIT).toBe(93000);
    expect(BASE_APPLICABLE_PERCENT).toBe(12.5);
    expect(MAXIMUM_APPLICABLE_PERCENT).toBe(25);
    expect(MAXIMUM_LEAVE_WEEKS).toBe(12);
  });
});

describe("the Applicable Percentage Worksheet (applicable-percentage-worksheet::b01)", () => {
  it("Applicable Percentage Example 1: a 75% rate gives 18.75% (applicable-percentage::b01)", () => {
    expect(applicablePercentOf(75)).toBe(18.75);
  });

  it("Applicable Percentage Example 2: a 100% rate gives 25% (applicable-percentage::b02)", () => {
    expect(applicablePercentOf(100)).toBe(25);
  });

  it("the base 12.5% at exactly 50%, and the worksheet's -0- below it", () => {
    expect(applicablePercentOf(50)).toBe(12.5);
    expect(applicablePercentOf(49)).toBe(0);
    expect(applicablePercentOf(0)).toBe(0);
  });

  it("each point above 50% adds 0.25 points: 51% gives 12.75%, 60% gives 15%", () => {
    expect(applicablePercentOf(51)).toBe(12.75);
    expect(applicablePercentOf(60)).toBe(15);
  });

  it("stops at 25% above a 100% rate (DECISION, rule-decisions A139)", () => {
    expect(applicablePercentOf(120)).toBe(25);
  });
});

describe("the credit of one employee (how-to-figure-the-credit::b01 to ::b03)", () => {
  it("How To Figure Example 1: $3,000 at 75% gives $562.50", () => {
    expect(employeeCreditOf(employee())).toBe(562.5);
  });

  it("How To Figure Example 2: Employee A $1,000 and Employee B $281.25, a total of $1,281.25", () => {
    const employeeA = employee([period({ paymentRatePercent: 100, wagesPaid: 4000 })], {
      normalHourlyWage: 25,
    });
    const employeeB = employee([period({ weeks: 2, hours: 80, wagesPaid: 1500 })], {
      normalHourlyWage: 25,
    });
    const credits = [employeeCreditOf(employeeA), employeeCreditOf(employeeB)];
    expect(credits).toEqual([1000, 281.25]);
    expect(line1Of(credits)).toBe(1281);
  });

  it("the Example in Employee becomes a qualifying employee: only the leave after the first year counts (::b07, ::b08)", () => {
    const split = employee([
      period({
        paymentRatePercent: 100,
        weeks: 2,
        hours: 80,
        wagesPaid: 2000,
        employedOneYearOrMore: false,
      }),
      period({ paymentRatePercent: 100, weeks: 2, hours: 80, wagesPaid: 2000 }),
    ]);
    expect(employeeCreditOf(split)).toBe(500);
  });

  it("an employee paid more than $93,000 in the year before is not a qualifying employee", () => {
    expect(employeeCreditOf(employee([period()], { priorYearCompensation: 93001 }))).toBe(0);
    expect(employeeCreditOf(employee([period()], { priorYearCompensation: 93000 }))).toBe(562.5);
  });

  it("counts at most 12 weeks: a 14-week leave counts 12/14 of its wages and hours", () => {
    const long = employee([period({ weeks: 14, hours: 560, wagesPaid: 8400 })], {
      normalHourlyWage: 20,
    });
    const [counted] = countedPeriodsOf(long);
    expect([counted.weeks, counted.hours, counted.wages]).toEqual([12, 480, 7200]);
    expect(employeeCreditOf(long)).toBe(1350);
  });

  it("takes the 12 weeks in the order the leave was taken, across periods", () => {
    const two = employee([
      period({ paymentRatePercent: 100, weeks: 10, hours: 400, wagesPaid: 10000 }),
      period({ paymentRatePercent: 75, weeks: 4, hours: 160, wagesPaid: 3000 }),
    ]);
    // 10 weeks at 25% ($2,500), then 2 of the 4 weeks at 18.75% ($1,500 × 18.75% = $281.25).
    expect(employeeCreditOf(two)).toBe(2781.25);
  });

  it("a period that gives no credit does not use up the 12 weeks (QUESTIONS.md item 2)", () => {
    const early = employee([
      period({ weeks: 12, hours: 480, wagesPaid: 9000, employedOneYearOrMore: false }),
      period({ weeks: 4, hours: 160, wagesPaid: 3000 }),
    ]);
    expect(employeeCreditOf(early)).toBe(562.5);
  });

  it("skips a 0-week leave period without dropping subsequent valid periods (8994-F3)", () => {
    const zeroThenValid = employee([
      period({ paymentRatePercent: 100, weeks: 0, hours: 0, wagesPaid: 100 }),
      period({ paymentRatePercent: 100, weeks: 4, hours: 160, wagesPaid: 4000 }),
    ]);
    expect(givesCredit(zeroThenValid.leave[0]!)).toBe(false);
    expect(countedPeriodsOf(zeroThenValid)).toHaveLength(1);
    expect(employeeCreditOf(zeroThenValid)).toBe(1000);
  });

  it("leaves out the wages used for another general business credit (how-to-figure-the-credit::b04)", () => {
    expect(employeeCreditOf(employee([period({ otherCreditWages: 1000 })]))).toBe(375);
    expect(employeeCreditOf(employee([period({ otherCreditWages: 3000 })]))).toBe(0);
  });

  it("is never more than the normal hourly wage times the hours of leave (how-to-figure-the-credit::b01)", () => {
    // Wages paid of $1,000 for 10 hours at a normal $10 an hour: 25% is $250, the limit $100.
    const capped = employee([period({ paymentRatePercent: 100, hours: 10, wagesPaid: 1000 })], {
      normalHourlyWage: 10,
    });
    expect(employeeCreditOf(capped)).toBe(100);
  });

  it("is never more than 25% of the counted wages", () => {
    const rates = [50, 62.5, 75, 100, 150];
    for (const rate of rates) {
      const one = employee([period({ paymentRatePercent: rate })]);
      expect(employeeCreditOf(one)).toBeLessThanOrEqual(0.25 * 3000);
    }
  });
});

describe("question C (line-c::b01)", () => {
  it("is yes for a qualifying employee paid for leave after the first year", () => {
    expect(paidQualifyingLeave(employee())).toBe(true);
  });

  it("is no for leave taken only before the first year, or an employee over the limit", () => {
    expect(paidQualifyingLeave(employee([period({ employedOneYearOrMore: false })]))).toBe(false);
    expect(paidQualifyingLeave(employee([period()], { priorYearCompensation: 100000 }))).toBe(
      false,
    );
  });
});

describe("lines 1 and 3, and the employers' shares", () => {
  it("line 1 keeps the cents while adding and rounds the total once", () => {
    expect(line1Of([1800, 562.5, 1350, 400, 0, 108])).toBe(4221);
    expect(line1Of([0.4, 0.4])).toBe(1);
  });

  it("line 3 adds lines 1 and 2", () => {
    expect(line3Of(4221, 650)).toBe(4871);
  });

  it("splits line 1 by each employer's column (d) total, in dollars that add to line 1", () => {
    const shares = creditByEmployer(
      4474,
      new Map([
        ["business.shop", 4220.5],
        ["farm.hay", 253.125],
      ]),
    );
    expect([...shares.values()]).toEqual([4221, 253]);
    expect(sum(...shares.values())).toBe(4474);
  });
});
