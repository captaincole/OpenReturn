/*
 * Law audit findings 3885a-F1 to F3 and F6, F7.
 * Source: 2025 Instructions for form FTB 3885A; R&TC 17024.5(b)(9), 17201.1, 17257.2;
 * Treas. Reg. 1.168(d)-1(b)(4).
 */

import { describe, expect, it } from "vitest";
import type { ActivityDepreciation, ScopedAsset } from "../../../../../src/facts/index.js";
import { line3Rows } from "../../../../../src/state/ca/3885a/bindings.js";
import type { Form3885AFilingInfo } from "../../../../../src/state/ca/3885a/filingInfo.js";
import {
  CA_SECTION_179_GAP,
  californiaAdjustment,
  form3885AFigures,
  mustFile3885A,
} from "../../../../../src/state/ca/3885a/lines.js";

const asset = (overrides: Partial<ScopedAsset>): ScopedAsset => ({
  description: "Equipment",
  placedInService: "2025-01-15",
  cost: 10000,
  recoveryClass: "5_year",
  method: "200DB",
  convention: "HY",
  electedOutOfSpecialAllowance: true,
  ...overrides,
});

const infoOf = (depreciation: ActivityDepreciation) =>
  ({
    form3885aActivities: [
      {
        factKey: "business.shop",
        kind: "business",
        business: {},
        name: "Shop",
        depreciation,
        passive: false,
      },
    ],
    form3885aCopyIndex: 0,
  }) as unknown as Form3885AFilingInfo;

const cell = (field: string, depreciation: ActivityDepreciation) =>
  (line3Rows as Record<string, (form: never, info: Form3885AFilingInfo) => unknown>)[field](
    undefined as never,
    infoOf(depreciation),
  );

describe("3885a-F1: line 3 rows carry the activity's gap", () => {
  // A California section 179 election of $30,000 on a $40,000 asset: over the $25,000 limit, a gap.
  const depreciation = {
    assets: [asset({ cost: 40000, californiaSection179Elected: 30000 })],
  };

  it("prints the gap in columns (c) to (f), not a $10,000 basis", () => {
    expect(form3885AFigures(depreciation).gap).toBe(CA_SECTION_179_GAP);
    expect(cell("0.line.3_row1_california_basis", depreciation)).toMatchObject({
      unsupported: true,
    });
    expect(cell("0.line.3_row1_california_depreciation", depreciation)).toMatchObject({
      unsupported: true,
    });
  });

  it("still prints the description and the date", () => {
    expect(cell("0.line.3_row1_description", depreciation)).toBe("Equipment");
    expect(cell("0.line.3_row1_date_placed_in_service", depreciation)).toBe("01/15/2025");
  });
});

describe("3885a-F2: California takes no federal credit or section 179D basis reduction", () => {
  // A $100,000 15-year childcare facility with a $25,000 Form 8882 credit on its federal basis.
  const facility = asset({
    description: "Childcare facility",
    cost: 100000,
    recoveryClass: "15_year",
    method: "150DB",
    basisReduction: 25000,
  });

  it("uses $100,000 as the California basis, $5,000 of depreciation", () => {
    const figures = form3885AFigures({ assets: [facility] });
    expect(figures.line3[0]?.basis).toBe(100000);
    expect(figures.line4).toBe(5000);
    expect(figures.line7).toBe(3750);
    expect(figures.line8a).toBe(1250);
  });

  it("files for a rental home whose only difference is a Form 8908 credit", () => {
    const home = asset({
      description: "Rental home",
      cost: 200000,
      recoveryClass: "residential_rental",
      method: "SL",
      convention: "MM",
      basisReduction: 5000,
    });
    expect(mustFile3885A({ assets: [home] })).toBe(true);
  });
});

describe("3885a-F3: the mid-quarter test on California bases", () => {
  // Federal: $5,000 of $15,000 in the last quarter (33%), half-year. California: $5,000 of $7,000 (71%).
  const depreciation = {
    assets: [
      asset({ description: "Lathe", californiaBasis: 2000 }),
      asset({ description: "Drill", placedInService: "2025-11-10", cost: 5000 }),
    ],
  };

  it("takes the mid-quarter convention for California: $700 + $250", () => {
    const figures = form3885AFigures(depreciation);
    expect(figures.line3.map((row) => row.depreciation)).toEqual([700, 250]);
    expect(figures.line4).toBe(950);
    expect(figures.line7).toBe(3000);
    expect(californiaAdjustment(depreciation)).toEqual({ subtraction: 0, addition: 2050 });
  });

  it("keeps the half-year convention when the California bases pass the test", () => {
    const same = { assets: [asset({}), asset({ placedInService: "2025-11-10", cost: 5000 })] };
    expect(form3885AFigures(same).line4).toBe(3000);
  });
});
