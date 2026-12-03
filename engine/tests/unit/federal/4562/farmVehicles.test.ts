/*
 * A vehicle deduction on Schedule F files Form 4562 (law audit 4562-F1).
 * Source: 2025 Instructions for Form 4562, Who Must File ("A deduction for
 * any vehicle reported on a form other than Schedule C") and Part V; the
 * form's note to Part V ("complete only 24a, 24b, columns (a) through (c) of
 * Section A, all of Section B").
 */

import { describe, expect, it } from "vitest";
import { makeFarmFactKey, type FarmFactValue } from "../../../../src/facts/index.js";
import type { Form4562FilingInfo } from "../../../../src/federal/4562/filingInfo.js";
import { form4562Figures } from "../../../../src/federal/4562/lines.js";
import { partVBindings } from "../../../../src/federal/4562/partVRows.js";
import { resolve4562Info } from "../../../../src/federal/4562/resolveInfo.js";
import { makeResolverInputs } from "../../../../src/resolverInputs.js";

const FARM_KEY = makeFarmFactKey("orchard");

/* 10,000 business miles at the standard mileage rate: $7,000 on Schedule F line 10. */
const farm = (overrides: Partial<FarmFactValue> = {}): FarmFactValue => ({
  activity: "Apple orchard",
  accountingMethod: "cash",
  materiallyParticipated: true,
  productSales: 120000,
  expenses: { depreciation: 9000 },
  newDepreciableProperty: false,
  vehicles: [{ businessMiles: 10000, standardMileageRate: true }],
  ...overrides,
});

const answered = farm({
  vehicles: [
    {
      businessMiles: 10000,
      standardMileageRate: true,
      description: "2022 Ford F-150",
      placedInService: "2022-03-01",
      use: {
        commutingMiles: 0,
        personalMiles: 2500,
        availableOffDuty: true,
        usedByOwnerOrRelated: true,
        anotherVehicleAvailable: true,
      },
    },
  ],
  vehicleEvidence: true,
  vehicleEvidenceWritten: true,
});

const infoFor = (value: FarmFactValue) =>
  resolve4562Info(
    makeResolverInputs({
      facts: [{ key: FARM_KEY, value, category: "self_employment" }],
      decisions: [],
    }),
  );

const cell = (info: Form4562FilingInfo, field: string) =>
  (partVBindings() as Record<string, (form: never, info: Form4562FilingInfo) => unknown>)[field](
    undefined as never,
    info,
  );

describe("4562-F1: a farm's vehicle deduction files Form 4562", () => {
  it("files for the farm and asks the farm for the Part V answers", () => {
    const info = infoFor(farm());
    expect(info.mustFile?.["form-4562"]?.value).toBe(true);
    expect(info.form4562Activities?.map((activity) => activity.factKey)).toEqual([FARM_KEY]);
    expect(info.missingInputs?.["form-4562"]).toEqual([FARM_KEY]);
  });

  it("with the answers: columns (a) to (c) of line 26, Section B, and line 17 for the stated depreciation", () => {
    const info = { ...infoFor(answered), form4562CopyIndex: 0 } as Form4562FilingInfo;
    expect(info.missingInputs?.["form-4562"]).toEqual([]);
    expect(cell(info, "1.line.26_row1_type")).toBe("2022 Ford F-150");
    expect(cell(info, "1.line.26_row1_date_placed_in_service")).toBe("03/01/2022");
    // 10,000 of 12,500 miles.
    expect(cell(info, "1.line.26_row1_business_use_percent")).toBe("80");
    expect(cell(info, "1.line.26_row1_cost")).toBeUndefined();
    expect(cell(info, "1.line.26_row1_depreciation")).toBeUndefined();
    expect(cell(info, "1.line.30_vehicle1_business_miles")).toBe(10000);
    expect(cell(info, "1.line.33_vehicle1_total_miles")).toBe(12500);
    expect(cell(info, "1.line.24a_evidence_business_use_yes")).toBe(true);
    const figures = form4562Figures(info.form4562Activities![0].depreciation);
    expect(figures.line17).toBe(9000);
    expect(figures.line22).toBe(9000);
  });

  it("a farm with no vehicle deduction files none", () => {
    expect(infoFor(farm({ vehicles: [] })).mustFile?.["form-4562"]?.value).toBe(false);
  });
});
