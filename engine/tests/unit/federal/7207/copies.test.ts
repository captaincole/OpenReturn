/*
 * One facility's Form 7207: Part I, the gaps the engine names (a section 48C
 * project at the facility, an inverter on the wrong line, more than 49
 * vessels), the elections and the passive column on Form 3800.
 */

import { describe, expect, it } from "vitest";
import { facilityCopy } from "../../../../src/federal/7207/copies.js";
import { form7207CreditSources } from "../../../../src/federal/7207/form3800.js";
import { makeResolverInputs } from "../../../../src/resolverInputs.js";
import {
  PLANT,
  PLANT_ADDRESS,
  PLANT_KEY,
  bran,
  evaluate,
  isGap,
  section48cProperty,
  vessel,
  withPlant,
} from "./fixtures.js";

type Plant = typeof PLANT;

const copyFor = (plant: Plant, extra = [] as typeof bran.facts) => {
  const inputs = makeResolverInputs({
    facts: [...withPlant(plant), ...extra],
    decisions: bran.decisions,
  });
  return facilityCopy(inputs, { key: PLANT_KEY, value: plant });
};

const sourceFor = (plant: Plant) => {
  const inputs = makeResolverInputs({ facts: withPlant(plant), decisions: bran.decisions });
  return form7207CreditSources(inputs)[0]!.credit;
};

const LINE_8A = "1.line.8a_total_credit";

describe("Part I", () => {
  it("prints the registration number, the date, the address, the coordinates and both answers", () => {
    const { cells } = copyFor(PLANT);
    expect(cells["0.part1.1_facility_registration_number"]).toBe("AMP-25-0007207");
    expect(cells["0.part1.2_facility_placed_in_service_date"]).toBe("09/13/2021");
    expect(cells["0.part1.3a_facility_address"]).toBe(PLANT_ADDRESS);
    expect(cells["0.part1.3b_owner_name"]).toBeUndefined();
    expect(cells["0.part1.4_latitude_sign"]).toBe("+");
    expect(cells["0.part1.4_latitude_degrees"]).toBe("32");
    expect(cells["0.part1.4_latitude_decimal"]).toBe("534871");
    expect(cells["0.part1.4_longitude_sign"]).toBe("-");
    expect(cells["0.part1.4_longitude_degrees"]).toBe("094");
    expect(cells["0.part1.4_longitude_decimal"]).toBe("351562");
    expect(cells["0.part1.5_section_45x_a3b_election_no"]).toBe(true);
    expect(cells["0.part1.6_section_48c_facility_no"]).toBe(true);
  });

  it("with no election, line 1 is blank", () => {
    const { cells } = copyFor({ ...PLANT, transfer: undefined });
    expect(cells["0.part1.1_facility_registration_number"]).toBeUndefined();
  });
});

describe("a section 48C project (line-6::b01)", () => {
  it("at the same address with line 6 No: line 8a and Form 3800 line 1b are gaps", () => {
    const run = evaluate([...bran.facts, section48cProperty(PLANT_ADDRESS.toUpperCase())]);
    expect(run.files("form-3468")).toBe(true);
    expect(isGap(run.field("form-7207", LINE_8A))).toBe(true);
    expect(isGap(run.field("form-3800", "2.part3.1b_form_7207_col_e"))).toBe(true);
  });

  it("line 6 Yes: the stated sales leave the project's components out, so no gap", () => {
    const copy = copyFor({ ...PLANT, section48cProperty: true }, [
      section48cProperty(PLANT_ADDRESS),
    ]);
    expect(copy.total).toBe(203_365);
    expect(copy.cells["0.part1.6_section_48c_facility_yes"]).toBe(true);
  });

  it("at another address: no gap", () => {
    const copy = copyFor(PLANT, [section48cProperty("9 Other Road, Tyler, TX 75701")]);
    expect(copy.total).toBe(203_365);
  });

  it("with no address on the project: the facts cannot tell, a gap", () => {
    expect(isGap(copyFor(PLANT, [section48cProperty(undefined)]).total)).toBe(true);
  });

  it("at the same address with differing punctuation or street abbreviations: a gap", () => {
    const facility = { ...PLANT, address: "100 Main St., Austin, TX", coordinates: undefined };
    expect(
      isGap(copyFor(facility, [section48cProperty("100 Main Street, Austin, TX")]).total),
    ).toBe(true);
  });

  it("at differing addresses but matching 6-decimal-rounded coordinates: a gap", () => {
    const facility = { ...PLANT, coordinates: { latitude: 32.5348712, longitude: -94.3515624 } };
    const project = section48cProperty("9 Other Road, Tyler, TX 75701", {
      latitude: 32.5348714,
      longitude: -94.3515616,
    });
    expect(isGap(copyFor(facility, [project]).total)).toBe(true);
  });

  it("at matching addresses but differing coordinates: a gap", () => {
    const project = section48cProperty(PLANT_ADDRESS, { latitude: 30.0, longitude: -97.0 });
    expect(isGap(copyFor(PLANT, [project]).total)).toBe(true);
  });

  it("at differing addresses and differing coordinates: no gap", () => {
    const project = section48cProperty("9 Other Road, Tyler, TX 75701", {
      latitude: 30.0,
      longitude: -97.0,
    });
    expect(copyFor(PLANT, [project]).total).toBe(203_365);
  });

  it("when only one record has an address and only the other has coordinates: cannot compare, a gap", () => {
    const facility = { ...PLANT, coordinates: undefined };
    const project = section48cProperty(undefined, { latitude: 32.534871, longitude: -94.351562 });
    expect(isGap(copyFor(facility, [project]).total)).toBe(true);
  });
});

describe("contract manufacturing, related person election, and Appendix C (7207-F16, F17, F19)", () => {
  it("contractManufacturing true is a gap on line 8a and Form 3800 line 1b", () => {
    const contracted = { ...PLANT, contractManufacturing: true };
    expect(isGap(copyFor(contracted).total)).toBe(true);
    expect(isGap(sourceFor(contracted).amount)).toBe(true);
  });

  it("third-party owner on line 3b without contractManufacturing: false is a gap while printing line 3b", () => {
    const thirdParty = { ...PLANT, owner: { name: "Contract Mfg LLC", tin: "00-0007209" } };
    const copy = copyFor(thirdParty);
    expect(copy.cells["0.part1.3b_owner_name"]).toBe("Contract Mfg LLC");
    expect(copy.cells["0.part1.3b_owner_tin"]).toBe("00-0007209");
    expect(isGap(copy.total)).toBe(true);
  });

  it("third-party owner on line 3b with contractManufacturing: false (leased facility) computes normally", () => {
    const leased = {
      ...PLANT,
      owner: { name: "Lessor LLC", tin: "00-0007209" },
      contractManufacturing: false,
    };
    const copy = copyFor(leased);
    expect(copy.cells["0.part1.3b_owner_name"]).toBe("Lessor LLC");
    expect(copy.total).toBe(203_365);
  });

  it("relatedPersonElection true prints line 5 Yes and makes line 8a and Form 3800 line 1b gaps", () => {
    const run = evaluate(withPlant({ ...PLANT, relatedPersonElection: true }));
    expect(run.value("form-7207", "0.part1.5_section_45x_a3b_election_yes")).toBe(true);
    expect(isGap(run.field("form-7207", LINE_8A))).toBe(true);
    expect(isGap(run.field("form-3800", "2.part3.1b_form_7207_col_e"))).toBe(true);
  });

  it("includesPurchasedMaterialCosts true makes line 4a, line 8a, and Form 3800 line 1b gaps", () => {
    const withMaterialCosts = {
      ...PLANT,
      criticalMineralCosts: undefined,
      includesPurchasedMaterialCosts: true,
    };
    const copy = copyFor(withMaterialCosts);
    expect(isGap(copy.cells["1.line.4a_electrode_active_materials_col_d"])).toBe(true);
    expect(isGap(copy.cells["1.line.4a_electrode_active_materials_col_e"])).toBe(true);
    expect(isGap(copy.total)).toBe(true);
    expect(isGap(sourceFor(withMaterialCosts).amount)).toBe(true);
  });

  it("includesPurchasedMaterialCosts true makes Part IV line 74, line 6a, line 8a, and Form 3800 line 1b gaps", () => {
    const withMineralMaterialCosts = {
      ...PLANT,
      electrodeActiveMaterialCosts: undefined,
      includesPurchasedMaterialCosts: true,
    };
    const copy = copyFor(withMineralMaterialCosts);
    expect(copy.cells["3.part4.30_graphite_purified_cost"]).toBe(18_250);
    expect(isGap(copy.cells["4.part4.74_total_costs"])).toBe(true);
    expect(isGap(copy.cells["1.line.6a_applicable_critical_minerals_col_d"])).toBe(true);
    expect(isGap(copy.cells["1.line.6a_applicable_critical_minerals_col_e"])).toBe(true);
    expect(isGap(copy.total)).toBe(true);
    expect(isGap(sourceFor(withMineralMaterialCosts).amount)).toBe(true);
  });

  it("positive electrodeActiveMaterialCosts or criticalMineralCosts without includesPurchasedMaterialCosts is malformed", () => {
    const missingEamFlag = { ...PLANT, includesPurchasedMaterialCosts: undefined };
    expect(evaluate(withPlant(missingEamFlag)).missing("form-7207")).toEqual([PLANT_KEY]);

    const missingMineralFlag = {
      ...PLANT,
      electrodeActiveMaterialCosts: undefined,
      includesPurchasedMaterialCosts: undefined,
    };
    expect(evaluate(withPlant(missingMineralFlag)).missing("form-7207")).toEqual([PLANT_KEY]);

    const badContractFlag = {
      ...PLANT,
      contractManufacturing: "yes" as unknown as boolean,
    };
    expect(evaluate(withPlant(badContractFlag)).missing("form-7207")).toEqual([PLANT_KEY]);

    const noCosts = {
      ...PLANT,
      electrodeActiveMaterialCosts: undefined,
      criticalMineralCosts: undefined,
      includesPurchasedMaterialCosts: undefined,
    };
    expect(evaluate(withPlant(noCosts)).missing("form-7207")).toEqual([]);
  });
});

describe("the gaps of a row", () => {
  it("an inverter whose capacity does not fit its line is a gap on the row and on line 8a", () => {
    const misplaced = {
      ...PLANT,
      capacitySales: {
        ...PLANT.capacitySales,
        central_inverter: [{ count: 1, capacityEach: 1_000_000 }],
      },
    };
    const { cells, total } = copyFor(misplaced);
    expect(isGap(cells["1.line.3a_central_inverter_col_d"])).toBe(true);
    expect(isGap(cells["1.line.3a_central_inverter_col_e"])).toBe(true);
    expect(isGap(total)).toBe(true);
  });

  it("each inverter range edge: 20 kW is commercial and residential, 650 W a microinverter", () => {
    const edges = {
      ...PLANT,
      capacitySales: {
        commercial_inverter: [{ count: 1, capacityEach: 20_000 }],
        residential_inverter: [{ count: 1, capacityEach: 20_000 }],
        microinverter: [{ count: 1, capacityEach: 650 }],
        utility_inverter: [{ count: 1, capacityEach: 1_000_000 }],
      },
    };
    expect(isGap(copyFor(edges).total)).toBe(false);
    const over = { ...PLANT, capacitySales: { microinverter: [{ count: 1, capacityEach: 651 }] } };
    expect(isGap(copyFor(over).total)).toBe(true);
  });

  it("more than 49 vessels need another Part III: the total is a gap", () => {
    const vessels = Array.from({ length: 50 }, (_, index) => vessel(index + 1, false));
    const { cells } = copyFor({ ...PLANT, vessels });
    expect(cells["2.part3.row49_vessel_name"]).toBe("Vessel 49");
    expect(isGap(cells["2.part3.total_sales_prices"])).toBe(true);
    expect(isGap(cells["0.part2.2a_offshore_wind_vessel_col_e"])).toBe(true);
  });

  it("line 6b is blank: metallurgical coal does not count for a 2025 calendar year", () => {
    const { cells } = copyFor(PLANT);
    expect(cells["1.line.6b_metallurgical_coal_col_d"]).toBeUndefined();
    expect(cells["1.line.6b_metallurgical_coal_col_e"]).toBeUndefined();
  });

  it("a facility with no sales prints no Part II row and no line 8a", () => {
    const empty: Plant = {
      ...PLANT,
      capacitySales: undefined,
      unitSales: undefined,
      batterySales: undefined,
      electrodeActiveMaterialCosts: undefined,
      vessels: undefined,
      criticalMineralCosts: undefined,
    };
    const copy = copyFor(empty);
    expect(copy.total).toBeUndefined();
    expect(copy.cells["0.part2.1a_thin_film_pv_cell_col_e"]).toBeUndefined();
  });
});

describe("Form 3800 line 1b", () => {
  it("a transfer goes to column (f); more than the credit is a gap", () => {
    expect(sourceFor(PLANT).transfer?.amount).toBe(50_000);
    const tooMuch = { ...PLANT, transfer: { ...PLANT.transfer!, amount: 203_366 } };
    expect(isGap(sourceFor(tooMuch).amount)).toBe(true);
  });

  it("a purchased credit, or both elections, is a gap", () => {
    const purchased = {
      ...PLANT,
      transfer: { ...PLANT.transfer!, direction: "purchased" as const },
    };
    expect(isGap(sourceFor(purchased).amount)).toBe(true);
    const both = { ...PLANT, electivePayment: { registrationNumber: "AMP-EPE" } };
    expect(isGap(sourceFor(both).amount)).toBe(true);
  });

  it("an elective payment is for the whole credit; columns (h) and (j) stay gaps on Form 3800", () => {
    const elected = {
      ...PLANT,
      transfer: undefined,
      electivePayment: { registrationNumber: "AMP-EPE-1" },
    };
    expect(sourceFor(elected).electivePayment).toEqual({
      registrationNumber: "AMP-EPE-1",
      amount: 203_365,
    });
    const run = evaluate(withPlant(elected));
    expect(run.value("form-7207", "0.part1.1_facility_registration_number")).toBe("AMP-EPE-1");
    expect(isGap(run.field("form-3800", "2.part3.1b_form_7207_col_h"))).toBe(true);
  });

  it("a passive facility goes to column (d)", () => {
    const passive = {
      ...PLANT,
      transfer: undefined,
      passive: true,
      passiveActivity: { name: "Marshall plant", rentalRealEstate: false },
    };
    const run = evaluate(withPlant(passive));
    expect(run.value("form-3800", "2.part3.1b_form_7207_col_d")).toBe(203_365);
    expect(run.files("form-8582-cr")).toBe(true);
  });
});
