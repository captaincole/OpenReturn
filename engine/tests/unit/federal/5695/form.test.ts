/*
 * Form 5695 on a whole return: who files, the branches the barmellin scenario
 * does not take, the joint occupancy limits, the cases the engine does not
 * print, and Schedule 3 line 5a. The synthetic barmellin scenario is the base.
 */

import { describe, expect, it } from "vitest";
import {
  CLEAN_ENERGY_CARRYFORWARD_KEY,
  HOME_ENERGY_KEYS,
  makeCleanEnergyPropertyFactKey,
  makeEnergyInvoiceFactKey,
  type CleanEnergyPropertyFactValue,
  type EnergyHomeAddress,
  type EnergyImprovementItem,
  type EnergyInvoiceFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../src/index.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { barmellinScenario as base } from "../../../scenarios/synthetic/barmellin/index.js";
import { morganScenario as morgan } from "../../../scenarios/synthetic/morgan/index.js";

const isHomeEnergy = (fact: TaxFactRow) => fact.category === "home_energy";
const otherFacts = base.facts.filter((fact) => !isHomeEnergy(fact));
const template = base.facts.find(isHomeEnergy)!;

const row = (key: string, value: unknown): TaxFactRow => ({
  ...template,
  id: `f-${key}`,
  key,
  value,
});
const property = (slug: string, value: CleanEnergyPropertyFactValue) =>
  row(makeCleanEnergyPropertyFactKey(slug), value);
const invoice = (
  slug: string,
  items: EnergyImprovementItem[],
  extra: Partial<EnergyInvoiceFactValue> = {},
) => row(makeEnergyInvoiceFactKey(slug), { vendorName: slug, items, ...extra });
const answers = (overrides: Partial<Record<keyof typeof HOME_ENERGY_KEYS, boolean>> = {}) =>
  Object.entries({
    mainHomeInUs: true,
    originalUser: true,
    ownsMainHome: true,
    lastsFiveYears: true,
    newConstruction: false,
    placedInServiceByYou: true,
    auditQualifies: true,
    ...overrides,
  }).map(([name, value]) => row(HOME_ENERGY_KEYS[name as keyof typeof HOME_ENERGY_KEYS], value));

/* The W-2 with other wages, for a smaller tax. */
const withWages = (box1: number): TaxFactRow[] =>
  otherFacts.map((fact) =>
    fact.category === "wages"
      ? { ...fact, value: { ...(fact.value as W2FactValue), box1, box3: box1, box5: box1 } }
      : fact,
  );

function evaluate(
  extra: TaxFactRow[],
  facts: TaxFactRow[] = otherFacts,
  decisions: AIDecisionRow[] = base.decisions,
) {
  const result = evaluateScenario({
    filing: { id: "form-5695-test", taxYear: base.taxYear },
    facts: [...facts, ...extra],
    decisions,
    authEmail: null,
  });
  const form = result.forms.get("form-5695");
  const value = (formId: string, id: string) => {
    const found = result.forms
      .get(formId)
      ?.fields.find((field) => field.fieldId === `${formId}.${id}`);
    const res = found?.result as
      { ok: boolean; value?: unknown; unsupported?: boolean } | undefined;
    if (!res) return "absent";
    if (res.ok) return res.value;
    return res.unsupported ? "unsupported" : undefined;
  };
  return {
    files: form?.mustFile.ok ? form.mustFile.value : undefined,
    missing: form?.missingInputs ?? [],
    line: (id: string) => value("form-5695", id),
    schedule3: (id: string) => value("schedule-3", id),
    of: value,
  };
}

const door = (cost: number, qmid = "D1A1"): EnergyImprovementItem => ({
  kind: "exterior_door",
  cost,
  qmid,
});
const ac = (cost: number, extra: Partial<EnergyImprovementItem> = {}): EnergyImprovementItem => ({
  kind: "central_air_conditioner",
  cost,
  qmid: "C1A1",
  ...extra,
});

describe("with none of the form's facts", () => {
  it("does not file, and Schedule 3 line 5a is blank, not a gap", () => {
    const result = evaluate([]);
    expect(result.files).not.toBe(true);
    expect([undefined, "absent"]).toContain(result.schedule3("0.line.5a"));
  });
});

describe("Part I: a carryforward from 2024 only", () => {
  // "Note: Skip lines 1 through 11 if you only have a credit carryforward from 2024."
  const result = evaluate([row(CLEAN_ENERGY_CARRYFORWARD_KEY, 1_250)]);

  it("files with lines 12 through 15, and lines 1 through 11 blank", () => {
    expect(result.files).toBe(true);
    expect(["0.line.6a", "0.line.11", "0.header.home_address"].map(result.line)).toEqual([
      undefined,
      undefined,
      undefined,
    ]);
    expect(["0.line.12", "0.line.13", "0.line.15"].map(result.line)).toEqual([1_250, 1_250, 1_250]);
    expect(result.line("0.line.16")).toBeUndefined();
  });

  it("sends line 15 to Schedule 3 line 5a", () => {
    expect(result.schedule3("0.line.5a")).toBe(1_250);
    expect(result.schedule3("0.line.8")).toBe(1_250);
  });

  it("a gap in a credit the worksheet subtracts is a gap on line 14 and Schedule 3 line 5a", () => {
    const foreignTax = decisionRow({
      userId: base.userId,
      taxYear: base.taxYear,
      key: "decisions.scope.must_file_1116",
      decision: true,
      rationale: "test",
    });
    const gap = evaluate([row(CLEAN_ENERGY_CARRYFORWARD_KEY, 1_250)], otherFacts, [
      ...base.decisions,
      foreignTax,
    ]);
    expect(gap.line("0.line.14")).toBe("unsupported");
    expect(gap.schedule3("0.line.5a")).toBe("unsupported");
  });
});

describe("Part I branches", () => {
  it("a battery under 3 kWh: line 5a No, line 5b blank, nothing to credit", () => {
    const result = evaluate([
      property("small", { kind: "battery_storage", cost: 1_800, capacityKwh: 2.5 }),
    ]);
    expect(["0.line.5a_yes", "0.line.5a_no", "0.line.5b"].map(result.line)).toEqual([
      false,
      true,
      undefined,
    ]);
    expect(["0.line.6a", "0.line.6b", "0.line.13", "0.line.15"].map(result.line)).toEqual([
      0, 0, 0, 0,
    ]);
  });

  it("a fuel cell not at the main home: line 7a No, lines 7b through 11 blank", () => {
    const result = evaluate([
      property("cell", { kind: "fuel_cell", cost: 6_000, capacityKw: 2, mainHomeInUs: false }),
    ]);
    expect(result.line("0.line.7a_no")).toBe(true);
    expect(
      ["0.line.7b_street", "0.line.8", "0.line.10_kw_result", "0.line.11"].map(result.line),
    ).toEqual([undefined, undefined, undefined, undefined]);
  });

  it("a fuel cell with no capacity waits and asks for the fact", () => {
    const key = makeCleanEnergyPropertyFactKey("cell");
    const result = evaluate([
      property("cell", { kind: "fuel_cell", cost: 6_000, mainHomeInUs: true }),
    ]);
    expect(result.missing).toContain(key);
    expect(["0.line.8", "0.line.10_kw_result", "0.line.13"].map(result.line)).toEqual([
      6_000,
      undefined,
      undefined,
    ]);
  });

  it("a fuel cell limited by its capacity: line 11 is line 10", () => {
    const result = evaluate([
      property("cell", { kind: "fuel_cell", cost: 20_000, capacityKw: 3.2, mainHomeInUs: true }),
    ]);
    expect(["0.line.9", "0.line.10_whole_kw", "0.line.10_decimal_kw"].map(result.line)).toEqual([
      6_000, 3, 0,
    ]);
    expect(["0.line.10_kw_result", "0.line.11"].map(result.line)).toEqual([3_000, 3_000]);
  });

  it("no tax: line 14 and line 15 are -0-, and line 16 carries all of line 13", () => {
    const result = evaluate(
      [property("roof", { kind: "solar_electric", cost: 10_000 })],
      withWages(12_000),
    );
    expect(["0.line.13", "0.line.14", "0.line.15", "0.line.16"].map(result.line)).toEqual([
      3_000, 0, 0, 3_000,
    ]);
  });

  /*
   * Line 14 with a qualifying child: "Include the amount in ... Schedule 8812
   * ... Credit Limit Worksheet B, line 14, instead of the amount from Form 1040
   * ... line 19" (irs-5695-inst-2025::sec::residential-clean-energy-credit-limit::b02).
   * The base is morgan: joint, two children under 17, Form 1040 line 18 $16,248,
   * Schedule 8812 line 12 $4,400. Worksheet B line 14 is $4,400 less the $3,400
   * of additional credit (2 x $1,700) = $1,000, so line 14 is $16,248 - $1,000.
   */
  describe("line 14 with a qualifying child: Credit Limit Worksheet B line 14", () => {
    const withChildren = (cost: number) => {
      const solar: TaxFactRow = {
        ...morgan.facts[0]!,
        id: "f-solar",
        category: "home_energy",
        key: makeCleanEnergyPropertyFactKey("solar"),
        value: { kind: "solar_electric", cost },
      };
      return evaluate([solar], morgan.facts, morgan.decisions);
    };

    it("$60,000 of solar: line 14 is $15,248, and the child tax credit becomes additional", () => {
      const result = withChildren(60_000);
      expect(["0.line.13", "0.line.14", "0.line.15", "0.line.16"].map(result.line)).toEqual([
        18_000, 15_248, 15_248, 2_752,
      ]);
      expect(result.schedule3("0.line.5a")).toBe(15_248);
      // Schedule 8812 line 13 (Worksheet A) subtracts Schedule 3 line 5a: $16,248 - $15,248.
      expect(result.of("schedule-8812", "0.line.13_credit_limit_worksheet_a")).toBe(1_000);
      expect(result.of("schedule-8812", "1.line.27_additional_child_tax_credit")).toBe(3_400);
      expect(["line.19", "line.22", "line.28"].map((id) => result.of("form-1040", id))).toEqual([
        1_000, 0, 3_400,
      ]);
    });

    it("$20,000 of solar: line 15 is line 13, and the whole child tax credit stays on line 19", () => {
      const result = withChildren(20_000);
      expect(["0.line.13", "0.line.14", "0.line.15", "0.line.16"].map(result.line)).toEqual([
        6_000,
        15_248,
        6_000,
        undefined, // "If line 15 is less than line 13": it is not, so no carryforward
      ]);
      expect(result.of("schedule-8812", "0.line.13_credit_limit_worksheet_a")).toBe(10_248);
      expect(["line.19", "line.22"].map((id) => result.of("form-1040", id))).toEqual([
        4_400, 5_848,
      ]);
    });
  });

  it("a battery with no capacity asks for the fact", () => {
    const key = makeCleanEnergyPropertyFactKey("battery");
    const result = evaluate([property("battery", { kind: "battery_storage", cost: 9_000 })]);
    expect(result.missing).toContain(key);
    expect(result.line("0.line.6a")).toBeUndefined();
  });
});

describe("Part II: joint occupancy and the yearly limits", () => {
  it("line 28: $1,200 times the share the taxpayer paid when line 27 is over $1,200", () => {
    // 22d 600, 23d 600, 24d 600 → 27 is 1,800. She paid 10,000 of 15,000: 1,200 x 2/3 = 800.
    const result = evaluate([
      invoice("mech", [
        ac(4_000, { totalPaidByAllOccupants: 9_000 }),
        { kind: "water_heater", cost: 3_000, qmid: "G1A1" },
        { kind: "furnace_boiler", cost: 3_000, qmid: "F1A1" },
      ]),
      ...answers(),
    ]);
    // 22d: 30% of 4,000 is 1,200 → 600; 600 x 4,000 / 9,000 = 267.
    expect(result.line("2.line.22d")).toBe(267);
    expect(result.line("3.line.27")).toBe(1_467);
    expect(result.line("3.line.28")).toBe(800);
    expect(result.line("3.line.32a")).toBe(true);
  });

  it("an occupant's share under the limit keeps 30% of the taxpayer's cost", () => {
    // All occupants: 30% of 1,500 is 450, under $600: no allocation.
    const result = evaluate([
      invoice("ac", [ac(1_000, { totalPaidByAllOccupants: 1_500 })]),
      ...answers(),
    ]);
    expect(result.line("2.line.22d")).toBe(300);
  });

  it("line 32b: a condominium association's invoice", () => {
    const result = evaluate([
      invoice("hoa", [door(1_000)], { condoOrCoopShare: true }),
      ...answers(),
    ]);
    expect(result.line("1.line.19c")).toBe(250);
    expect(result.line("3.line.32b")).toBe(true);
  });

  it("line 17e Yes: lines 18a through 20d stay blank", () => {
    const result = evaluate([
      invoice("doors", [door(1_000)]),
      ...answers({ newConstruction: true }),
    ]);
    expect(result.line("1.line.17e_yes")).toBe(true);
    expect(["1.line.19a", "1.line.19c", "3.line.27"].map(result.line)).toEqual([
      undefined,
      undefined,
      undefined,
    ]);
  });

  it("decision 5695-2: property related to building the home counts on no Part II line", () => {
    const result = evaluate([
      invoice("builder", [door(1_000), ac(3_000, { relatedToHomeConstruction: true })]),
      ...answers({ newConstruction: true }),
    ]);
    expect(result.missing).not.toContain(makeEnergyInvoiceFactKey("builder"));
    expect(["1.line.19a", "2.line.22a", "2.line.22d", "3.line.27"].map(result.line)).toEqual([
      undefined,
      undefined,
      undefined,
      undefined,
    ]);
  });

  it("decision 5695-2: a later air conditioner in a new home still counts", () => {
    const result = evaluate([
      invoice("builder", [door(1_000)]),
      invoice("hvac", [ac(3_000, { relatedToHomeConstruction: false })]),
      ...answers({ newConstruction: true }),
    ]);
    expect(["2.line.22d", "3.line.27", "3.line.28"].map(result.line)).toEqual([600, 600, 600]);
  });

  it("line 17e Yes: Section B property waits for its construction answer", () => {
    const result = evaluate([
      invoice("builder", [door(1_000)]),
      invoice("hvac", [ac(3_000)]),
      ...answers({ newConstruction: true }),
    ]);
    expect(result.missing).toContain(makeEnergyInvoiceFactKey("hvac"));
    expect(result.missing).not.toContain(makeEnergyInvoiceFactKey("builder"));
  });

  it("line 21b No: Section B is skipped, but the audit of the main home counts (line 26)", () => {
    const result = evaluate([
      invoice("mixed", [ac(3_000), { kind: "home_energy_audit", cost: 600 }]),
      ...answers({ placedInServiceByYou: false }),
    ]);
    expect(result.line("2.line.21b_no")).toBe(true);
    expect(["2.line.22a", "2.line.22d"].map(result.line)).toEqual([undefined, undefined]);
    expect(["3.line.26a_yes", "3.line.26b", "3.line.26c"].map(result.line)).toEqual([
      true,
      600,
      150,
    ]);
  });

  it("a door with no QMID asks for its invoice", () => {
    const result = evaluate([
      invoice("doors", [{ kind: "exterior_door", cost: 1_000 }]),
      ...answers(),
    ]);
    expect(result.missing).toContain(makeEnergyInvoiceFactKey("doors"));
  });
});

describe("Part II: enabling property (line 25)", () => {
  const panel = (cost: number, qmid: string): EnergyImprovementItem => ({
    kind: "enabling_property",
    cost,
    qmid,
    enables: ["central_air_conditioner"],
  });

  it("line 25a No: lines 25b through 25e stay blank", () => {
    const result = evaluate([
      invoice("panel", [ac(2_000), panel(1_500, "E1A1")]),
      ...answers(),
      row(HOME_ENERGY_KEYS.enablingBothIn2025, false),
    ]);
    expect(
      ["2.line.25a_no", "2.line.25b_code_1", "2.line.25c", "2.line.25e"].map(result.line),
    ).toEqual([true, undefined, undefined, undefined]);
  });

  it("asks line 25a when enabling property is recorded", () => {
    const result = evaluate([invoice("panel", [ac(2_000), panel(1_500, "E1A1")]), ...answers()]);
    expect(result.missing).toContain(HOME_ENERGY_KEYS.enablingBothIn2025);
  });

  it("code B for a central air conditioner; a third QMID has no box", () => {
    const result = evaluate([
      invoice("panel", [ac(2_000), panel(900, "E1A1"), panel(800, "E1A2"), panel(700, "E1A3")]),
      ...answers(),
      row(HOME_ENERGY_KEYS.enablingBothIn2025, true),
    ]);
    expect(["2.line.25b_code_1", "2.line.25c", "2.line.25e"].map(result.line)).toEqual([
      "B",
      2_400,
      600,
    ]);
    expect(result.line("2.line.25d_i_mfr_id")).toBe("E1A1");
    expect(result.line("2.line.25d_ii_mfr_id")).toBe("unsupported");
  });
});

describe("Part II: line 21c homes", () => {
  const home = (number: number): EnergyHomeAddress => ({
    street: `${number} Pine St`,
    city: "Ely",
    state: "NV",
    zip: "89301",
  });

  it("a fifth home has no row", () => {
    const result = evaluate([
      ...[1, 2, 3, 4, 5].map((number) =>
        invoice(`home-${number}`, [ac(1_000)], { home: home(number) }),
      ),
      ...answers(),
      row(HOME_ENERGY_KEYS.residenceInUs, true),
    ]);
    expect(result.line("2.line.21c_home3_street")).toBe("3 Pine St");
    expect(result.line("2.line.21c_home4_street")).toBe("unsupported");
  });
});
