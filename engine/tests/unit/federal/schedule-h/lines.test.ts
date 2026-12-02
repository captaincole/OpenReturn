/* Source: 2025 Schedule H, lines A–C. */

import { describe, expect, it } from "vitest";
import type {
  HouseholdEmployee,
  ScheduleHFilingInfo,
} from "../../../../src/federal/schedule-h/filingInfo.js";
import {
  line1Wages,
  line9,
  lineA,
  lineAEmployees,
  lineB,
  lineC,
  lines7to9,
  partI,
} from "../../../../src/federal/schedule-h/lines.js";

const employee = (wages: number, withheld = 0): HouseholdEmployee => ({
  name: "Test Employee",
  socialSecurityWages: wages,
  medicareWages: wages,
  federalTaxWithheld: withheld,
});

const info = (employees: HouseholdEmployee[], paid1000?: boolean): ScheduleHFilingInfo => ({
  householdEmployees: employees,
  householdPaid1000InAQuarter: paid1000,
});

describe("Schedule H lines A–C", () => {
  it.each([
    // label, info, A, B, C, Part I, lines 7–9
    ["$2,800 in wages", info([employee(2800)]), true, undefined, undefined, true, true],
    ["$2,799, nothing withheld", info([employee(2799)], false), false, false, false, false, false],
    ["$2,000, $150 withheld", info([employee(2000, 150)]), false, true, undefined, false, true],
    ["$2,000, a $1,000 quarter", info([employee(2000)], true), false, false, true, false, false],
    ["$2,000, quarter not answered", info([employee(2000)]), false, false, undefined, false, false],
    ["no household employees", {}, undefined, undefined, undefined, false, false],
  ] as const)("%s", (_, i, expectedA, expectedB, expectedC, part1, l7to9) => {
    expect([lineA(i), lineB(i), lineC(i), partI(i), lines7to9(i)]).toEqual([
      expectedA,
      expectedB,
      expectedC,
      part1,
      l7to9,
    ]);
  });

  it("puts only the employees paid $2,800 or more on lines 1, 3, and 5", () => {
    const i = info([employee(3100), employee(1200, 50)]);
    expect(lineAEmployees(i).map((paid) => paid.socialSecurityWages)).toEqual([3100]);
  });

  // line-1::b01: "include on line 1 only the first $176,100 of that employee's cash wages".
  it.each([
    ["box 3 below the base", 175000, 175000],
    ["box 3 at the base", 176100, 176100],
    ["box 3 stated above the base", 230000, 176100],
  ] as const)("line 1 counts %s", (_, wages, expected) => {
    expect(line1Wages(employee(wages))).toBe(expected);
  });

  it("counts Medicare wages toward the $2,800 when they are higher", () => {
    const medicareOnly = { ...employee(0), medicareWages: 2800 };
    expect(lineA(info([medicareOnly]))).toBe(true);
  });
});

describe("Schedule H line 9 ($1,000 in a quarter: FUTA)", () => {
  it.each([
    // label, info, line 9
    ["line A Yes, no $1,000 quarter", info([employee(3100)], false), false],
    ["line A Yes, a $1,000 quarter", info([employee(3100)], true), true],
    ["line B Yes, a $1,000 quarter", info([employee(2000, 150)], true), true],
    ["line A Yes, quarter not answered", info([employee(3100)]), undefined],
    ["lines A and B No: line 9 is not reached", info([employee(2000)], true), undefined],
  ] as const)("%s", (_, i, expected) => {
    expect(line9(i)).toBe(expected);
  });
});
