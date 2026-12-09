/*
 * Schedule R (California) arithmetic (engine/src/state/ca/schedule-r-ca/lines.ts).
 * The published examples first, then limit tests that need no source.
 */

import { describe, expect, it } from "vitest";
import type { CaApportioningBusinessFactValue } from "../../../../../src/facts/index.js";
import {
  apportionedIncome,
  partATotal,
  partBPercent,
  payrollTotal,
  percentBoxes,
  percentWithinCalifornia,
  propertyTotal,
  salesLines,
  scheduleRFigures,
} from "../../../../../src/state/ca/schedule-r-ca/lines.js";

const singleSales = (
  sales: CaApportioningBusinessFactValue["sales"],
  businessIncome = 100_000,
): CaApportioningBusinessFactValue => ({
  businessIncome,
  qualifiedBusinessActivity: false,
  sales,
});

describe("published examples", () => {
  /*
   * FTB Residency and Sourcing Technical Manual (Rev. 01/2026), the web
   * designer Jill: a nonresident sole proprietor with $500,000 of business
   * income and $600,000 of $1,000,000 sales whose benefit is received in
   * California: a 60% sales factor and $300,000 of California-source income.
   */
  it("FTB Residency and Sourcing Technical Manual: Jill, services, 60%", () => {
    const figures = scheduleRFigures(
      singleSales({ otherReceiptsEverywhere: 1_000_000, servicesCalifornia: 600_000 }, 500_000),
    );
    expect(figures.formula).toBe("single_sales");
    expect(figures.partATotal).toMatchObject({ everywhere: 1_000_000, california: 600_000 });
    expect(figures.apportionment).toEqual({ kind: "percent", percent: 60 });
    expect(figures.apportioned).toBe(300_000);
  });

  // The FTB help page's earlier version of the same example: $300,000 of $1,000,000 sales, 30%.
  it("FTB help page (2013 version): Jill, 30%", () => {
    const figures = scheduleRFigures(
      singleSales({ otherReceiptsEverywhere: 1_000_000, servicesCalifornia: 300_000 }, 500_000),
    );
    expect(figures.apportionment).toEqual({ kind: "percent", percent: 30 });
    expect(figures.apportioned).toBe(150_000);
  });

  /*
   * General Information H: "divide the total percent on line 4 by the number
   * of factors that have amounts in column (a) ... Those factors with zero
   * balances in the totals of both column (a) and column (b) will not be
   * included in the fraction. For example, if the corporation has no payroll
   * then the average apportionment percentage would be computed by entering
   * 1/2 of line 4 instead of 1/3 of line 4."
   */
  it("General Information H: a farm with no payroll divides line 4 by 2", () => {
    const result = partBPercent([
      { everywhere: 200_000, california: 80_000, share: percentWithinCalifornia(80_000, 200_000) },
      payrollTotal({ everywhere: 0, california: 0 }),
      {
        everywhere: 400_000,
        california: 100_000,
        share: percentWithinCalifornia(100_000, 400_000),
      },
    ]);
    // 40 + 25 = 65; 65 ÷ 2 = 32.5.
    expect(result).toEqual({ kind: "percent", totalPercent: 65, percent: 32.5 });
  });

  it("a farm with no payroll apportions line 17 by the two active factors", () => {
    const figures = scheduleRFigures({
      businessIncome: 100_000,
      qualifiedBusinessActivity: true,
      sales: { tangibleEverywhere: 400_000, shippedFromWithinToCalifornia: 100_000 },
      property: {
        land: {
          everywhere: { beginning: 200_000, end: 200_000 },
          california: { beginning: 80_000, end: 80_000 },
        },
      },
      payroll: { everywhere: 0, california: 0 },
    });
    expect(figures.apportionment).toEqual({ kind: "percent", percent: 32.5 });
    expect(figures.apportioned).toBe(32_500);
  });

  it("excludes two zero-balance factors (divides by 1), but keeps a 0% factor with everywhere > 0", () => {
    const oneActive = partBPercent([
      propertyTotal(undefined),
      payrollTotal({ everywhere: 0, california: 0 }),
      {
        everywhere: 500_000,
        california: 300_000,
        share: percentWithinCalifornia(300_000, 500_000),
      },
    ]);
    expect(oneActive).toEqual({ kind: "percent", totalPercent: 60, percent: 60 });

    // Payroll everywhere > 0 and CA = 0 is a 0% factor (active), so denominator is 3.
    const zeroCaliforniaPayroll = partBPercent([
      {
        everywhere: 200_000,
        california: 120_000,
        share: percentWithinCalifornia(120_000, 200_000),
      },
      payrollTotal({ everywhere: 100_000, california: 0 }),
      {
        everywhere: 500_000,
        california: 300_000,
        share: percentWithinCalifornia(300_000, 500_000),
      },
    ]);
    expect(zeroCaliforniaPayroll).toEqual({ kind: "percent", totalPercent: 120, percent: 40 });
  });
});

describe("Part A, the single-sales factor", () => {
  it("adds line 1, 1c and 1d in column (a), and every California kind in column (b)", () => {
    const lines = salesLines({
      tangibleEverywhere: 60_000,
      shippedFromOutsideToCalifornia: 14_000,
      shippedFromWithinToCalifornia: 6_000,
      shippedFromCaliforniaToUsGovernment: 3_000,
      shippedFromCaliforniaToUntaxedState: 2_000,
      otherReceiptsEverywhere: 440_000,
      servicesCalifornia: 120_000,
      intangiblesCalifornia: 18_000,
      rentalLeasingCalifornia: 9_000,
      otherReceiptsCalifornia: 4_000,
      partnershipEverywhere: 50_000,
      partnershipCalifornia: 10_000,
    });
    const total = partATotal(lines);
    expect(total.everywhere).toBe(550_000);
    expect(total.california).toBe(186_000);
    // 186,000 ÷ 550,000 × 100 = 33.818181…, four places half up.
    expect(total.share).toEqual({ kind: "percent", percent: 33.8182 });
  });

  it("is a gap with no sales at all", () => {
    expect(partATotal(salesLines({})).share.kind).toBe("gap");
  });

  it("is a gap when California is more than everywhere", () => {
    expect(percentWithinCalifornia(120, 100).kind).toBe("gap");
    expect(percentWithinCalifornia(10, 0).kind).toBe("gap");
  });

  it("all sales in California is 100%, none is 0%", () => {
    expect(percentWithinCalifornia(500, 500)).toEqual({ kind: "percent", percent: 100 });
    expect(percentWithinCalifornia(0, 500)).toEqual({ kind: "percent", percent: 0 });
  });
});

describe("Part B, the three-factor formula", () => {
  const value: CaApportioningBusinessFactValue = {
    businessIncome: 240_000,
    qualifiedBusinessActivity: true,
    sales: { tangibleEverywhere: 900_000, shippedFromWithinToCalifornia: 300_000 },
    property: {
      land: {
        everywhere: { beginning: 1_000_000, end: 1_200_000 },
        california: { beginning: 400_000, end: 500_000 },
      },
      rentedNetAnnualRent: { everywhere: 25_000, california: 10_000 },
    },
    payroll: { everywhere: 300_000, california: 150_000 },
  };

  it("averages owned property and values rented property at eight times the rent", () => {
    const property = propertyTotal(value.property);
    // Land: (1,000,000 + 1,200,000) ÷ 2 = 1,100,000; rent 25,000 × 8 = 200,000.
    expect(property.everywhere).toBe(1_300_000);
    // California: 450,000 + 80,000.
    expect(property.california).toBe(530_000);
    expect(property.share).toEqual({ kind: "percent", percent: 40.7692 });
  });

  it("averages the three factors", () => {
    const figures = scheduleRFigures(value);
    expect(figures.formula).toBe("three_factor");
    // 40.7692 + 50 + 33.3333 = 124.1025; ÷ 3 = 41.3675.
    expect(figures.partB).toEqual({
      kind: "percent",
      totalPercent: 124.1025,
      percent: 41.3675,
    });
    expect(figures.apportioned).toBe(apportionedIncome(240_000, 41.3675));
    expect(figures.apportioned).toBe(99_282);
  });

  it("a partnership share in Part B is a gap", () => {
    const figures = scheduleRFigures({
      ...value,
      sales: { ...value.sales, partnershipEverywhere: 1_000 },
    });
    expect(figures.partB.kind).toBe("gap");
    expect(figures.apportioned).toBeUndefined();
  });

  it("no factor at all is a gap", () => {
    expect(
      partBPercent([payrollTotal(undefined), payrollTotal(undefined), payrollTotal(undefined)])
        .kind,
    ).toBe("gap");
  });
});

describe("limits", () => {
  it("the apportioned income is never more than the business income", () => {
    for (const percent of [0, 12.3456, 50, 99.9999, 100]) {
      expect(apportionedIncome(87_654, percent)).toBeLessThanOrEqual(87_654);
    }
  });

  it("a loss apportions as a loss", () => {
    expect(apportionedIncome(-40_000, 25)).toBe(-10_000);
  });

  it("prints the percentage in three and four boxes", () => {
    expect(percentBoxes(35.2)).toEqual({ whole: "035", decimals: "2000" });
    expect(percentBoxes(100)).toEqual({ whole: "100", decimals: "0000" });
    expect(percentBoxes(0.0005)).toEqual({ whole: "000", decimals: "0005" });
    expect(percentBoxes(12.3457)).toEqual({ whole: "012", decimals: "3457" });
  });
});
