/*
 * Schedule C line 30: the Daycare Facility Worksheet (law audit schedule-c-F21)
 * one owner's offices by both methods (schedule-c-F20), and the gross income
 * limit's Form 4797 amounts (schedule-c-F19). Source: 2025
 * Schedule C instructions, line 30, the Simplified Method Worksheet line 3b.
 */

import { describe, expect, it } from "vitest";
import {
  simplifiedHomeAnswerOpen,
  withSimplifiedHomeElection,
  type BusinessFactValue,
  type HomeOfficeSimplified,
} from "../../../../src/facts/index.js";
import type { BusinessForm4797Sales } from "../../../../src/facts/kinds/business.js";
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
  const simplified = business({ homeOffice: office({ businessSquareFeet: 100 }) });
  const actualOffice = (inSimplifiedMethodHome?: boolean) =>
    business({
      activity: "tutoring",
      homeOfficeActual: {
        businessSquareFeet: 150,
        homeSquareFeet: 1000,
        allGrossIncomeFromHome: true,
        inSimplifiedMethodHome,
        ownsHome: false,
        indirect: { rent: 24000 },
      },
    });

  it("waits on both businesses while the Form 8829 office has not said which home it is in", () => {
    const actual = actualOffice();
    const onReturn = [simplified, actual];
    expect(simplifiedHomeAnswerOpen(actual, onReturn)).toBe(true);
    expect(simplifiedHomeAnswerOpen(simplified, onReturn)).toBe(false);
    expect(homeOfficeGap(simplified, onReturn)).toBeUndefined();
    expect(homeOfficeGap(actual, onReturn)).toBeUndefined();
    expect(homeOfficeExpenses(simplified, onReturn)).toBeUndefined();
    expect(homeOfficeExpenses(actual, onReturn)).toBeUndefined();
    expect(netProfit(actual, onReturn)).toBeUndefined();
  });

  it("keeps Form 8829 for an office in another home: $500 and $3,600", () => {
    // 100 × $5 = $500; Form 8829: 150 / 1,000 = 15% of $24,000 rent = $3,600.
    const actual = actualOffice(false);
    const onReturn = withSimplifiedHomeElection([{ value: simplified }, { value: actual }]).map(
      (entry) => entry.value,
    );
    expect(onReturn[1]?.homeOfficeActual).toBeDefined();
    expect(homeOfficeExpenses(onReturn[0]!, onReturn)).toBe(500);
    expect(homeOfficeExpenses(onReturn[1]!, onReturn)).toBe(3600);
  });

  it("moves an office in the same home to the simplified method: $500 and $750", () => {
    // One election for the home (line-30::b03): 100 × $5 and 150 × $5, 250 square feet in all.
    const onReturn = withSimplifiedHomeElection([
      { value: simplified },
      { value: actualOffice(true) },
    ]).map((entry) => entry.value);
    expect(onReturn[1]?.homeOfficeActual).toBeUndefined();
    expect(onReturn[1]?.homeOffice?.sameAreaAllYear).toBe(true);
    expect(homeOfficeExpenses(onReturn[0]!, onReturn)).toBe(500);
    expect(homeOfficeExpenses(onReturn[1]!, onReturn)).toBe(750);
  });

  it("asks the owner's allocation when the offices of one home total more than 300 square feet", () => {
    const large = business({ homeOffice: office({ businessSquareFeet: 200 }) });
    const onReturn = withSimplifiedHomeElection([
      { value: large },
      { value: actualOffice(true) },
    ]).map((entry) => entry.value);
    expect(homeOfficeGap(onReturn[1]!, onReturn)).toBe("areaAllocation");
  });

  it("is no question when the businesses have different owners", () => {
    const spouses = [simplified, { ...actualOffice(), owner: "spouse" as const }];
    expect(simplifiedHomeAnswerOpen(spouses[1]!, spouses)).toBe(false);
    expect(homeOfficeGap(simplified, spouses)).toBeUndefined();
    expect(homeOfficeExpenses(simplified, spouses)).toBe(500);
  });
});

describe("line 30 and Form 4797 sales of the business (schedule-c-F19)", () => {
  // A $1,500 simplified office (300 square feet × $5); line 29 of $1,500.
  const consulting = business({
    activity: "consulting",
    grossReceipts: 1500,
    homeOffice: office(),
  });
  const withSales = (sales: Partial<BusinessForm4797Sales>): BusinessFactValue => ({
    ...consulting,
    form4797Sales: { homeGain: 0, otherLosses: 0, waitsOn: [], ...sales },
  });

  it("takes a $1,000 equipment loss off the limit: line 30 is $500", () => {
    // Worksheet: A $1,500 + B $0 = C $1,500; D $1,000; E $500; line 5 = smaller of $500 and $1,500.
    const sold = withSales({ otherLosses: 1000 });
    expect(homeOfficeGap(sold, [sold])).toBeUndefined();
    expect(homeOfficeExpenses(sold, [sold])).toBe(500);
    expect(netProfit(sold, [sold])).toBe(1000);
  });

  it("adds a $1,000 gain on the home's business part: line 30 is $1,500 with line 29 of $500", () => {
    // A $500 + B $1,000 = C $1,500; D $0; E $1,500.
    const sold = { ...withSales({ homeGain: 1000 }), grossReceipts: 500 };
    expect(homeOfficeExpenses(sold, [sold])).toBe(1500);
  });

  it("figures Form 8829 line 8 the same way: line 30 is the limit of $500", () => {
    // Form 8829: 300 / 2,000 = 15% of $24,000 rent = $3,600, limited to line 8: $1,500 − $1,000.
    const actual: BusinessFactValue = {
      ...consulting,
      homeOffice: undefined,
      homeOfficeActual: {
        businessSquareFeet: 300,
        homeSquareFeet: 2000,
        allGrossIncomeFromHome: true,
        ownsHome: false,
        indirect: { rent: 24000 },
      },
      form4797Sales: { homeGain: 0, otherLosses: 1000, waitsOn: [] },
    };
    expect(homeOfficeExpenses(actual, [actual])).toBe(500);
  });

  it("waits while a real property sale has not said whether it is the home's", () => {
    const sold = withSales({ waitsOn: ["business_property_sale.studio"] });
    expect(homeOfficeGap(sold, [sold])).toBeUndefined();
    expect(homeOfficeExpenses(sold, [sold])).toBeUndefined();
  });

  it("is a gap when a sale Form 4797 cannot figure could lose up to $1,000", () => {
    const sold = withSales({ unfigured: { lossBound: 1000, homeGainPossible: false } });
    expect(homeOfficeGap(sold, [sold])).toBe("form4797Limit");
    expect(homeOfficeExpenses(sold, [sold])).toBeUndefined();
  });

  it("is no gap when line 29 covers the office even after that largest loss", () => {
    const sold = {
      ...withSales({ unfigured: { lossBound: 1000, homeGainPossible: false } }),
      grossReceipts: 3000,
    };
    expect(homeOfficeGap(sold, [sold])).toBeUndefined();
    expect(homeOfficeExpenses(sold, [sold])).toBe(1500);
  });
});
