/*
 * Schedule E line 6 and Form 4562 Part V (law audit schedule-e-F12). "If you
 * claim any auto expenses (actual or the standard mileage rate), you must
 * complete Part V of Form 4562 and attach Form 4562 to your tax return"
 * (irs-1040se-inst-2025::sec::line-6::b02). The rental's vehicles take the
 * farm's answers and the farm's Part V rows (federal/4562/resolveInfo.ts).
 */

import { describe, expect, it } from "vitest";
import { makeRentalFactKey, type RentalFactValue } from "../../../../src/facts/index.js";
import type { Form4562FilingInfo } from "../../../../src/federal/4562/filingInfo.js";
import { partVBindings } from "../../../../src/federal/4562/partVRows.js";
import { resolve4562Info } from "../../../../src/federal/4562/resolveInfo.js";
import { evaluateScenario } from "../../../../src/index.js";
import { makeResolverInputs } from "../../../../src/resolverInputs.js";
import { alexScenario as base } from "../../../scenarios/alex/index.js";

const KEY = makeRentalFactKey("duplex");

const rental = (change: Partial<RentalFactValue> = {}): RentalFactValue => ({
  propertyType: "multi_family",
  address: { street: "12 Elm St", city: "Salem", state: "OR", zip: "97301" },
  fairRentalDays: 365,
  personalUseDays: 0,
  rentsReceived: 24000,
  expenses: { repairs: 3000, depreciationOrDepletion: 5000 },
  allInvestmentAtRisk: true,
  activeParticipation: true,
  materiallyParticipated: false,
  priorYearUnallowedLoss: 0,
  qualifiedBusiness: false,
  ...change,
});

/* 1,000 miles at the standard mileage rate and $30 of parking: $730 on line 6. */
const answered = rental({
  vehicles: [
    {
      businessMiles: 1000,
      standardMileageRate: true,
      parkingAndTolls: 30,
      description: "2021 Toyota RAV4",
      placedInService: "2021-05-01",
      use: {
        commutingMiles: 0,
        personalMiles: 9000,
        availableOffDuty: true,
        usedByOwnerOrRelated: true,
        anotherVehicleAvailable: true,
      },
    },
  ],
  vehicleEvidence: true,
  vehicleEvidenceWritten: true,
});

const infoFor = (value: RentalFactValue) =>
  resolve4562Info(
    makeResolverInputs({
      facts: [{ key: KEY, value, category: "rental" }],
      decisions: [{ decisionKey: "decisions.scope.filing_status", decision: "single" }],
    }),
  );

const cell = (info: Form4562FilingInfo, field: string) =>
  (partVBindings() as Record<string, (form: never, info: Form4562FilingInfo) => unknown>)[field](
    undefined as never,
    { ...info, form4562CopyIndex: 0 },
  );

function line6(value: RentalFactValue) {
  const result = evaluateScenario({
    filing: { id: "rental-vehicles-test", taxYear: base.taxYear },
    facts: [
      ...base.facts,
      { ...base.facts[0]!, id: "f-duplex", key: KEY, category: "rental", value },
      {
        ...base.facts[0]!,
        id: "f-1099",
        key: "rental.payments_require_1099",
        category: "rental",
        value: false,
      },
      {
        ...base.facts[0]!,
        id: "f-rep",
        key: "rental.real_estate_professional",
        category: "rental",
        value: false,
      },
    ],
    decisions: base.decisions,
    authEmail: null,
  });
  const found = result.forms
    .get("schedule-e")
    ?.fields.find((each) => each.fieldId === "schedule-e.0.line.6_auto_and_travel_a")?.result;
  return found?.ok ? found.value : undefined;
}

describe("a rental's auto expenses and Form 4562 Part V (schedule-e-F12)", () => {
  it("files Form 4562 for a line 6 amount and asks the rental for its vehicles", () => {
    const info = infoFor(rental({ expenses: { autoAndTravel: 700 } }));
    expect(info.mustFile?.["form-4562"]?.value).toBe(true);
    expect(info.missingInputs?.["form-4562"]).toEqual([KEY]);
  });

  it("with the answers: Part V's columns (a) to (c), Section B, and line 17 for line 18", () => {
    const info = infoFor(answered);
    expect(info.missingInputs?.["form-4562"]).toEqual([]);
    expect(cell(info, "1.line.27_row1_type")).toBe("2021 Toyota RAV4");
    // 1,000 of 10,000 miles.
    expect(cell(info, "1.line.27_row1_business_use_percent")).toBe("10");
    expect(cell(info, "1.line.30_vehicle1_business_miles")).toBe(1000);
    expect(cell(info, "1.line.24a_evidence_business_use_yes")).toBe(true);
  });

  it("puts the standard mileage amount and the parking on line 6", () => {
    expect(line6(answered)).toBe(730);
  });

  it("files none for travel with no vehicle, and asks nothing of a rental with no auto expense", () => {
    const travel = infoFor(rental({ vehicles: [], expenses: { autoAndTravel: 500 } }));
    expect(travel.mustFile?.["form-4562"]?.value).toBe(false);
    const plain = infoFor(rental());
    expect(plain.mustFile?.["form-4562"]?.value).toBe(false);
    expect(plain.missingInputs?.["form-4562"]).toEqual([]);
  });
});
