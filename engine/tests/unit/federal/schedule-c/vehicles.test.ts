/*
 * Schedule C line 9 and Part IV: the five-vehicle bar on the standard mileage
 * rate (law audit schedule-c-F8), the section 274(d) evidence (schedule-c-F29),
 * and whether the vehicle goes on Part IV or Form 4562 (schedule-c-F6, F14).
 * Source: 2025 Schedule C instructions, line 9 and line 13; the form face, Part IV.
 */

import { describe, expect, it } from "vitest";
import {
  makeBusinessFactKey,
  type BusinessFactValue,
  type BusinessVehicle,
  type DepreciableAsset,
} from "../../../../src/facts/index.js";
import { carAndTruckExpenses, netProfit } from "../../../../src/federal/schedule-c/lines.js";
import { evaluateScenario } from "../../../../src/index.js";
import { tcbUs008Scenario as base } from "../../../scenarios/tcb-us-008/index.js";

const business = (change: Partial<BusinessFactValue> = {}): BusinessFactValue => ({
  activity: "delivery",
  grossReceipts: 100000,
  sellsGoods: false,
  materiallyParticipated: true,
  ...change,
});

const vehicle = (change: Partial<BusinessVehicle> = {}): BusinessVehicle => ({
  businessMiles: 10000,
  standardMileageRate: true,
  ...change,
});

const fiveVans = Array.from({ length: 5 }, () => vehicle());

describe("line 9: five or more vehicles at once (schedule-c-F8)", () => {
  it("takes no standard mileage amount when five vehicles were used at once", () => {
    const fleet = business({ vehicles: fiveVans, fiveOrMoreVehiclesAtOnce: true });
    expect(carAndTruckExpenses(fleet)).toBeUndefined();
    expect(netProfit(fleet, [fleet])).toBeUndefined();
  });

  it("waits for the answer, then takes the rate when the vehicles alternated", () => {
    expect(carAndTruckExpenses(business({ vehicles: fiveVans }))).toBeUndefined();
    const alternating = business({ vehicles: fiveVans, fiveOrMoreVehiclesAtOnce: false });
    expect(carAndTruckExpenses(alternating)).toBe(35000);
  });

  it("asks nothing with four vehicles", () => {
    expect(carAndTruckExpenses(business({ vehicles: fiveVans.slice(1) }))).toBe(28000);
  });
});

describe("line 9: evidence for the deduction (schedule-c-F29)", () => {
  it("takes nothing for a vehicle with no evidence (line 47a No)", () => {
    const noEvidence = business({
      grossReceipts: 20000,
      vehicles: [vehicle({ hasEvidence: false, parkingAndTolls: 100 })],
    });
    expect(carAndTruckExpenses(noEvidence)).toBeUndefined();
    expect(netProfit(noEvidence, [noEvidence])).toBe(20000);
  });

  it("drops actual expenses when no vehicle on that method has evidence", () => {
    const actual = business({
      expenses: { carAndTruck: 4000 },
      vehicles: [
        vehicle({ standardMileageRate: false, depreciated: false, hasEvidence: false }),
        vehicle({ businessMiles: 1000 }),
      ],
    });
    expect(carAndTruckExpenses(actual)).toBe(700);
  });

  it("holds line 9 when only some vehicles on actual expenses have evidence", () => {
    const mixed = business({
      expenses: { carAndTruck: 4000 },
      vehicles: [
        vehicle({ standardMileageRate: false, depreciated: false, hasEvidence: false }),
        vehicle({ standardMileageRate: false, depreciated: false, hasEvidence: true }),
      ],
    });
    expect(carAndTruckExpenses(mixed)).toBeUndefined();
  });
});

const KEY = makeBusinessFactKey("consulting");

function scheduleC(change: (value: BusinessFactValue) => BusinessFactValue) {
  const facts = base.facts.map((fact) =>
    fact.key === KEY ? { ...fact, value: change(fact.value as BusinessFactValue) } : fact,
  );
  const result = evaluateScenario({
    filing: { id: "schedule-c-vehicles-test", taxYear: base.taxYear },
    facts,
    decisions: base.decisions,
    authEmail: null,
  });
  const form = result.forms.get("schedule-c")!;
  const field = (id: string) => form.fields.find((each) => each.fieldId === `schedule-c.${id}`)!;
  return {
    value: (id: string) => {
      const { result: fieldResult } = field(id);
      return fieldResult.ok ? fieldResult.value : undefined;
    },
    missing: form.missingInputs,
  };
}

const firstVehicle = (value: BusinessFactValue) => value.vehicles![0]!;
const onActualExpenses = (change: Partial<BusinessVehicle>) => (value: BusinessFactValue) => ({
  ...value,
  expenses: { ...value.expenses, carAndTruck: 900 },
  vehicles: [{ ...firstVehicle(value), standardMileageRate: false, ...change }],
});

const listedCar: DepreciableAsset = {
  description: "Car",
  placedInService: "2022-07-29",
  cost: 30000,
  businessUsePercent: 10,
  recoveryClass: "5_year",
  method: "200DB",
  convention: "HY",
  listedProperty: true,
  listedPropertyType: "passenger_automobile",
};

describe("Part IV or Form 4562 (schedule-c-F6, F14)", () => {
  it("prints Part IV with only older depreciation: Form 4562 is not required", () => {
    const form = scheduleC((value) => ({ ...value, depreciation: { priorYearMacrs: 400 } }));
    expect(form.value("0.line.13")).toBe(400);
    expect(form.value("1.line.44a_business_miles")).toBe(280);
  });

  it("leaves Part IV blank when amortization that begins in 2025 requires Form 4562", () => {
    const form = scheduleC((value) => ({
      ...value,
      depreciation: {
        amortizedCosts: [
          {
            description: "Startup costs",
            beginsOn: "2025-01-01",
            amount: 1800,
            codeSection: "195",
            periodMonths: 180,
          },
        ],
      },
    }));
    expect(form.value("1.line.44a_business_miles")).toBeUndefined();
  });

  it("asks whether a vehicle on actual expenses is depreciated", () => {
    const form = scheduleC(onActualExpenses({}));
    expect(form.missing).toContain(KEY);
    expect(form.value("1.line.44a_business_miles")).toBeUndefined();
  });

  it("prints Part IV for a leased or fully depreciated vehicle", () => {
    const form = scheduleC(onActualExpenses({ depreciated: false }));
    expect(form.missing).not.toContain(KEY);
    expect(form.value("1.line.44a_business_miles")).toBe(280);
  });

  it("holds line 13 when a depreciated vehicle is not a listed asset", () => {
    const form = scheduleC((value) => ({
      ...onActualExpenses({ depreciated: true })(value),
      depreciation: { priorYearMacrs: 400 },
    }));
    expect(form.missing).toContain(KEY);
    expect(form.value("0.line.13")).toBeUndefined();
    expect(form.value("0.line.31")).toBeUndefined();
    expect(form.value("1.line.44a_business_miles")).toBeUndefined();
  });

  it("takes the listed vehicle to Form 4562 Part V, not Part IV", () => {
    const form = scheduleC((value) => ({
      ...onActualExpenses({ depreciated: true })(value),
      depreciation: { assets: [listedCar] },
    }));
    expect(form.value("1.line.44a_business_miles")).toBeUndefined();
  });
});
