/*
 * Line 14, the special depreciation allowance, and the elections made for a
 * class or the year (law audit 4562-F15, F16, F17, F18, F21, F32). Source:
 * 2025 Instructions for Form 4562, line 14 and "Qualified Production
 * Property"; section 168(b)(5), (k)(7), (k)(9), (k)(10) and (n);
 * Regulations sections 1.168(d)-1(b)(3) and 1.168(i)-4(c).
 */

import { describe, expect, it } from "vitest";
import type {
  ActivityDepreciation,
  DepreciableAsset,
  ScopedDepreciation,
} from "../../../../src/facts/index.js";
import { classElectionsOf } from "../../../../src/federal/4562/classElections.js";
import { awaitsAnswers, form4562Figures } from "../../../../src/federal/4562/lines.js";

/* A $10,000 piece of 5-year equipment placed in service in March 2025, bought after January 19. */
const equipment = (overrides: Partial<DepreciableAsset>): DepreciableAsset => ({
  description: "Equipment",
  placedInService: "2025-03-03",
  cost: 10000,
  recoveryClass: "5_year",
  method: "200DB",
  convention: "HY",
  acquiredAfterJanuary19: true,
  ...overrides,
});

const deduction = (figures: ReturnType<typeof form4562Figures>, row: string) =>
  figures.line19.find((entry) => entry.row === row)?.deduction;

describe("4562-F15: the 40% election is made for the tax year", () => {
  const assets = [
    equipment({ description: "A", elected40PercentAllowance: true }),
    equipment({ description: "B" }),
  ];

  it("takes 40% on both assets: $8,000 on line 14 and $10,400 in all, not $15,200", () => {
    const figures = form4562Figures({ assets });
    expect(figures.line14).toBe(8000);
    // Each: $4,000 allowance and 20% of the $6,000 left.
    expect(deduction(figures, "19b")).toBe(2400);
    expect(figures.line22).toBe(10400);
  });

  it("covers another activity of the return", () => {
    const elections = classElectionsOf([{ assets: [assets[0]] }, { assets: [assets[1]] }]);
    const other: ScopedDepreciation = { assets: [assets[1]], classElections: elections };
    expect(form4562Figures(other).line14).toBe(4000);
  });

  it("covers the return's Form 2106 vehicle election", () => {
    const elections = classElectionsOf([{ assets: [assets[1]] }], {
      electedOutFiveYear: false,
      elected40Percent: true,
    });
    expect(form4562Figures({ assets: [assets[1]], classElections: elections }).line14).toBe(4000);
  });
});

describe("4562-F21: the election out is made for a class", () => {
  const assets = [
    equipment({ description: "A", electedOutOfSpecialAllowance: true }),
    equipment({ description: "B", electedOutOfSpecialAllowance: false }),
  ];

  it("takes no allowance on the class: $4,000 in all, not $12,000", () => {
    const figures = form4562Figures({ assets });
    expect(figures.line14).toBeUndefined();
    expect(deduction(figures, "19b")).toBe(4000);
    expect(figures.line22).toBe(4000);
  });

  it("leaves another class alone", () => {
    const seven = equipment({ description: "C", recoveryClass: "7_year" });
    const figures = form4562Figures({ assets: [...assets, seven] });
    expect(figures.line14).toBe(10000);
  });

  it("covers the 5-year class when a Form 2106 vehicle elects out", () => {
    const elections = classElectionsOf([{ assets: [assets[1]] }], {
      electedOutFiveYear: true,
      elected40Percent: false,
    });
    expect(
      form4562Figures({ assets: [assets[1]], classElections: elections }).line14,
    ).toBeUndefined();
  });
});

describe("4562-F16: 60% for long production period property and certain aircraft", () => {
  const aircraft = equipment({
    description: "Aircraft",
    cost: 1000000,
    acquiredAfterJanuary19: false,
    longProductionPeriodOrAircraft: true,
  });

  it("acquired in December 2024: line 14 $600,000 and line 19b $80,000", () => {
    const figures = form4562Figures({ assets: [aircraft] });
    expect(figures.line14).toBe(600000);
    expect(deduction(figures, "19b")).toBe(80000);
    expect(figures.line22).toBe(680000);
  });

  it("acquired after January 19 with the year's election: 60% too", () => {
    const elected = { ...aircraft, acquiredAfterJanuary19: true, elected40PercentAllowance: true };
    expect(form4562Figures({ assets: [elected] }).line14).toBe(600000);
  });
});

describe("4562-F17: qualified production property (section 168(n))", () => {
  const plant = (overrides: Partial<DepreciableAsset>) =>
    equipment({
      description: "Plant",
      placedInService: "2025-08-04",
      cost: 1000000,
      recoveryClass: "nonresidential_real",
      method: "SL",
      convention: "MM",
      acquiredAfterJanuary19: undefined,
      qualifiedProductionPropertyBasis: 1000000,
      ...overrides,
    });

  it("designated in full: line 14 $1,000,000 and nothing left for line 19j", () => {
    const figures = form4562Figures({ assets: [plant({})] });
    expect(figures.line14).toBe(1000000);
    expect(deduction(figures, "19j")).toBe(0);
    expect(figures.line22).toBe(1000000);
  });

  it("designated in part: the rest is depreciated over 39 years", () => {
    const figures = form4562Figures({
      assets: [plant({ qualifiedProductionPropertyBasis: 400000 })],
    });
    expect(figures.line14).toBe(400000);
    // $600,000 / 39 × 4.5 / 12 = $5,769.
    expect(deduction(figures, "19j")).toBe(5769);
  });

  it("placed in service before July 5, 2025: not eligible", () => {
    const figures = form4562Figures({ assets: [plant({ placedInService: "2025-06-02" })] });
    expect(figures.line14).toBeUndefined();
  });
});

describe("4562-F18: property that does not take the special allowance", () => {
  it("sold in the year placed in service: no allowance and no depreciation", () => {
    const figures = form4562Figures({
      assets: [equipment({ placedInService: "2025-02-10", sameYearExit: "disposed" })],
    });
    expect(figures.line14).toBeUndefined();
    expect(figures.line19).toEqual([]);
    expect(figures.line22).toBeUndefined();
  });

  it("converted to personal use in the year placed in service: the same", () => {
    const figures = form4562Figures({
      assets: [equipment({ sameYearExit: "converted_to_personal_use" })],
    });
    expect(figures.line14).toBeUndefined();
    expect(figures.line22).toBeUndefined();
  });

  it("left out of the mid-quarter test (Regulations section 1.168(d)-1(b)(3)(i))", () => {
    const early = equipment({ description: "Early", cost: 10000 });
    const sold = equipment({
      description: "Sold",
      placedInService: "2025-11-03",
      cost: 50000,
      sameYearExit: "disposed",
    });
    const figures = form4562Figures({ assets: [early, sold] });
    expect(figures.gap).toBeUndefined();
    expect(figures.line22).toBe(10000);
  });

  it("a business of section 168(k)(9): no allowance, MACRS on the full basis", () => {
    const depreciation: ActivityDepreciation = {
      assets: [equipment({})],
      section168k9Business: true,
    };
    const figures = form4562Figures(depreciation);
    expect(figures.line14).toBeUndefined();
    expect(figures.line22).toBe(2000);
  });
});

describe("4562-F32: a method election covers the class", () => {
  const assets = [
    equipment({ description: "A", cost: 100000, electedOutOfSpecialAllowance: true }),
    equipment({ description: "B", cost: 100000, method: "150DB" }),
  ];

  it("two methods in the 5-year class: line 22 waits and the activity is asked again", () => {
    const figures = form4562Figures({ assets });
    expect(figures.waits).toBe(true);
    expect(figures.line22).toBeUndefined();
    expect(awaitsAnswers({ assets })).toBe(true);
  });

  it("ADS assets of the class do not conflict", () => {
    const ads = equipment({ description: "C", method: "SL", ads: "elected", adsRecoveryPeriod: 9 });
    const figures = form4562Figures({ assets: [assets[0], ads] });
    expect(figures.waits).toBe(false);
  });
});
