/*
 * Law audit 2106-F12, 2106-F13 and 2106-F15: what the return decides for every
 * 2025 vehicle together. Line 31's section 179 deduction after the taxpayer's
 * limits, with the return's Form 4562 property (federal/2106/section179.ts),
 * and the mid-quarter test (federal/2106/midQuarter.ts).
 */

import { describe, expect, it } from "vitest";
import {
  makeBusinessFactKey,
  type DepreciableAsset,
  type Form2106Vehicle,
  type Form2106VehicleDepreciation,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { federal } from "./harness.js";

const LINE_31_A = "1.line.31_section_179_special_allowance_col_a";
const LINE_31_B = "1.line.31_section_179_special_allowance_col_b";
const LINE_38_A = "1.line.38_allowed_depreciation_col_a";

const car = (depreciation: Partial<Form2106VehicleDepreciation> = {}): Form2106Vehicle => ({
  placedInService: "2025-02-03",
  totalMiles: 10000,
  businessMiles: 10000,
  ownership: "owned",
  method: "actual_expenses",
  operatingExpenses: 1000,
  depreciation: {
    basis: 30000,
    method: "200_db",
    subjectToPassengerAutomobileLimits: true,
    section179Cost: 12000,
    specialAllowance: "elected_out",
    ...depreciation,
  },
});

const official = (vehicles: Form2106Vehicle[], section179BusinessIncome?: number) =>
  federal.expenses("official", {
    vehicles,
    parkingTollsTransportation: undefined,
    overnightTravel: undefined,
    otherExpenses: undefined,
    impairmentRelatedWorkExpenses: undefined,
    meals: undefined,
    reimbursements: {},
    section179BusinessIncome,
  });

/* The scenario's facts with W-2 box 1 at the amount given and no code L. */
const withWages = (box1: number) =>
  federal.otherFacts.map((fact) =>
    fact.category === "wages"
      ? { ...fact, value: { ...(fact.value as object), box1, box12: [] } }
      : fact,
  );

const shop = (depreciation?: object): TaxFactRow => ({
  ...federal.otherFacts[0]!,
  id: "f-shop",
  category: "self_employment",
  key: makeBusinessFactKey("shop"),
  value: { activity: "Repairs", grossReceipts: 1000, depreciation },
});

const equipment = (cost: number, section179Elected: number): DepreciableAsset => ({
  description: "Equipment",
  placedInService: "2025-03-01",
  cost,
  recoveryClass: "5_year",
  method: "200DB",
  convention: "HY",
  acquiredAfterJanuary19: true,
  electedOutOfSpecialAllowance: true,
  section179Elected,
});

describe("2106-F12: the income limit covers every vehicle and every active business", () => {
  it("two vehicles of $12,000 each against $15,000 of wages: the person allocates $15,000", () => {
    const facts = withWages(15000);
    const waiting = federal.evaluate([official([car(), car()])], undefined, facts);
    expect(waiting.value("form-2106", LINE_31_A)).toBeUndefined();
    expect(waiting.missing("form-2106")).toContain("employee_business_expenses.official");
    const allocated = federal.evaluate(
      [official([car({ section179Allocation: 7500 }), car({ section179Allocation: 7500 })])],
      undefined,
      facts,
    );
    expect(allocated.value("form-2106", LINE_31_A)).toBe(7500);
    expect(allocated.value("form-2106", LINE_31_B)).toBe(7500);
    // Line 32: 30,000 − 7,500; line 34: 20%; line 35: 7,500 + 4,500, under the $12,200 limit.
    expect(allocated.value("form-2106", LINE_38_A)).toBe(12000);
  });

  it("one vehicle against wages less a Schedule C loss: the stated business income limits it", () => {
    const facts = [...withWages(20000), shop()];
    const waiting = federal.evaluate([official([car()])], undefined, facts);
    expect(waiting.value("form-2106", LINE_31_A)).toBeUndefined();
    expect(waiting.missing("form-2106")).toContain("employee_business_expenses.official");
    const stated = federal.evaluate([official([car()], 5000)], undefined, facts);
    expect(stated.value("form-2106", LINE_31_A)).toBe(5000);
  });

  it("wages alone above the election: the vehicle keeps it", () => {
    const run = federal.evaluate([official([car()])], undefined, withWages(64000));
    expect(run.value("form-2106", LINE_31_A)).toBe(12000);
  });
});

describe("2106-F13: the dollar limit and the phase-out include the return's Form 4562 property", () => {
  it("$6,500,000 of Schedule C section 179 property: no section 179 on the vehicle", () => {
    const business = shop({
      assets: [equipment(6500000, 1000000)],
      section179BusinessIncome: 7000000,
    });
    const run = federal.evaluate([official([car({ section179Cost: 30000 })])], undefined, [
      ...withWages(64000),
      business,
    ]);
    expect(run.value("form-2106", LINE_31_A)).toBeUndefined();
    // Line 34: 30,000 × 20% = 6,000, under the $12,200 limit.
    expect(run.value("form-2106", LINE_38_A)).toBe(6000);
  });

  it("a Schedule C election that leaves room: the vehicle keeps its own", () => {
    const business = shop({
      assets: [equipment(20000, 5000)],
      section179BusinessIncome: 100000,
    });
    const run = federal.evaluate([official([car()])], undefined, [...withWages(64000), business]);
    expect(run.value("form-2106", LINE_31_A)).toBe(12000);
  });
});

describe("2106-F15: the mid-quarter test covers every 2025 vehicle", () => {
  const LINE_33_A = "1.line.33_depreciation_method_percentage_col_a";
  const LINE_34_A = "1.line.34_depreciation_before_limit_col_a";
  const LINE_34_B = "1.line.34_depreciation_before_limit_col_b";
  const placed = (placedInService: string, basis: number): Form2106Vehicle => ({
    ...car({ basis, section179Cost: undefined }),
    placedInService,
  });

  it("$10,000 of $40,000 in November is 25%: the half-year rate for both", () => {
    const run = federal.evaluate(
      [official([placed("2025-03-03", 30000), placed("2025-11-03", 10000)])],
      undefined,
      withWages(64000),
    );
    expect(run.value("form-2106", LINE_34_A)).toBe(6000);
    expect(run.value("form-2106", LINE_34_B)).toBe(2000);
  });

  it("$30,000 of $40,000 in November is 75%: the mid-quarter rate of each quarter", () => {
    const run = federal.evaluate(
      [official([placed("2025-03-03", 10000), placed("2025-11-03", 30000)])],
      undefined,
      withWages(64000),
    );
    expect(run.value("form-2106", LINE_33_A)).toBe("200 DB 35%");
    expect(run.value("form-2106", LINE_34_A)).toBe(3500);
    expect(run.value("form-2106", LINE_34_B)).toBe(1500);
  });
});

describe("2106-F16: the election out of the special allowance covers the class", () => {
  const LINE_38_B = "1.line.38_allowed_depreciation_col_b";
  const claimed = car({
    section179Cost: undefined,
    specialAllowance: "claimed",
    acquiredDate: "2025-02-01",
  });
  const electedOut = car({ section179Cost: undefined });

  it("one car elects out: the other 2025 car takes no allowance either", () => {
    const run = federal.evaluate([official([electedOut, claimed])], undefined, withWages(64000));
    expect(run.value("form-2106", LINE_38_A)).toBe(6000);
    expect(run.value("form-2106", LINE_38_B)).toBe(6000);
  });

  it("5-year Schedule C property elected out: the car takes no allowance", () => {
    const business = shop({ assets: [equipment(5000, 0)] });
    const run = federal.evaluate([official([claimed])], undefined, [...withWages(64000), business]);
    expect(run.value("form-2106", LINE_38_A)).toBe(6000);
  });

  it("no election out anywhere: the car takes the allowance up to the limit", () => {
    const run = federal.evaluate([official([claimed])], undefined, withWages(64000));
    expect(run.value("form-2106", LINE_38_A)).toBe(20200);
  });
});
