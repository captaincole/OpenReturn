/* Source: 2025 Form 5695 and instructions, Part I (irs-5695-inst-2025). */

import { describe, expect, it } from "vitest";
import type { CleanEnergyPropertyFactValue } from "../../../../src/facts/index.js";
import type { Form5695FilingInfo } from "../../../../src/federal/5695/filingInfo.js";
import {
  batteryAnswer,
  carryforwardTo2026,
  claimableKw,
  cleanEnergyLimit,
  fuelCellAnswer,
  fuelCellCostAllocated,
  fuelCellLimit,
  partIHome,
  qualifiedBatteries,
  thirtyPercent,
} from "../../../../src/federal/5695/partI.js";

const RENO = { street: "1 Main St", city: "Reno", state: "NV", zip: "89501" };
const CABIN = { street: "2 Lake Rd", city: "Elko", state: "NV", zip: "89801" };
const returnHome: Form5695FilingInfo = {
  homeAddressLine1: RENO.street,
  homeAddressCity: RENO.city,
  homeAddressState: RENO.state,
  homeAddressZip: RENO.zip,
};

const withProperty = (...property: CleanEnergyPropertyFactValue[]): Form5695FilingInfo => ({
  ...returnHome,
  cleanEnergyProperty: property,
});

describe("joint occupancy of fuel cell property (residential-clean-energy-credit::b05, b06)", () => {
  /*
   * The instructions' example: Ava and Bruce install a 5 kW fuel cell for
   * $20,000. Ava paid $12,000 and Bruce $8,000. "The amount to be allocated is
   * $16,670 ($1,667 x 10 ...). The amount of cost allocable to Ava is $10,002
   * ... The amount of cost allocable to Bruce is $6,668."
   */
  it("Ava's share is $10,002", () => {
    expect(fuelCellCostAllocated(12_000, 5, 20_000)).toBe(10_002);
  });

  it("Bruce's share is $6,668", () => {
    expect(fuelCellCostAllocated(8_000, 5, 20_000)).toBe(6_668);
  });

  it("the two shares add up to $16,670", () => {
    expect(fuelCellCostAllocated(12_000, 5, 20_000) + fuelCellCostAllocated(8_000, 5, 20_000)).toBe(
      16_670,
    );
  });

  it("never allocates more than the occupant paid", () => {
    expect(fuelCellCostAllocated(1_000, 5, 2_000)).toBe(1_000);
  });

  it("is the amount paid with no other occupant", () => {
    expect(fuelCellCostAllocated(6_000, 1.7, undefined)).toBe(6_000);
  });
});

describe("line 10: half kW increments (line-10::b01)", () => {
  it.each([
    [0.4, 0], // "If less than 0.5 kW, enter -0-"
    [0.5, 0.5],
    [1.7, 1.5],
    [2, 2],
    [5.3, 5],
    [5.5, 5.5],
  ])("%d kW claims %d kW", (capacity, claimed) => {
    expect(claimableKw(capacity)).toBe(claimed);
  });

  it("multiplies the kW capacity by $1,000", () => {
    expect(fuelCellLimit(5)).toBe(5_000);
    expect(fuelCellLimit(0.49)).toBe(0);
  });
});

describe("lines 6b and 9: 30%, to the nearest dollar", () => {
  it.each([
    [48_700, 14_610],
    [3_334, 1_000], // 1,000.20
    [1_005, 302], // 301.50 rounds up
  ])("30%% of %d is %d", (amount, credit) => {
    expect(thirtyPercent(amount)).toBe(credit);
  });
});

describe("line 5a: battery capacity of at least 3 kWh", () => {
  const battery = (
    capacityKwh: number | undefined,
    cost: number,
  ): CleanEnergyPropertyFactValue => ({
    kind: "battery_storage",
    cost,
    capacityKwh,
  });

  it("is Yes at exactly 3 kWh", () => {
    expect(batteryAnswer(withProperty(battery(3, 5_000)))).toBe(true);
  });

  it("is No under 3 kWh, and line 5b takes nothing", () => {
    const info = withProperty(battery(2.9, 5_000));
    expect(batteryAnswer(info)).toBe(false);
    expect(qualifiedBatteries(info)).toEqual([]);
  });

  it("line 5b takes only the batteries of 3 kWh or more", () => {
    const info = withProperty(battery(13.5, 11_000), battery(2.5, 1_800));
    expect(qualifiedBatteries(info).map((each) => each.cost)).toEqual([11_000]);
  });

  it("waits while a capacity is missing", () => {
    expect(batteryAnswer(withProperty(battery(13.5, 11_000), battery(undefined, 900)))).toBe(
      undefined,
    );
  });
});

describe("line 7a: a fuel cell at the main home in the United States", () => {
  const cell = (mainHomeInUs: boolean | undefined): CleanEnergyPropertyFactValue => ({
    kind: "fuel_cell",
    cost: 4_000,
    capacityKw: 1,
    mainHomeInUs,
  });

  it.each([
    [[true], true],
    [[false], false],
    [[false, true], true], // spouses with two main homes: one Form 5695, costs added
    [[true, undefined], undefined],
  ])("answers %j as %s", (answers, expected) => {
    expect(fuelCellAnswer(withProperty(...answers.map(cell)))).toBe(expected);
  });
});

describe("the address above line 1 (specific-instructions::b01)", () => {
  it("is the home with the greatest total cost", () => {
    const info = withProperty(
      { kind: "solar_electric", cost: 8_000 },
      { kind: "small_wind", cost: 6_000, home: CABIN },
      { kind: "solar_water_heating", cost: 3_000, home: CABIN },
    );
    expect(partIHome(info)).toEqual(CABIN);
  });

  it("is the home on the return when no property names another home", () => {
    expect(partIHome(withProperty({ kind: "geothermal_heat_pump", cost: 9_000 }))).toEqual({
      ...RENO,
      apt: undefined,
    });
  });

  it("is blank with only a fuel cell (lines 1 through 4 and 5b)", () => {
    const info = withProperty({
      kind: "fuel_cell",
      cost: 4_000,
      capacityKw: 1,
      mainHomeInUs: true,
    });
    expect(partIHome(info)).toBeUndefined();
  });
});

describe("line 14: the credit limit worksheet", () => {
  it("is line 1 less line 2", () => {
    expect(cleanEnergyLimit(12_355, 2_738)).toBe(9_617);
  });

  it("is -0- when zero or less", () => {
    expect(cleanEnergyLimit(2_000, 2_738)).toBe(0);
  });
});

describe("line 16: the carryforward to 2026", () => {
  it("is line 13 less line 15 when line 15 is smaller", () => {
    expect(carryforwardTo2026(16_860, 9_617)).toBe(7_243);
  });

  it("is the whole credit when line 14 is -0-", () => {
    expect(carryforwardTo2026(16_860, 0)).toBe(16_860);
  });

  it("is blank when the tax covers the credit", () => {
    expect(carryforwardTo2026(5_000, 5_000)).toBeUndefined();
  });
});
