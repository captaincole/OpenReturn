/*
 * Schedule G-1's arithmetic. The instructions publish no example with
 * numbers, so these are limit tests: the RAB share at the end of the year,
 * the IDC totals at each period's share, and the platform contribution share.
 */

import { describe, expect, it } from "vitest";
import type { CostSharingArrangement, CostSharingPeriod } from "../../../../src/facts/index.js";
import {
  allocatedIntangibleDevelopmentCosts,
  missingAnswers,
  platformContributionShare,
  rabShareAtYearEnd,
  sharesAreValid,
  totalIntangibleDevelopmentCosts,
} from "../../../../src/federal/5471-schedule-g-1/lines.js";

const period = (rabSharePercentage: number, intangibleDevelopmentCosts: number) => ({
  rabSharePercentage,
  intangibleDevelopmentCosts,
});

const complete: CostSharingArrangement = {
  description: "A software CSA",
  becameParticipant: false,
  inEffectBefore2009: false,
  periods: [period(40, 1000)],
  platformContributions: true,
  platformContributionsPresentValue: 5000,
  pricingMethods: ["income"],
  identifiedStockCompensation: 0,
  unidentifiedStockCompensation: false,
};

describe("line 4: the RAB share (irs-5471-inst-2025::sec::schedule-g-1::b02)", () => {
  it("one share all year is that share", () => {
    expect(rabShareAtYearEnd([period(35, 100)])).toBe(35);
  });

  it("a share updated during the year: the share applied to IDCs at the end of the year", () => {
    expect(rabShareAtYearEnd([period(35, 100), period(40, 100), period(42.5, 100)])).toBe(42.5);
  });

  it("no period: no share", () => {
    expect(rabShareAtYearEnd([])).toBeUndefined();
  });

  it("a share is valid from 0% to 100%, both ends included", () => {
    expect(sharesAreValid([period(0, 1), period(100, 1)])).toBe(true);
    expect(sharesAreValid([period(-1, 1)])).toBe(false);
    expect(sharesAreValid([period(100.01, 1)])).toBe(false);
  });
});

describe("lines 7a and 7b: the IDCs (irs-5471-inst-2025::sec::schedule-g-1::b06)", () => {
  const periods: CostSharingPeriod[] = [period(35, 1240000.4), period(40, 1385500.25)];

  it("7a adds the periods with their cents and rounds the total once", () => {
    // 1,240,000.40 + 1,385,500.25 = 2,625,500.65.
    expect(totalIntangibleDevelopmentCosts(periods)).toBe(2625501);
  });

  it("7b allocates each period at its own share and rounds the total once", () => {
    // 434,000.14 + 554,200.10 = 988,200.24.
    expect(allocatedIntangibleDevelopmentCosts(periods)).toBe(988200);
  });

  it("one share all year: 7b is 7a times the share", () => {
    expect(allocatedIntangibleDevelopmentCosts([period(20, 612000)])).toBe(122400);
  });

  it("a 100% share allocates all of 7a, a 0% share none", () => {
    expect(allocatedIntangibleDevelopmentCosts([period(100, 612000.5)])).toBe(
      totalIntangibleDevelopmentCosts([period(100, 612000.5)]),
    );
    expect(allocatedIntangibleDevelopmentCosts([period(0, 612000)])).toBe(0);
  });

  it("7b is never more than 7a while every share is at most 100%", () => {
    const mixed = [period(99.9, 333.33), period(100, 666.67), period(12.5, 1000.49)];
    expect(allocatedIntangibleDevelopmentCosts(mixed)).toBeLessThanOrEqual(
      totalIntangibleDevelopmentCosts(mixed),
    );
  });
});

describe("line 5b: the RAB share of the platform contributions (decision 5471-schedule-g-1-1)", () => {
  it("is the present value times the line 4 share", () => {
    expect(platformContributionShare(2750000, 40)).toBe(1100000);
  });

  it("rounds a half dollar up (CLAUDE.md, whole-dollar rounding)", () => {
    expect(platformContributionShare(1001, 50)).toBe(501);
    expect(platformContributionShare(1000.98, 50)).toBe(500);
  });
});

describe("the answers an arrangement needs", () => {
  it("a complete arrangement needs none", () => {
    expect(missingAnswers(complete)).toEqual([]);
  });

  it("a Yes on line 5a needs the present value and a method", () => {
    const partial = {
      ...complete,
      platformContributionsPresentValue: undefined,
      pricingMethods: [],
    };
    expect(missingAnswers(partial)).toEqual(["line 5b", "line 5c"]);
  });

  it("a No on line 5a needs neither", () => {
    const no = {
      ...complete,
      platformContributions: false,
      platformContributionsPresentValue: undefined,
      pricingMethods: undefined,
    };
    expect(missingAnswers(no)).toEqual([]);
  });

  it("no description and no periods are missing", () => {
    expect(missingAnswers({ ...complete, description: " ", periods: [] })).toEqual([
      "line 1 description",
      "lines 4 and 7: RAB shares and IDCs",
    ]);
  });
});
