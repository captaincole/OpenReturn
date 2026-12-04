/*
 * Which assets are section 179 property (law audit 4562-F3, F4, F5) and which
 * are qualified property for the special allowance (4562-F14). Source: 2025
 * Instructions for Form 4562 (Part I, line 2, line 14), section 179(d) and (e),
 * section 168(k)(2), Regulations sections 1.179-1(d) and 1.168(k)-2(b)(3).
 */

import { describe, expect, it } from "vitest";
import type { DepreciableAsset, ScopedDepreciation } from "../../../../src/facts/index.js";
import { federalAssetFigures } from "../../../../src/federal/4562/assets.js";
import { form4562Figures } from "../../../../src/federal/4562/lines.js";
import { listedFigures } from "../../../../src/federal/4562/listed.js";
import { partVFigures } from "../../../../src/federal/4562/partV.js";
import {
  section179Applies,
  section179Figures,
  section179PropertyCost,
} from "../../../../src/federal/4562/section179.js";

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

/* A roof added to a store building in service since 2010 (section 179(e)(2)(A)). */
const roof = (overrides: Partial<DepreciableAsset>): DepreciableAsset => ({
  description: "Store roof",
  placedInService: "2025-03-03",
  cost: 100000,
  recoveryClass: "nonresidential_real",
  method: "SL",
  convention: "MM",
  section179Elected: 100000,
  qualifiedRealProperty: true,
  ...overrides,
});

describe("4562-F3: qualified real property elected as section 179 property", () => {
  it("counts a $100,000 roof on lines 1, 2, 5, 9 and 12", () => {
    const figures = section179Figures({ assets: [roof({})], section179BusinessIncome: 500000 });
    expect(figures.line2).toBe(100000);
    expect(figures.line1).toBe(100000);
    expect(figures.line5).toBe(100000);
    expect(figures.line9).toBe(100000);
    expect(figures.line12).toBe(100000);
  });

  it("with $4,000,000 of equipment, line 2 is $4,100,000 and line 5 $2,400,000", () => {
    const assets = [
      equipment({ cost: 4000000, section179Elected: 1000000, electedOutOfSpecialAllowance: true }),
      roof({}),
    ];
    const figures = section179Figures({ assets, section179BusinessIncome: 5000000 });
    expect(figures.line2).toBe(4100000);
    expect(figures.line4).toBe(100000);
    expect(figures.line5).toBe(2400000);
  });

  it("leaves the roof's basis for depreciation at zero after the election", () => {
    const figures = form4562Figures({ assets: [roof({})], section179BusinessIncome: 500000 });
    expect(figures.line12).toBe(100000);
    expect(figures.line22).toBe(100000);
  });

  it("does not expense a building that is not qualified real property", () => {
    const building = roof({ description: "Warehouse", qualifiedRealProperty: false });
    expect(section179PropertyCost({ assets: [building] })).toBe(0);
    expect(section179Applies({ assets: [building] })).toBe(false);
  });

  it("waits for the qualified real property answer", () => {
    const figures = form4562Figures({
      assets: [roof({ qualifiedRealProperty: undefined })],
      section179BusinessIncome: 500000,
    });
    expect(figures.waits).toBe(true);
    expect(figures.line22).toBeUndefined();
  });
});

describe("4562-F4: a rental's property", () => {
  const appliances = equipment({ description: "Appliances", section179Elected: 10000 });

  it("held for investment (section 212) is not section 179 property", () => {
    const rental: ScopedDepreciation = {
      assets: [equipment({ description: "Appliances", cost: 100000 })],
      rental: { tradeOrBusiness: false },
    };
    expect(section179PropertyCost(rental)).toBe(0);
  });

  it("an election on a section 212 rental leaves the 100% special allowance", () => {
    const rental: ScopedDepreciation = {
      assets: [appliances],
      rental: { tradeOrBusiness: false },
    };
    expect(section179Applies(rental)).toBe(false);
    const figures = form4562Figures(rental);
    expect(figures.line14).toBe(10000);
    expect(figures.line12).toBeUndefined();
    expect(figures.line22).toBe(10000);
  });

  it("a noncorporate lessor without the section 179(d)(5) exception gets no deduction", () => {
    const rental: ScopedDepreciation = {
      assets: [appliances],
      rental: { tradeOrBusiness: true },
      lessorSection179Exception: false,
      section179BusinessIncome: 50000,
    };
    expect(section179Applies(rental)).toBe(false);
    expect(form4562Figures(rental).line14).toBe(10000);
  });

  it("a rental trade or business that meets the exception deducts it", () => {
    const rental: ScopedDepreciation = {
      assets: [appliances],
      rental: { tradeOrBusiness: true },
      lessorSection179Exception: true,
      section179BusinessIncome: 50000,
    };
    const figures = form4562Figures(rental);
    expect(figures.line12).toBe(10000);
    expect(figures.line14).toBeUndefined();
  });

  it("an electing rental waits for the trade or business and exception answers", () => {
    const rental: ScopedDepreciation = {
      assets: [appliances],
      rental: { tradeOrBusiness: undefined },
      section179BusinessIncome: 50000,
    };
    expect(form4562Figures(rental).waits).toBe(true);
  });
});

describe("4562-F5: more than 50% business use, and no more than the business cost", () => {
  it("an asset used 50% is not section 179 property; line 14 takes its $5,000", () => {
    const half = equipment({
      placedInService: "2025-02-01",
      businessUsePercent: 50,
      section179Elected: 5000,
    });
    expect(section179PropertyCost({ assets: [half] })).toBe(0);
    expect(section179Applies({ assets: [half] })).toBe(false);
    expect(form4562Figures({ assets: [half] }).line14).toBe(5000);
  });

  it("an election above the $8,000 business cost expenses $8,000 and leaves no negative basis", () => {
    const over = equipment({
      businessUsePercent: 80,
      section179Elected: 10000,
      electedOutOfSpecialAllowance: true,
    });
    const figures = form4562Figures({ assets: [over], section179BusinessIncome: 50000 });
    expect(figures.section179.line8).toBe(8000);
    expect(figures.line12).toBe(8000);
    expect(figures.line19.every((row) => (row.deduction ?? 0) >= 0)).toBe(true);
    expect(figures.line22).toBe(8000);
  });
});

describe("an earlier year's election", () => {
  it("stays in the basis of listed property placed in service before 2025", () => {
    const truck = equipment({
      description: "Truck",
      placedInService: "2023-06-01",
      cost: 40000,
      section179Elected: 5000,
      listedProperty: true,
      listedPropertyType: "truck_or_van",
      priorSpecialAllowance: 0,
      priorDepreciation: 7000,
    });
    const row = partVFigures({ assets: [truck] }).rows26[0];
    expect(row?.basis).toBe(listedFigures(truck).basis);
    expect(row?.basis).toBe(35000);
  });
});

describe("4562-F14: used property and the special allowance", () => {
  it("used property from a related party takes no special allowance: line 19 is $2,000", () => {
    const used = equipment({ usedAcquisition: "not_qualifying" });
    const figures = federalAssetFigures(used);
    expect(figures.specialAllowance).toBe(0);
    expect(figures.depreciation).toBe(2000);
  });

  it("used property bought from an unrelated seller qualifies", () => {
    expect(federalAssetFigures(equipment({ usedAcquisition: "qualifying" })).specialAllowance).toBe(
      10000,
    );
  });

  it("new property qualifies", () => {
    expect(federalAssetFigures(equipment({})).specialAllowance).toBe(10000);
  });
});
