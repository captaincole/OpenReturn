/* Source: 2025 Instructions for Form 4562, Part I (lines 1–13), and Publication 946 (2025), chapter 2. */

import { describe, expect, it } from "vitest";
import type { DepreciableAsset } from "../../../../src/facts/index.js";
import { form4562Figures } from "../../../../src/federal/4562/lines.js";
import {
  SECTION_179_SUMMARY_GAP,
  section179Figures,
} from "../../../../src/federal/4562/section179.js";

const asset = (overrides: Partial<DepreciableAsset>): DepreciableAsset => ({
  description: "Machinery",
  placedInService: "2025-01-06",
  cost: 10000,
  recoveryClass: "7_year",
  method: "200DB",
  convention: "HY",
  electedOutOfSpecialAllowance: true,
  ...overrides,
});

describe("Pub. 946, Dollar Limits example: $2,500,000 machinery and a $25,000 saw", () => {
  const assets = [
    asset({ cost: 2500000, section179Elected: 2475000 }),
    asset({ description: "Circular saw", cost: 25000, section179Elected: 25000 }),
  ];
  const figures = section179Figures({ assets, section179BusinessIncome: 3000000 });

  it("deducts the $2,500,000 maximum", () => {
    expect(figures.line1).toBe(2500000);
    expect(figures.line2).toBe(2525000);
    expect(figures.line4).toBe(0);
    expect(figures.line8).toBe(2500000);
    expect(figures.line12).toBe(2500000);
    expect(figures.line13).toBe(0);
  });

  it("leaves the machinery a $25,000 basis for depreciation and the saw none", () => {
    const rows = form4562Figures({ assets, section179BusinessIncome: 3000000 }).line19;
    expect(rows[0]).toMatchObject({ row: "19c", basis: 25000 });
  });
});

describe("Pub. 946, Excepted Property: an asset that must use ADS is not section 179 property", () => {
  const outsideUs = asset({ description: "Loader used abroad", cost: 60000, ads: "required" });
  const machine = asset({ cost: 20000, section179Elected: 5000 });

  it("leaves a required-ADS asset with no election out of line 2", () => {
    const figures = section179Figures({ assets: [machine, outsideUs] });
    expect(figures.line2).toBe(20000);
  });

  it("keeps an elected ADS asset (bond-financed) or an elected-ADS asset on line 2", () => {
    const bondFinanced = { ...outsideUs, section179Elected: 1000 };
    const electedAds = { ...outsideUs, ads: "elected" as const };
    expect(section179Figures({ assets: [machine, bondFinanced] }).line2).toBe(80000);
    expect(section179Figures({ assets: [machine, electedAds] }).line2).toBe(80000);
  });
});

describe("Pub. 946, Married Individuals example: separate returns, $4,000,000 and $300,000", () => {
  const assets = [asset({ cost: 4000000, section179Elected: 100000 })];
  const answers = { assets, section179BusinessIncome: 5000000, spouseSection179Cost: 300000 };

  it("reduces the $2,500,000 limit by the $300,000 over $4,000,000", () => {
    const figures = section179Figures(answers);
    expect(figures.line2).toBe(4300000);
    expect(figures.line4).toBe(300000);
  });

  it("gives each spouse 50% of $2,200,000 with no election", () => {
    expect(section179Figures(answers).line5).toBe(1100000);
  });

  it("gives 95% ($2,090,000) when both elect it", () => {
    expect(section179Figures({ ...answers, section179LimitSharePercent: 95 }).line5).toBe(2090000);
  });
});

describe("the business income limit (lines 11–13)", () => {
  const assets = [asset({ section179Elected: 8000 })];

  it("limits line 12 to line 11 and carries the rest to 2026", () => {
    const figures = section179Figures({
      assets,
      section179Carryover: 3000,
      section179BusinessIncome: 9000,
    });
    expect(figures.line9).toBe(8000);
    expect(figures.line11).toBe(9000);
    expect(figures.line12).toBe(9000);
    expect(figures.line13).toBe(2000);
  });

  it("enters a business loss as zero (the form: 'not less than zero')", () => {
    const figures = section179Figures({ assets, section179BusinessIncome: -5000 });
    expect(figures.line11).toBe(0);
    expect(figures.line12).toBe(0);
    expect(figures.line13).toBe(8000);
  });

  it("line 11 is never more than line 5", () => {
    const figures = section179Figures({ assets, section179BusinessIncome: 1e9 });
    expect(figures.line11).toBe(figures.line5);
  });

  it("waits for the business income", () => {
    const figures = section179Figures({ assets });
    expect(figures.waits).toBe(true);
    expect(figures.line12).toBeUndefined();
    expect(form4562Figures({ assets }).line22).toBeUndefined();
  });

  it("adds line 12 to line 22", () => {
    const figures = form4562Figures({ assets, section179BusinessIncome: 50000 });
    // 2,000 left at 1/7 × 2 × 0.5 is 286.
    expect(figures.line12).toBe(8000);
    expect(figures.line22).toBe(8286);
  });
});

describe("line 5 of zero (irs-4562-inst-2025::sec::line-5::b01)", () => {
  it("skips lines 6–11, enters 0 on line 12 and the 2024 carryover on line 13", () => {
    const figures = section179Figures({
      assets: [asset({ cost: 6600000, section179Elected: 1000 })],
      section179Carryover: 2500,
    });
    expect(figures.line4).toBe(2600000);
    expect(figures.line5).toBe(0);
    expect(figures.line8).toBeUndefined();
    expect(figures.line11).toBeUndefined();
    expect(figures.line12).toBe(0);
    expect(figures.line13).toBe(2500);
    expect(figures.waits).toBe(false);
  });
});

describe("Part I across activities", () => {
  it("is a Summary gap when another activity has a section 179 election or carryover", () => {
    const figures = form4562Figures({
      assets: [asset({ section179Elected: 1000 })],
      section179BusinessIncome: 50000,
      section179InOtherActivities: true,
    });
    expect(figures.gap).toBe(SECTION_179_SUMMARY_GAP);
  });

  it("does not apply without an election or a carryover", () => {
    expect(section179Figures({ assets: [asset({})] }).applies).toBe(false);
    expect(form4562Figures({ assets: [asset({})] }).line12).toBeUndefined();
  });
});
