/*
 * Form 3468: the shared rates and ratios, Parts II to V and VII. The one
 * published example with numbers is the basis reduction in Part II; the rest
 * are the form's own arithmetic and limit tests that need no source.
 */

import { describe, expect, it } from "vitest";
import type { RehabilitationInvestment } from "../../../../src/facts/index.js";
import {
  financingLines,
  lowIncomeLines,
  lowIncomeRate,
  percentText,
  ratioText,
  WAITING,
} from "../../../../src/federal/3468/lines.js";
import { partResult } from "../../../../src/federal/3468/propertyResult.js";
import {
  inRatablePeriod,
  substantiallyRehabilitated,
} from "../../../../src/federal/3468/rehabilitation.js";
import { copyOf, energy, propertyFact, PWA_FOR_PROPERTY, PWA_KEY } from "./fixtures.js";

describe("shared rates and ratios", () => {
  it("a percentage prints the number under its %", () => {
    expect(percentText(0.3)).toBe("30");
    expect(percentText(0.075)).toBe("7.5");
    expect(percentText(0.012)).toBe("1.2");
    expect(percentText(0)).toBe("0");
  });

  it("the low-income rate: 10% for 11a and 11b, 20% for 11c and 11d, 0% for 11g or 5 MW ac", () => {
    const allocation = (
      category:
        "low_income_community" | "indian_land" | "residential_building" | "economic_benefit",
    ) => ({ category, controlNumber: "X" });
    expect(lowIncomeRate(allocation("low_income_community"), 100)).toBe(0.1);
    expect(lowIncomeRate(allocation("indian_land"), 100)).toBe(0.1);
    expect(lowIncomeRate(allocation("residential_building"), 100)).toBe(0.2);
    expect(lowIncomeRate(allocation("economic_benefit"), 100)).toBe(0.2);
    expect(lowIncomeRate("no", 100)).toBe(0);
    expect(lowIncomeRate(allocation("low_income_community"), 4_999)).toBe(0.1);
    expect(lowIncomeRate(allocation("low_income_community"), 5_000)).toBe(0);
  });

  it("the low-income lines: equal capacity takes line j, more capacity the ratio, 0% only -0-", () => {
    expect(lowIncomeLines(100_000, 0.1, 50, 50)).toMatchObject({ equal: 10_000, bonus: 10_000 });
    expect(lowIncomeLines(100_000, 0.1, 40, 50)).toMatchObject({ equal: 10_000, bonus: 10_000 });
    const over = lowIncomeLines(100_000, 0.2, 80, 60);
    expect(over).toMatchObject({ ratio: 0.75, ratioAmount: 15_000, bonus: 15_000 });
    if (over === WAITING) throw new Error("waiting");
    expect(over.ratioRate).toBeCloseTo(0.15, 12);
    expect(percentText(over.ratioRate)).toBe("15");
    expect(lowIncomeLines(100_000, 0, undefined, undefined)).toEqual({ rate: 0, bonus: 0 });
    expect(lowIncomeLines(100_000, 0.1, undefined, 50)).toBe(WAITING);
  });

  it("the bond reduction is the smaller of the ratio and 15%, and never more than the credit", () => {
    expect(financingLines(69_000, 15_000, 120_000)).toEqual({
      ratio: 0.125,
      byRatio: 8_625,
      byCap: 10_350,
      reduction: 8_625,
      reduced: 60_375,
    });
    const capped = financingLines(10_000, 90_000, 100_000);
    expect(capped).toMatchObject({
      ratio: 0.9,
      byRatio: 9_000,
      byCap: 1_500,
      reduction: 1_500,
      reduced: 8_500,
    });
    expect(financingLines(10_000, 0, 0).reduced).toBe(10_000);
  });

  it("a ratio keeps every digit and prints 6 places (rule-decisions A99)", () => {
    // Blind case 10: $25,000 of financing over $600,000 of additions, on $192,000 of credit.
    const financing = financingLines(192_000, 25_000, 600_000);
    expect(financing).toMatchObject({ byRatio: 8_000, reduction: 8_000, reduced: 184_000 });
    expect(ratioText(financing.ratio)).toBe("0.041667");
    // A 1/3 allocation at 10% on $1,000,000: $33,333, not $33,330 from 0.3333.
    const third = lowIncomeLines(1_000_000, 0.1, 3, 1);
    expect(third).toMatchObject({ ratioAmount: 33_333, bonus: 33_333 });
    if (third === WAITING) throw new Error("waiting");
    expect(ratioText(third.ratio)).toBe("0.333333");
    expect(percentText(third.ratioRate)).toBe("3.3333");
  });
});

describe("Part II, advanced coal and gasification", () => {
  /*
   * irs-3468-inst-2025::sec::part-ii-qualifying-advanced-coal::b02: "if the basis
   * of the property is $100,000 and the portion allocable to such financing or
   * bonds is $20,000, the fraction of the basis that you may claim the credit
   * on is 4/5". The fact states the $80,000; line 1b is 20% of it.
   */
  it("the basis reduction example: $100,000 with $20,000 financed claims 4/5, $80,000, and line 1b is $16,000", () => {
    const copy = copyOf({
      part: "advanced_coal_gasification",
      investment: { integratedGasification: 100_000 * (4 / 5) },
    });
    expect(copy.cell("part2.1a")).toBe(80_000);
    expect(copy.cell("part2.1b")).toBe(16_000);
    expect(copy.total).toBe(16_000);
  });

  it("each line takes its rate and line 7 adds them", () => {
    const copy = copyOf({
      part: "advanced_coal_gasification",
      investment: {
        integratedGasification: 1_000,
        advancedCoal: 1_000,
        advancedCoalSequestration: 1_000,
        gasificationSequestration: 1_000,
        otherGasification: 1_000,
      },
    });
    expect(["1b", "2b", "3b", "4b", "5b"].map((line) => copy.cell(`part2.${line}`))).toEqual([
      200, 150, 300, 300, 200,
    ]);
    expect(copy.cell("part2.7")).toBe(1_150);
  });
});

describe("Part III, advanced energy project", () => {
  const credit = {
    part: "advanced_energy" as const,
    investment: {
      qualifiedInvestment: 500_000,
      allocationControlNumber: "48C-1",
      energyCommunityCensusTract: true,
    },
  };

  it("30% with line 8a and its Form 7220, 6% with 8c; line 7c is checked; line 3 is line 1c", () => {
    const met = copyOf(credit, { prevailingWage: "yes_48c" }, {}, [PWA_FOR_PROPERTY]);
    expect(met.waiting).toBe(false);
    expect(met.cell("part3.1b")).toBe("30");
    expect(met.cell("part3.1c")).toBe(150_000);
    expect(met.cell("part3.3")).toBe(150_000);
    expect(met.total).toBe(150_000);
    expect(met.cell("part1.7c_net_output_not_applicable")).toBe(true);
    expect(met.cell("part3.1e_energy_community_tract_yes")).toBe(true);
    const base = copyOf(credit, { prevailingWage: "no" });
    expect(base.cell("part3.1c")).toBe(30_000);
    expect(base.cell("part3.3")).toBe(30_000);
    expect(base.total).toBe(30_000);
  });

  it("line 8a without a Form 7220 waits for one: the part's lines are blank", () => {
    const waits = copyOf(credit, { prevailingWage: "yes_48c" });
    expect(waits.waiting).toBe(true);
    expect(waits.missing).toEqual([PWA_KEY]);
    expect(Object.keys(waits.cells).some((key) => key.startsWith("part3."))).toBe(false);
    expect(waits.total).toBeUndefined();
    expect(waits.cell("part1.8a_prevailing_wage_yes_48c")).toBe(true);
  });

  it("line 1f prints the originating EIN only when it differs from line 3b(ii)", () => {
    const owner = { name: "Owner LLC", tin: "00-0000001" };
    expect(
      copyOf(credit, { owner }, { passThroughEin: "00-0000001" }).cell("part3.1f"),
    ).toBeUndefined();
    expect(copyOf(credit, { owner }, { passThroughEin: "00-0000002" }).cell("part3.1f")).toBe(
      "00-0000002",
    );
  });

  it("waits for line 8", () => {
    expect(copyOf(credit, { prevailingWage: undefined }).waiting).toBe(true);
  });
});

describe("Part IV, advanced manufacturing", () => {
  const credit = (facility: "semiconductor" | "semiconductor_equipment") => ({
    part: "advanced_manufacturing" as const,
    investment: { facility, basis: 1_000_000 },
  });

  it("25% for property placed in service before 2026, 35% after", () => {
    expect(copyOf(credit("semiconductor")).cell("part4.1c")).toBe(250_000);
    expect(
      copyOf(credit("semiconductor")).cell("part4.1a_semiconductor_manufacturing_facility"),
    ).toBe(true);
    expect(
      copyOf(credit("semiconductor_equipment")).cell("part4.1a_semiconductor_equipment_facility"),
    ).toBe(true);
  });

  it("an elective payment is for Part IV only; a transfer is not", () => {
    const election = { amount: 250_000, registrationNumber: "REG-1" };
    expect(copyOf(credit("semiconductor"), {}, { electivePayment: election }).total).toBe(250_000);
    const transfer = { direction: "sold" as const, amount: 1, registrationNumber: "REG-2" };
    expect(copyOf(credit("semiconductor"), {}, { transfer }).total).toMatchObject({
      unsupported: true,
    });
  });
});

describe("Part V, clean electricity investment", () => {
  const credit = (investment: object) => ({ part: "clean_electricity" as const, investment });

  it("6% without line 7a or 8b, 30% with either; the bonuses; line 8 is line 7 for an individual", () => {
    const base = copyOf(credit({ facilityBasis: 100_000 }));
    expect(base.cell("part5.1b")).toBe("6");
    expect(base.cell("part5.1h")).toBe("0");
    expect(base.cell("part5.1n")).toBe(0);
    expect(base.cell("part5.11")).toBe(6_000);
    const full = copyOf(credit({ facilityBasis: 100_000, storageBasis: 50_000 }), {
      constructionBegan: "2023-01-28",
      prevailingWage: "yes_48_48e",
      domesticContent: "ten_percent",
      energyCommunity: "two_percent",
    });
    expect(full.cell("part5.2")).toBe(42_000);
    expect(full.cell("part5.4")).toBe(21_000);
    expect(full.cell("part5.5")).toBe(63_000);
    expect(full.cell("part5.8")).toBe(63_000);
    expect(full.total).toBe(63_000);
  });

  it("qualified fuel cell property: 0% and $0 when construction began before 2027, 30% only after 2026 (3468-F22)", () => {
    // DECISION 3468-1: a $100,000 fuel cell begun in 2025 gets 0% on line 1b and $0, with no bonuses.
    const pre2027 = copyOf(credit({ facilityBasis: 100_000, fuelCell: true }), {
      constructionBegan: "2025-06-01",
      domesticContent: "ten_percent",
    });
    expect(pre2027.cell("part5.1a")).toBe(100_000);
    expect(pre2027.cell("part5.1b")).toBe("0");
    expect(pre2027.cell("part5.1c")).toBe(0);
    expect(pre2027.cell("part5.1d")).toBeUndefined();
    expect(pre2027.cell("part5.2")).toBe(0);
    expect(pre2027.cell("part5.11")).toBe(0);
    expect(pre2027.total).toBe(0);

    const onCutoff = copyOf(credit({ facilityBasis: 100_000, fuelCell: true }), {
      constructionBegan: "2026-12-31",
    });
    expect(onCutoff.total).toBe(0);

    const after2026 = partResult(
      propertyFact(credit({ facilityBasis: 100_000, fuelCell: true }), {
        constructionBegan: "2027-01-01",
        domesticContent: "ten_percent",
      }),
    );
    if (after2026 === WAITING) throw new Error("waiting");
    expect(after2026.lines["1b"]).toBe("30");
    expect(after2026.lines["1d"]).toBeUndefined();
    expect(after2026.lines["2"]).toBe(30_000);
  });

  it("the low-income bonus with more capacity than the allocation, and the financing reduction", () => {
    const copy = copyOf(
      credit({
        facilityBasis: 200_000,
        allocatedCapacityKw: 300,
        financing: { proceeds: 10_000, capitalAccountAdditions: 200_000 },
      }),
      {
        lowIncome: { category: "residential_building", controlNumber: "C" },
        capacity: { solar: { dcKw: 400, acKw: 350 } },
      },
    );
    expect(copy.cell("part5.1k")).toBe("0.75");
    expect(copy.cell("part5.1l")).toBe("15%");
    expect(copy.cell("part5.1m")).toBe(30_000);
    expect(copy.cell("part5.2")).toBe(42_000);
    expect(copy.cell("part5.6a")).toBe("0.05");
    expect(copy.cell("part5.6d")).toBe(2_100);
    expect(copy.cell("part5.7")).toBe(39_900);
  });

  it("property not placed in service in 2025 is a gap on line 11", () => {
    expect(
      copyOf(credit({ facilityBasis: 1 }), { placedInService: "2024-12-31" }).total,
    ).toMatchObject({ unsupported: true });
  });

  it("3468-F8: low-income 5 MW AC cap guards DC-only other facilities and sums multi-type capacities", () => {
    const dcOther = copyOf(credit({ facilityBasis: 1_000_000, allocatedCapacityKw: 4_500 }), {
      lowIncome: { category: "low_income_community", controlNumber: "LIC-DC" },
      capacity: { other: { type: "Fuel cell", kw: 5_500, current: "dc" } },
    });
    expect(dcOther.total).toMatchObject({ unsupported: true });

    const hybridOver = copyOf(credit({ facilityBasis: 1_000_000, allocatedCapacityKw: 4_000 }), {
      lowIncome: { category: "low_income_community", controlNumber: "LIC-HYB" },
      capacity: { solar: { dcKw: 3_500, acKw: 3_000 }, windAcKw: 3_000 },
    });
    expect(hybridOver.cell("part5.1h")).toBe("0");
    expect(hybridOver.cell("part5.1n")).toBe(0);
    expect(hybridOver.total).toBe(60_000);

    const hybridUnder = copyOf(credit({ facilityBasis: 1_000_000, allocatedCapacityKw: 2_000 }), {
      lowIncome: { category: "low_income_community", controlNumber: "LIC-HYB2" },
      capacity: { solar: { dcKw: 2_500, acKw: 2_000 }, windAcKw: 1_500 },
    });
    // Combined kw = 2,500 + 1,500 = 4,000; allocation = 2,000 -> 0.5 * 10% = 5% ($50,000) + 6% base ($60,000) = $110,000.
    expect(hybridUnder.cell("part5.1k")).toBe("0.5");
    expect(hybridUnder.cell("part5.1n")).toBe(50_000);
    expect(hybridUnder.total).toBe(110_000);
  });

  it("3468-F24: Part V Section B non-thermal storage under 5 kWh gets 0% and $0; >= 5 kWh or thermal qualifies", () => {
    const smallBattery = copyOf(credit({ storageBasis: 20_000 }), {
      netOutputUnder1Mw: "yes",
      domesticContent: "ten_percent",
      capacity: { storage: { powerKw: 2, storageKwh: 3, thermal: false } },
    });
    expect(smallBattery.cell("part5.3b")).toBe("0");
    expect(smallBattery.cell("part5.3c")).toBe(0);
    expect(smallBattery.cell("part5.3d")).toBeUndefined();
    expect(smallBattery.cell("part5.4")).toBe(0);
    expect(smallBattery.total).toBe(0);

    const fiveKwh = copyOf(credit({ storageBasis: 20_000 }), {
      netOutputUnder1Mw: "yes",
      capacity: { storage: { powerKw: 2, storageKwh: 5, thermal: false } },
    });
    expect(fiveKwh.cell("part5.4")).toBe(6_000);
    expect(fiveKwh.total).toBe(6_000);

    const smallThermal = copyOf(credit({ storageBasis: 20_000 }), {
      netOutputUnder1Mw: "yes",
      capacity: { storage: { powerKw: 2, storageKwh: 3, thermal: true } },
    });
    expect(smallThermal.cell("part5.4")).toBe(6_000);
    expect(smallThermal.total).toBe(6_000);
  });
});

describe("Form 7220 PWA guard (3468-F1) and interconnection property (3468-F25, 3468-F26)", () => {
  it("3468-F1: PWA increased credit on Parts V and VI waits for Form 7220 when construction began >= 2023-01-29", () => {
    const partV = { part: "clean_electricity" as const, investment: { facilityBasis: 100_000 } };
    const geothermal = energy({ section: "geothermal", basis: 100_000 });
    const hydrogen = energy({ section: "clean_hydrogen", basis: 100_000, tier: "d" });
    const pwaFrom = { constructionBegan: "2023-01-29", prevailingWage: "yes_48_48e" as const };
    const beforePwa = { constructionBegan: "2023-01-28", prevailingWage: "yes_48_48e" as const };

    // From January 29, 2023, without a Form 7220: the property waits, and its total is blank, not a gap.
    for (const credit of [partV, geothermal, hydrogen]) {
      const waits = copyOf(credit, pwaFrom);
      expect(waits.waiting).toBe(true);
      expect(waits.missing).toEqual([PWA_KEY]);
      expect(waits.total).toBeUndefined();
    }
    const printsPart = (cells: Record<string, unknown>, part: string) =>
      Object.keys(cells).some((key) => key.startsWith(`${part}.`));
    expect(printsPart(copyOf(partV, pwaFrom).cells, "part5")).toBe(false);
    expect(printsPart(copyOf(geothermal, pwaFrom).cells, "part6")).toBe(false);
    expect(printsPart(copyOf(geothermal, pwaFrom, {}, [PWA_FOR_PROPERTY]).cells, "part6")).toBe(
      true,
    );

    // With a Form 7220 that names the property, the increased credit is figured.
    expect(copyOf(partV, pwaFrom, {}, [PWA_FOR_PROPERTY]).total).toBe(30_000);
    expect(copyOf(geothermal, pwaFrom, {}, [PWA_FOR_PROPERTY]).total).toBe(30_000);
    expect(copyOf(hydrogen, pwaFrom, {}, [PWA_FOR_PROPERTY]).waiting).toBe(false);

    // Before January 29, 2023, no Form 7220 is needed.
    expect(copyOf(partV, beforePwa).total).toBe(30_000);
    expect(copyOf(geothermal, beforePwa).total).toBe(30_000);

    // Line 7a with 8b: the One Megawatt Exception needs no Form 7220 (7220-6)...
    const under1Mw = { ...pwaFrom, netOutputUnder1Mw: "yes" as const };
    expect(copyOf(geothermal, under1Mw).waiting).toBe(false);
    expect(copyOf(geothermal, under1Mw).total).toBe(30_000);
    // ...except for property the exception does not cover (26 CFR 1.48-13(e)(1)), and Section M.
    const notEligible = [
      energy({ section: "microgrid_controller", basis: 100_000 }),
      energy({ section: "solar", basis: 100_000, kind: "illumination" }),
      hydrogen,
    ];
    for (const credit of notEligible) {
      const waits = copyOf(credit, under1Mw);
      expect(waits.waiting).toBe(true);
      expect(waits.missing).toEqual([PWA_KEY]);
      expect(copyOf(credit, under1Mw, {}, [PWA_FOR_PROPERTY]).waiting).toBe(false);
    }

    const under1MwOnly = copyOf(geothermal, {
      constructionBegan: "2024-06-01",
      netOutputUnder1Mw: "yes",
      prevailingWage: "no",
    });
    expect(under1MwOnly.total).toBe(30_000);
  });

  it("3468-F25: above 5,000 kW AC the interconnection cost leaves the basis; 5,000 kW AC keeps it", () => {
    const sixMw = {
      interconnectionProperty: true,
      capacity: { solar: { dcKw: 6_500, acKw: 6_000 } },
    };
    const partV = { part: "clean_electricity" as const, investment: { facilityBasis: 100_000 } };
    // The cost is asked first: the property fact waits.
    expect(copyOf(partV, sixMw).waiting).toBe(true);

    // $100,000 with $20,000 of interconnection property: 6% of $80,000 = $4,800, box 3e unchecked.
    const overPartV = copyOf(partV, { ...sixMw, interconnectionCost: 20_000 });
    expect(overPartV.waiting).toBe(false);
    expect(overPartV.cell("part5.1a")).toBe(80_000);
    expect(overPartV.cell("part1.3e_qualified_interconnection_property")).toBeUndefined();
    expect(overPartV.total).toBe(4_800);

    const overHybridPartVI = copyOf(
      energy({ section: "solar", basis: 100_000, kind: "electricity_or_heat" }),
      {
        interconnectionProperty: true,
        interconnectionCost: 10_000,
        capacity: { solar: { dcKw: 3_500, acKw: 3_000 }, windAcKw: 2_001 },
      },
    );
    expect(overHybridPartVI.total).toBe(5_400);

    // A cost above the basis it is part of is a gap.
    const tooMuch = copyOf(partV, { ...sixMw, interconnectionCost: 120_000 });
    expect(tooMuch.total).toMatchObject({ unsupported: true });

    const atLimit = copyOf(
      energy({ section: "solar", basis: 100_000, kind: "electricity_or_heat" }),
      {
        interconnectionProperty: true,
        interconnectionCost: 10_000,
        capacity: { solar: { dcKw: 5_500, acKw: 5_000 } },
      },
    );
    expect(atLimit.total).toBe(6_000);
  });

  it("3468-F26: excluded Part VI types take the interconnection cost out of the basis; eligible ones keep it", () => {
    const excludedCases = [
      energy({ section: "geothermal_heat_pump", basis: 10_000 }),
      energy({ section: "biogas", basis: 10_000 }),
      energy({ section: "microgrid_controller", basis: 10_000 }),
      energy({ section: "solar", basis: 10_000, kind: "illumination" }),
    ];
    for (const part of excludedCases) {
      expect(copyOf(part, { interconnectionProperty: true }).waiting).toBe(true);
      // $10,000 with $2,000 of interconnection property: 6% of $8,000 = $480.
      const copy = copyOf(part, { interconnectionProperty: true, interconnectionCost: 2_000 });
      expect(copy.total).toBe(480);
      expect(copy.cell("part1.3e_qualified_interconnection_property")).toBeUndefined();
    }
    const hydrogen = copyOf(energy({ section: "clean_hydrogen", basis: 10_000, tier: "d" }), {
      interconnectionProperty: true,
      interconnectionCost: 2_000,
    });
    expect(hydrogen.total).toBe(480);

    const thermalStorage = copyOf(energy({ section: "energy_storage", basis: 10_000 }), {
      interconnectionProperty: true,
      interconnectionCost: 2_000,
      capacity: { storage: { powerKw: 10, storageKwh: 50, thermal: true } },
    });
    expect(thermalStorage.total).toBe(480);

    // Line 5a alone cannot take it; with line 5f the cost is on line 5f (part-vi-energy-credit-under-section::b05).
    const before2008 = copyOf(
      energy({ section: "fuel_cell", before2008: { basis: 10_000, capacityKw: 2 } }),
      { interconnectionProperty: true },
    );
    expect(before2008.waiting).toBe(true);
    const both = copyOf(
      energy({
        section: "fuel_cell",
        before2008: { basis: 10_000, capacityKw: 2 },
        after2008: { basis: 10_000, capacityKw: 2 },
      }),
      { interconnectionProperty: true },
    );
    expect(both.waiting).toBe(false);
    expect(both.cell("part1.3e_qualified_interconnection_property")).toBe(true);

    const electricalStorage = copyOf(energy({ section: "energy_storage", basis: 10_000 }), {
      interconnectionProperty: true,
      capacity: { storage: { powerKw: 10, storageKwh: 50, thermal: false } },
    });
    expect(electricalStorage.total).toBe(600);

    const fuelCellAfter2008 = copyOf(
      energy({ section: "fuel_cell", after2008: { basis: 10_000, capacityKw: 2 } }),
      { interconnectionProperty: true },
    );
    expect(fuelCellAfter2008.total).toBe(600);
  });
});

describe("Part VII, rehabilitation", () => {
  const investment: RehabilitationInvestment = {
    priorConservationDeduction: true,
    priorNpsNumber: "00000",
    measuringPeriod: { begin: "2020-01-01", end: "2021-12-31" },
    adjustedBasis: 100_000,
    expendituresInMeasuringPeriod: 150_000,
    qualifiedExpenditures: 150_000,
    npsProjectNumber: "NPS-1",
    certificationDate: "2025-02-01",
  };
  const credit = (overrides: Partial<RehabilitationInvestment> = {}) => ({
    part: "rehabilitation" as const,
    investment: { ...investment, ...overrides },
  });

  it("line 1j is 4% of line 1g in each of the five years", () => {
    const copy = copyOf(credit(), { placedInService: "2021-01-15" });
    expect(copy.cell("part7.1j")).toBe(6_000);
    expect(copy.cell("part7.3")).toBe(6_000);
    expect(copy.cell("part7.1a_prior_170h_deduction_yes")).toBe(true);
    expect(copy.cell("part7.1k_i_nps_project_number")).toBe("NPS-1");
    expect(inRatablePeriod("2020-12-31")).toBe(false);
    expect(inRatablePeriod("2021-01-01")).toBe(true);
    expect(inRatablePeriod("2025-12-31")).toBe(true);
  });

  it("substantially rehabilitated: more than the greater of $5,000 and the adjusted basis", () => {
    expect(
      substantiallyRehabilitated({ ...investment, expendituresInMeasuringPeriod: 100_000 }),
    ).toBe(false);
    expect(
      substantiallyRehabilitated({ ...investment, expendituresInMeasuringPeriod: 100_001 }),
    ).toBe(true);
    expect(
      substantiallyRehabilitated({
        ...investment,
        adjustedBasis: 0,
        expendituresInMeasuringPeriod: 5_000,
      }),
    ).toBe(false);
    expect(
      copyOf(
        credit({
          measuringPeriod: { begin: "2023-07-01", end: "2025-06-30" },
          expendituresInMeasuringPeriod: 100_000,
        }),
      ).cell("part7.1j"),
    ).toBe(0);
  });

  it("3468-F60: substantial rehabilitation validates measuringPeriod order, 24/60-month cap, and placedInService tax year", () => {
    // Reversed dates (begin > end) -> $0.
    expect(
      copyOf(credit({ measuringPeriod: { begin: "2025-06-01", end: "2025-05-01" } })).cell(
        "part7.1j",
      ),
    ).toBe(0);
    // Over 24 months without phasedRehabilitation -> $0.
    expect(
      copyOf(credit({ measuringPeriod: { begin: "2023-01-01", end: "2025-01-01" } })).cell(
        "part7.1j",
      ),
    ).toBe(0);
    // 48 months with phasedRehabilitation: true -> qualifies ($6,000).
    expect(
      copyOf(
        credit({
          phasedRehabilitation: true,
          measuringPeriod: { begin: "2021-07-01", end: "2025-06-30" },
        }),
      ).cell("part7.1j"),
    ).toBe(6_000);
    // Over 60 months even with phasedRehabilitation: true -> $0.
    expect(
      copyOf(
        credit({
          phasedRehabilitation: true,
          measuringPeriod: { begin: "2019-01-01", end: "2025-05-31" },
        }),
      ).cell("part7.1j"),
    ).toBe(0);
    // Measuring period ends outside placedInService tax year -> $0.
    expect(
      copyOf(credit({ measuringPeriod: { begin: "2022-01-01", end: "2023-12-31" } }), {
        placedInService: "2025-06-01",
      }).cell("part7.1j"),
    ).toBe(0);
  });

  it("3468-F61: late NPS certification populates lines 1k(i)-(iii) even when 5-year ratable period has ended (line 1j = $0)", () => {
    const late = copyOf(
      credit({
        measuringPeriod: { begin: "2019-01-01", end: "2020-12-31" },
        npsProjectNumber: "NPS-LATE",
        certificationDate: "2025-04-15",
      }),
      { placedInService: "2020-06-01" },
      { passThroughEin: "00-1234567" },
    );
    expect(late.cell("part7.1j")).toBe(0);
    expect(late.cell("part7.1k_i_nps_project_number")).toBe("NPS-LATE");
    expect(late.cell("part7.1k_iii_nps_certification_date")).toBe("04/15/2025");
    expect(late.cell("part7.1k_ii_pass_through_entity_ein")).toBe("00-1234567");
  });

  it("a building not in service with the section 47(d)(5) election is a gap", () => {
    const copy = copyOf(credit({ progressExpenditureElection: true }), {
      placedInService: "2026-03-01",
    });
    expect(copy.total).toMatchObject({ unsupported: true });
  });
});

describe("a lessee's credit cannot be transferred (3800-F22)", () => {
  /*
   * "Energy credit, section 48, Form 3468, Part VI, but not including the
   * credit under section 50(d)(5) and Regulations section 1.48-4"
   * (irs-3800-inst-2025::sec::transfer-of-eligible-credits-under-section-6418::b01;
   * 26 CFR 1.6418-2(a)(4)(iii)).
   */
  const lessee = {
    lessorName: "Ridgeline Solar Leasing LLC",
    lessorAddress: "100 Main St, Reno, NV 89501",
    propertyDescription: "Rooftop solar array",
    amountTreatedAsAcquired: 100_000,
    incomeInclusion: 0,
  };
  const transfer = { direction: "sold" as const, amount: 30_000, registrationNumber: "REG-48" };

  it("a lessee's section 48 credit with a transfer is a gap", () => {
    const copy = copyOf(
      energy({ section: "geothermal", basis: 100_000 }),
      { lessee },
      { transfer },
    );
    expect(copy.total).toMatchObject({ unsupported: true });
  });

  it("the owner's section 48 credit may be transferred", () => {
    const copy = copyOf(energy({ section: "geothermal", basis: 100_000 }), {}, { transfer });
    expect(typeof copy.total).toBe("number");
  });
});
