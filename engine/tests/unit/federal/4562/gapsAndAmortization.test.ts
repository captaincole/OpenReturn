/*
 * Lines that carry a gap from Part V or from an asset (law audit 4562-F6,
 * F31) and Part VI amortization of costs of other years (4562-F36, F37).
 * Source: 2025 Form 4562 and its instructions, lines 7, 8, 19, 42 and 43.
 */

import { describe, expect, it } from "vitest";
import type {
  ActivityDepreciation,
  AmortizedCost,
  DepreciableAsset,
} from "../../../../src/facts/index.js";
import type { Form4562FilingInfo } from "../../../../src/federal/4562/filingInfo.js";
import {
  activityDepreciation,
  form4562Figures,
  line44,
  mustFile4562,
} from "../../../../src/federal/4562/lines.js";
import { line19Bindings, line42Bindings } from "../../../../src/federal/4562/rows.js";
import { section179Figures } from "../../../../src/federal/4562/section179.js";

const equipment = (overrides: Partial<DepreciableAsset>): DepreciableAsset => ({
  description: "Equipment",
  placedInService: "2025-03-03",
  cost: 20000,
  recoveryClass: "5_year",
  method: "200DB",
  convention: "HY",
  acquiredAfterJanuary19: true,
  ...overrides,
});

/* One activity's Form 4562, for a binding. */
const infoOf = (depreciation: ActivityDepreciation) =>
  ({
    form4562Activities: [
      { factKey: "business.shop", kind: "business", business: {}, name: "Shop", depreciation },
    ],
    form4562CopyIndex: 0,
  }) as unknown as Form4562FilingInfo;

const cell = (
  bindings: Record<string, unknown>,
  field: string,
  depreciation: ActivityDepreciation,
) =>
  (bindings[field] as (form: never, info: Form4562FilingInfo) => unknown)(
    undefined as never,
    infoOf(depreciation),
  );

describe("4562-F6: lines 7 to 13 when Part V cannot figure line 29", () => {
  // A passenger automobile with $15,000 of section 179, over its $12,200 first-year limit: a Part V gap.
  const car = equipment({
    description: "Sedan",
    cost: 40000,
    listedProperty: true,
    listedPropertyType: "passenger_automobile",
    electedOutOfSpecialAllowance: true,
    section179Elected: 15000,
  });
  const depreciation = {
    assets: [equipment({ section179Elected: 20000 }), car],
    section179BusinessIncome: 500000,
  };

  it("names the gap for lines 7, 8, 9, 12 and 13 instead of $35,000", () => {
    const figures = section179Figures(depreciation);
    expect(figures.line7Gap).toBeDefined();
    expect(figures.gap).toBeUndefined();
  });

  it("the activity's line 12, and so its schedule's depreciation, is a gap", () => {
    expect(activityDepreciation(undefined, depreciation).kind).toBe("gap");
  });
});

describe("4562-F31: lines 19a to 20e carry an asset's or the convention's gap", () => {
  // $100,000 placed in service in November with no other property: mid-quarter applies, HY is stated.
  const late = equipment({
    cost: 100000,
    placedInService: "2025-11-03",
    electedOutOfSpecialAllowance: true,
  });

  it("line 19b is a gap, not HY and $20,000", () => {
    const depreciation = { assets: [late] };
    expect(form4562Figures(depreciation).rowsGap).toBeDefined();
    const bindings = line19Bindings() as Record<string, unknown>;
    for (const field of ["0.line.19b_deduction", "0.line.19b_convention", "0.line.19b_basis"]) {
      expect(cell(bindings, field, depreciation)).toMatchObject({ unsupported: true });
    }
  });

  it("an asset of another year makes the real property rows gaps too", () => {
    const building = equipment({
      recoveryClass: "nonresidential_real",
      method: "SL",
      convention: "MM",
    });
    const depreciation = {
      assets: [building, equipment({ description: "Old", placedInService: "2024-05-01" })],
    };
    const bindings = line19Bindings() as Record<string, unknown>;
    expect(cell(bindings, "0.line.19j_row1_deduction", depreciation)).toMatchObject({
      unsupported: true,
    });
  });
});

/* An $18,000 section 197 intangible amortized over 180 months. */
const intangible = (beginsOn: string): AmortizedCost => ({
  description: "Customer list",
  beginsOn,
  amount: 18000,
  codeSection: "197",
  periodMonths: 180,
});

describe("4562-F36: a listed cost whose period began in another year", () => {
  it("began July 2024: a full $1,200 on line 43 and line 44, not $600 on line 42", () => {
    const depreciation = { amortizedCosts: [intangible("2024-07-01")] };
    expect(line44(depreciation)).toBe(1200);
    const bindings = line42Bindings() as Record<string, unknown>;
    expect(cell(bindings, "2.line.42_row1_amortization", depreciation)).toBeUndefined();
    // Older amortization alone files no Form 4562, and the activity's depreciation is no gap.
    expect(mustFile4562(depreciation)).toBe(false);
    expect(activityDepreciation(undefined, depreciation).kind).toBe("amount");
  });

  it("begins January 2026: nothing in 2025", () => {
    expect(line44({ amortizedCosts: [intangible("2026-01-01")] })).toBe(0);
  });

  it("a 2025 cost keeps its line 42 row", () => {
    const depreciation = { amortizedCosts: [intangible("2025-07-01")] };
    expect(line44(depreciation)).toBe(600);
    const bindings = line42Bindings() as Record<string, unknown>;
    expect(cell(bindings, "2.line.42_row1_amortization", depreciation)).toBe(600);
  });
});

describe("4562-F37: research amortization of earlier years files Form 4562", () => {
  it("files for $5,000 of section 174 amortization alone", () => {
    expect(mustFile4562({ priorYearAmortization: 5000, priorYearResearchAmortization: 5000 })).toBe(
      true,
    );
  });

  it("other amortization of earlier years alone does not", () => {
    expect(mustFile4562({ priorYearAmortization: 5000 })).toBe(false);
  });
});
