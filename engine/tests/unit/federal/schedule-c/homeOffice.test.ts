/*
 * Schedule C line 30: the Daycare Facility Worksheet (law audit schedule-c-F21)
 * and one owner's offices by both methods (schedule-c-F20). Source: 2025
 * Schedule C instructions, line 30, the Simplified Method Worksheet line 3b.
 */

import { describe, expect, it } from "vitest";
import type { BusinessFactValue, HomeOfficeSimplified } from "../../../../src/facts/index.js";
import {
  homeOfficeExpenses,
  homeOfficeGap,
  netProfit,
} from "../../../../src/federal/schedule-c/lines.js";

const business = (change: Partial<BusinessFactValue> = {}): BusinessFactValue => ({
  activity: "child care",
  grossReceipts: 40000,
  sellsGoods: false,
  materiallyParticipated: true,
  ...change,
});

const office = (change: Partial<HomeOfficeSimplified> = {}): HomeOfficeSimplified => ({
  homeSquareFeet: 2000,
  businessSquareFeet: 300,
  sameAreaAllYear: true,
  allGrossIncomeFromHome: true,
  ...change,
});

describe("line 30, a daycare area not used exclusively (schedule-c-F21)", () => {
  it("multiplies 300 square feet by $5 times the hours decimal: $582", () => {
    // 3,400 / 8,760 = 0.3881 (line 3b); 5 × 0.3881 = 1.94 (line 3c); 300 × 1.94 = 582.
    const daycare = business({ homeOffice: office({ daycare: { hoursUsed: 3400 } }) });
    expect(homeOfficeExpenses(daycare, [daycare])).toBe(582);
  });

  it("uses the days the home was available when the daycare started in the year", () => {
    // 24 × 200 = 4,800 hours; 2,400 / 4,800 = 0.5; 5 × 0.5 = 2.50; 300 × 2.50 = 750.
    const daycare = business({
      homeOffice: office({ daycare: { hoursUsed: 2400, daysAvailable: 200 } }),
    });
    expect(homeOfficeExpenses(daycare, [daycare])).toBe(750);
  });

  it("keeps $5 for an area used exclusively", () => {
    const exclusive = business({ homeOffice: office() });
    expect(homeOfficeExpenses(exclusive, [exclusive])).toBe(1500);
  });

  it("is a gap when part of the area is used exclusively", () => {
    const partly = business({
      homeOffice: office({ daycare: { hoursUsed: 3400, someAreaUsedExclusively: true } }),
    });
    expect(homeOfficeGap(partly, [partly])).toBe("daycarePartlyExclusive");
    expect(homeOfficeExpenses(partly, [partly])).toBeUndefined();
  });
});

describe("line 30, one owner's offices by both methods (schedule-c-F20)", () => {
  const simplified = business({ homeOffice: office({ businessSquareFeet: 200 }) });
  const actual = business({
    activity: "tutoring",
    homeOfficeActual: {
      businessSquareFeet: 200,
      homeSquareFeet: 1000,
      allGrossIncomeFromHome: true,
      ownsHome: false,
      indirect: { rent: 24000 },
    },
  });
  const onReturn = [simplified, actual];

  it("is a gap on both businesses, and their line 31 is blank", () => {
    expect(homeOfficeGap(simplified, onReturn)).toBe("mixedMethods");
    expect(homeOfficeGap(actual, onReturn)).toBe("mixedMethods");
    expect(homeOfficeExpenses(simplified, onReturn)).toBeUndefined();
    expect(homeOfficeExpenses(actual, onReturn)).toBeUndefined();
    expect(netProfit(actual, onReturn)).toBeUndefined();
  });

  it("is no gap when the businesses have different owners", () => {
    const spouses = [simplified, { ...actual, owner: "spouse" as const }];
    expect(homeOfficeGap(simplified, spouses)).toBeUndefined();
    expect(homeOfficeExpenses(simplified, spouses)).toBe(1000);
  });
});

describe("line 30 and Form 4797 sales of the business (schedule-c-F19)", () => {
  // A $1,500 simplified office; line 29 of $1,500.
  const consulting = business({
    activity: "consulting",
    grossReceipts: 1500,
    homeOffice: office(),
  });
  const withSale = (lossBound: number, homeGainPossible = false): BusinessFactValue => ({
    ...consulting,
    form4797Sales: { lossBound, homeGainPossible },
  });

  it("is a gap when an equipment loss of up to $1,000 could lower the limit", () => {
    const sold = withSale(1000);
    expect(homeOfficeGap(sold, [sold])).toBe("form4797Limit");
    expect(homeOfficeExpenses(sold, [sold])).toBeUndefined();
    expect(netProfit(sold, [sold])).toBeUndefined();
  });

  it("is no gap when line 29 covers the office even after the largest loss", () => {
    const sold = { ...withSale(1000), grossReceipts: 3000 };
    expect(homeOfficeGap(sold, [sold])).toBeUndefined();
    expect(homeOfficeExpenses(sold, [sold])).toBe(1500);
  });

  it("is a gap when a sale of the home could raise a limit that binds at line 29", () => {
    const sold = { ...withSale(0, true), grossReceipts: 500 };
    expect(homeOfficeGap(sold, [sold])).toBe("form4797Limit");
  });

  it("is no gap for an equipment sale with no loss when the limit binds", () => {
    const sold = { ...withSale(0), grossReceipts: 500 };
    expect(homeOfficeGap(sold, [sold])).toBeUndefined();
    expect(homeOfficeExpenses(sold, [sold])).toBe(500);
  });
});
