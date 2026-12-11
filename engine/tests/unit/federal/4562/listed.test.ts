/* Source: 2025 Instructions for Form 4562, Part V (lines 24a–41), and Publication 946 (2025), chapter 5 and Appendix A. */

import { describe, expect, it } from "vitest";
import type { ActivityDepreciation, DepreciableAsset } from "../../../../src/facts/index.js";
import { form4562Figures } from "../../../../src/federal/4562/lines.js";
import { listedFigures } from "../../../../src/federal/4562/listed.js";
import { tableRate } from "../../../../src/federal/4562/macrsTables.js";
import { partVFigures } from "../../../../src/federal/4562/partV.js";
import { vehicleLimitIn2025 } from "../../../../src/federal/4562/vehicleLimits.js";

const car = (overrides: Partial<DepreciableAsset>): DepreciableAsset => ({
  description: "Sedan",
  placedInService: "2025-04-15",
  cost: 14500,
  recoveryClass: "5_year",
  method: "200DB",
  convention: "HY",
  listedProperty: true,
  listedPropertyType: "passenger_automobile",
  electedOutOfSpecialAllowance: true,
  ...overrides,
});

describe("Pub. 946 example: a $14,500 car placed in service April 15, 2025", () => {
  it("deducts $2,900 (20% of $14,500), under the $12,200 limit", () => {
    const row = listedFigures(car({}));
    expect(row.line).toBe("26");
    expect(row.basis).toBe(14500);
    expect(row.depreciation).toBe(2900);
  });
});

describe("the limits for passenger automobiles (lines-26-and-27::b09)", () => {
  it("is $7,320 for a car used 60% with no special allowance ($12,200 × 60%)", () => {
    const row = listedFigures(car({ cost: 100000, businessUsePercent: 60 }));
    expect(row.basis).toBe(60000);
    expect(row.depreciation).toBe(7320);
  });

  it("is $20,200 with the special allowance, taken by section 179 first, then the allowance", () => {
    const row = listedFigures(
      car({
        cost: 50000,
        electedOutOfSpecialAllowance: false,
        placedInService: "2025-03-01",
        acquiredAfterJanuary19: true,
        elected40PercentAllowance: true,
        section179Elected: 5000,
      }),
    );
    // 179: 5,000; allowance 40% × 45,000 = 18,000, cut to 15,200; nothing is left for column (h).
    expect(row.section179).toBe(5000);
    expect(row.specialAllowance).toBe(15200);
    expect(row.depreciation).toBe(0);
    expect(row.basis).toBe(27000);
  });

  it("never lets columns (h), (i) and line 25 pass the limit", () => {
    for (const cost of [20000, 40000, 80000]) {
      const row = listedFigures(car({ cost, businessUsePercent: 75 }));
      expect(
        (row.depreciation ?? 0) + row.section179 + (row.specialAllowance ?? 0),
      ).toBeLessThanOrEqual(12200 * 0.75);
    }
  });

  it("has no limit for a vehicle that is not a passenger automobile", () => {
    const row = listedFigures(car({ cost: 100000, listedPropertyType: "other_vehicle" }));
    expect(row.depreciation).toBe(20000);
  });

  it.each([
    [2025, false, 12200],
    [2025, true, 20200],
    [2024, false, 19800],
    [2023, false, 11700],
    [2022, false, 6460],
    [2021, false, 5860],
    [2020, false, 5760],
    [2018, false, 5760],
  ])("Table 2: placed in service %i, special allowance %s, limit %i", (year, allowance, limit) => {
    expect(vehicleLimitIn2025(year, false, allowance)).toBe(limit);
  });

  it("Tables 3 and 4: an automobile or a truck placed in service before 2018", () => {
    expect(vehicleLimitIn2025(2015, false, false)).toBe(1875);
    expect(vehicleLimitIn2025(2009, false, false)).toBe(1775);
    expect(vehicleLimitIn2025(2016, true, false)).toBe(2075);
    expect(vehicleLimitIn2025(2009, true, false)).toBe(1775);
    expect(vehicleLimitIn2025(2003, false, false)).toBeUndefined();
  });
});

describe("line 27: 50% or less in a qualified business use", () => {
  it("is straight line over the 5-year ADS period, half-year", () => {
    const row = listedFigures(car({ cost: 30000, businessUsePercent: 40 }));
    expect(row.line).toBe("27");
    expect(row.basis).toBe(12000);
    expect(row.methodConvention).toBe("HY");
    expect(row.depreciation).toBe(1200);
  });

  it("counts investment use out of the qualified business use (lines-26-and-27::b01)", () => {
    const row = listedFigures(
      car({ cost: 30000, businessUsePercent: 70, investmentUsePercent: 25 }),
    );
    expect(row.line).toBe("27");
    expect(row.basis).toBe(21000);
  });

  it("takes no section 179 deduction", () => {
    const row = listedFigures(car({ businessUsePercent: 40, section179Elected: 1000 }));
    expect(row.gap).toContain("does not qualify");
  });

  it("waits for the ADS period of listed property that is not a vehicle", () => {
    const camera = car({ listedPropertyType: "other", businessUsePercent: 40 });
    expect(listedFigures(camera).waits).toBe(true);
    expect(listedFigures({ ...camera, adsRecoveryPeriod: 5 }).depreciation).toBe(580);
  });
});

describe("listed property placed in service before 2025 (Pub. 946 Appendix A)", () => {
  it.each([
    ["A-1 5-year, year 3", "200DB", "HY", 6, 5, 3, 0.192],
    ["A-5 7-year, year 2 (4th quarter)", "200DB", "MQ", 11, 7, 2, 0.2755],
    ["A-8 5-year straight line, year 5", "SL", "HY", 9, 5, 5, 0.2],
    ["A-10 5-year straight line, year 6 (2nd quarter)", "SL", "MQ", 5, 5, 6, 0.075],
  ] as const)("%s", (_, method, convention, month, years, year, rate) => {
    const found = tableRate(method, convention, month, years, year);
    expect(found.kind).toBe("rate");
    expect(found.kind === "rate" ? found.rate : undefined).toBeCloseTo(rate, 10);
  });

  it("is past the recovery period after the table's last year", () => {
    expect(tableRate("200DB", "HY", 6, 5, 7)).toEqual({ kind: "after_recovery" });
  });

  it("does not copy the 150% declining balance tables", () => {
    expect(tableRate("150DB", "HY", 6, 5, 2)).toEqual({ kind: "not_copied" });
  });

  const truck = car({
    description: "Pickup",
    placedInService: "2023-06-01",
    cost: 40000,
    businessUsePercent: 85,
    listedPropertyType: "truck_or_van",
    priorSpecialAllowance: 0,
    priorDepreciation: 17680,
  });

  it("multiplies column (e) by the table rate of its recovery year", () => {
    const row = listedFigures(truck);
    expect(row.basis).toBe(34000);
    expect(row.depreciation).toBe(6528);
    expect(row.section179).toBe(0);
  });

  it("enters the unrecovered basis after the recovery period, within the limit", () => {
    const old = { ...truck, placedInService: "2018-05-01", priorDepreciation: 33000 };
    expect(listedFigures(old).depreciation).toBe(1000);
    const more = { ...old, priorDepreciation: 20000 };
    expect(listedFigures(more).depreciation).toBe(4896);
  });

  it("waits for what it took before 2025", () => {
    expect(listedFigures({ ...truck, priorDepreciation: undefined }).waits).toBe(true);
    expect(listedFigures({ ...truck, priorSpecialAllowance: undefined }).waits).toBe(true);
  });

  it("is a gap when its use fell to 50% or less from more (Form 4797 recapture)", () => {
    const fell = { ...truck, businessUsePercent: 40, qualifiedUseOver50InEarlierYear: true };
    expect(listedFigures(fell).gap).toContain("Form 4797");
  });
});

describe("Part V totals and Sections A to C", () => {
  const van = car({
    description: "Van",
    cost: 30000,
    listedPropertyType: "truck_or_van",
    providedToEmployees: true,
  });
  const sedan = car({
    vehicleUse: {
      businessMiles: 9000,
      commutingMiles: 0,
      personalMiles: 1000,
      availableOffDuty: true,
      usedByOwnerOrRelated: true,
      anotherVehicleAvailable: false,
    },
  });
  const camera = car({
    description: "Camera",
    listedPropertyType: "other",
    businessUsePercent: 40,
    adsRecoveryPeriod: 5,
  });
  const answers: ActivityDepreciation = {
    assets: [camera, van, sedan],
    listedPropertyEvidence: true,
    listedPropertyEvidenceWritten: true,
  };

  it("lists vehicles first, and line 28 adds column (h) and line 25", () => {
    const figures = partVFigures(answers);
    expect(figures.rows26.map((row) => row.asset.description)).toEqual(["Van", "Sedan"]);
    expect(figures.line28).toBe(6000 + 2900 + 580);
    expect(form4562Figures(answers).line21).toBe(figures.line28);
    expect(form4562Figures(answers).line22).toBe(figures.line28);
  });

  it("asks Section C for a vehicle provided to employees, and a Yes excuses it from Section B", () => {
    expect(partVFigures(answers).missingAnswers).toEqual(["lines 37–41", "lines 30–36"]);
    const excused = partVFigures({
      ...answers,
      employerVehicleAnswers: {
        writtenPolicyNoPersonalUse: true,
        writtenPolicyCommutingOnly: false,
        allUseTreatedAsPersonal: false,
        moreThanFiveVehiclesWithRecords: false,
        qualifiedDemonstrationUse: false,
      },
    });
    expect(excused.vehicles.map((row) => row.asset.description)).toEqual(["Sedan"]);
    expect(excused.missingAnswers).toEqual([]);
  });

  it("asks line 24a, and line 24b only after a Yes", () => {
    const noAnswers = partVFigures({ assets: [sedan] });
    expect(noAnswers.missingAnswers).toEqual(["line 24a"]);
    expect(partVFigures({ assets: [sedan], listedPropertyEvidence: false }).missingAnswers).toEqual(
      [],
    );
    expect(partVFigures({ assets: [sedan], listedPropertyEvidence: true }).missingAnswers).toEqual([
      "line 24b",
    ]);
  });

  it("is empty with no listed property", () => {
    const figures = partVFigures({ priorYearMacrs: 100 });
    expect(figures.line28).toBeUndefined();
    expect(figures.missingAnswers).toEqual([]);
    expect(form4562Figures({ priorYearMacrs: 100 }).line21).toBeUndefined();
  });

  it("is a gap for an SUV over 6,000 pounds with more than $31,300 of section 179", () => {
    const suv = car({ listedPropertyType: "heavy_suv", cost: 80000, section179Elected: 40000 });
    expect(listedFigures(suv).gap).toContain("$31,300");
  });

  it("8936-F15: firstYearRow subtracts creditBasisReduction on both line 26 and line 27", () => {
    const suv = {
      ...car({ listedPropertyType: "heavy_suv", cost: 50000 }),
      creditBasisReduction: 7500,
    };
    const row26 = listedFigures(suv);
    expect(row26.line).toBe("26");
    expect(row26.basis).toBe(42500);
    expect(row26.depreciation).toBe(8500);

    // Line 27 (<= 50% business use): 40% of $50,000 = $20,000 less $3,000 credit = $17,000; 10% ADS HY = $1,700.
    const mixed = {
      ...car({
        listedPropertyType: "heavy_suv",
        cost: 50000,
        businessUsePercent: 40,
        adsRecoveryPeriod: 5,
      }),
      creditBasisReduction: 3000,
    };
    const row27 = listedFigures(mixed);
    expect(row27.line).toBe("27");
    expect(row27.basis).toBe(17000);
    expect(row27.depreciation).toBe(1700);
  });
});

describe("4562-F18 re-check (10 December): listed property gone in its first year", () => {
  it("a $40,000 truck disposed of in 2025 has no column (h) and adds nothing to line 21 (Reg. 1.168(d)-1(b)(3)(ii))", () => {
    const truck = car({
      description: "Truck",
      cost: 40000,
      listedPropertyType: "other_vehicle",
      sameYearExit: "disposed",
    });
    expect(listedFigures(truck).depreciation).toBe(0);
    // The same truck still in use deducts $8,000 (20% of $40,000).
    expect(listedFigures({ ...truck, sameYearExit: undefined }).depreciation).toBe(8000);
    expect(form4562Figures({ assets: [truck] }).line22 ?? 0).toBe(0);
  });
});
