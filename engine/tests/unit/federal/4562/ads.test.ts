/* Source: 2025 Instructions for Form 4562, Part II (lines 15–16), Part III Section C (lines 20a–20e) and Part IV (lines 22–23b). */

import { describe, expect, it } from "vitest";
import type { DepreciableAsset } from "../../../../src/facts/index.js";
import {
  federalAssetFigures,
  firstYearRate,
  recoveryYearsOf,
} from "../../../../src/federal/4562/assets.js";
import {
  activityDepreciation,
  awaitsAnswers,
  form4562Figures,
} from "../../../../src/federal/4562/lines.js";

const asset = (overrides: Partial<DepreciableAsset>): DepreciableAsset => ({
  description: "Equipment",
  placedInService: "2025-03-10",
  cost: 12000,
  recoveryClass: "7_year",
  method: "SL",
  convention: "HY",
  ads: "required",
  adsRecoveryPeriod: 10,
  ...overrides,
});

describe("the ADS recovery period (section-c::b03)", () => {
  it.each([
    ["class life (20a)", asset({}), 10],
    ["no class life (20b)", asset({ adsRecoveryPeriod: "no_class_life" }), 12],
    [
      "residential rental (20c)",
      asset({ recoveryClass: "residential_rental", convention: "MM" }),
      30,
    ],
    [
      "nonresidential real (20d)",
      asset({ recoveryClass: "nonresidential_real", convention: "MM" }),
      40,
    ],
    ["water utility (20e)", asset({ recoveryClass: "25_year" }), 50],
    ["railroad grading (20e)", asset({ recoveryClass: "50_year", convention: "MM" }), 50],
  ])("%s", (_, input, years) => {
    expect(recoveryYearsOf(input)).toBe(years);
  });

  it("waits for a personal asset's period", () => {
    const waiting = asset({ adsRecoveryPeriod: undefined });
    expect(recoveryYearsOf(waiting)).toBeUndefined();
    expect(federalAssetFigures(waiting).depreciation).toBeUndefined();
    expect(form4562Figures({ assets: [waiting] }).line22).toBeUndefined();
    expect(awaitsAnswers({ assets: [waiting] })).toBe(true);
    expect(activityDepreciation(undefined, { assets: [waiting] })).toEqual({ kind: "waits" });
  });
});

describe("column (g): straight line over the ADS period with the convention (section-c::b04)", () => {
  it("is 1/10 × 1/2 for a 10-year class life, half-year", () => {
    expect(firstYearRate(asset({}))).toBeCloseTo(0.05, 10);
    expect(federalAssetFigures(asset({})).depreciation).toBe(600);
  });

  it("is 1/40 × 9.5/12 for nonresidential real property placed in service in March", () => {
    const building = asset({
      recoveryClass: "nonresidential_real",
      convention: "MM",
      cost: 480000,
    });
    expect(federalAssetFigures(building).depreciation).toBe(9500);
  });

  it("decision 4562-1: water utility property on line 20e keeps the half-year convention", () => {
    const water = asset({ recoveryClass: "25_year", cost: 100000 });
    expect(federalAssetFigures(water).depreciation).toBe(1000);
    const grading = asset({ recoveryClass: "50_year", convention: "MM", cost: 100000 });
    expect(federalAssetFigures(grading).depreciation).toBe(1583);
  });

  it("is a gap for a declining balance method", () => {
    expect(form4562Figures({ assets: [asset({ method: "200DB" })] }).gap).toContain(
      "straight line",
    );
  });
});

describe("the special allowance under ADS (line-14::b09)", () => {
  it("is none for property required to use ADS", () => {
    expect(federalAssetFigures(asset({})).specialAllowance).toBe(0);
  });

  it("applies to property for which ADS was elected", () => {
    const elected = asset({ ads: "elected", placedInService: "2025-01-10" });
    expect(federalAssetFigures(elected).specialAllowance).toBe(4800);
  });
});

describe("the rows of line 20", () => {
  const assets = [
    asset({}),
    asset({ description: "Sign", adsRecoveryPeriod: "no_class_life", cost: 2400 }),
    asset({
      description: "Duplex",
      recoveryClass: "residential_rental",
      convention: "MM",
      cost: 300000,
      placedInService: "2025-04-01",
    }),
  ];
  const figures = form4562Figures({ assets });

  it("puts each asset on its row, with lines 19 and 20 in column (g) of line 22", () => {
    expect(figures.line19.map((row) => [row.row, row.basis, row.deduction])).toEqual([
      ["20a", 12000, 600],
      ["20b", 2400, 100],
      ["20c", 300000, 7083],
    ]);
    expect(figures.line22).toBe(7783);
  });
});

describe("lines 15, 16, 23a and 23b", () => {
  it("adds lines 15 and 16 to line 22", () => {
    const figures = form4562Figures({
      assets: [asset({})],
      section168f1Depreciation: 1500,
      otherDepreciation: 250.4,
    });
    expect(figures.line15).toBe(1500);
    expect(figures.line16).toBe(250);
    expect(figures.line22).toBe(600 + 1500 + 250);
  });

  it("takes lines 15–17 directly when no Form 4562 is required", () => {
    expect(activityDepreciation(undefined, { priorYearMacrs: 100, otherDepreciation: 50 })).toEqual(
      { kind: "amount", amount: 150 },
    );
  });

  it("adds the section 263A costs of the Part III assets placed in service in 2025", () => {
    const figures = form4562Figures({
      assets: [
        asset({ section263aInterest: 700, section263aOther: 300 }),
        asset({ section263aInterest: 50 }),
      ],
    });
    expect(figures.line23a).toBe(750);
    expect(figures.line23b).toBe(300);
    expect(form4562Figures({ assets: [asset({})] }).line23a).toBeUndefined();
  });
});

describe("no new answers, nothing changes", () => {
  it("a GDS asset with no ADS answer keeps line 19", () => {
    const gds = asset({ ads: undefined, adsRecoveryPeriod: undefined, method: "200DB" });
    expect(recoveryYearsOf(gds)).toBe(7);
    expect(
      form4562Figures({ assets: [{ ...gds, electedOutOfSpecialAllowance: true }] }).line19,
    ).toEqual([expect.objectContaining({ row: "19c", basis: 12000, deduction: 1714 })]);
  });

  it("an activity with only older amounts files no form and waits for nothing", () => {
    expect(awaitsAnswers({ priorYearMacrs: 500 })).toBe(false);
  });
});
