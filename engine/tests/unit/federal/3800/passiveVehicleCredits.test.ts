/*
 * Form 3800 lines 1s, 1y and 1aa with a K-1 credit (codes AO, AY, AZ) next to
 * Form 8911 or Form 8936: the K-1 credit keeps its entity's passive answer and
 * EIN, so a passive one goes in column (d) and through Form 8582-CR
 * (irs-3800-face-2025::sec::face-part-i::b01; section 469(a), (d)(2)). The
 * synthetic elayne (Form 8936) and pevara (Form 8911) scenarios are the bases.
 */

import { describe, expect, it } from "vitest";
import {
  CLEAN_VEHICLE_KEYS,
  makeCleanVehicleFactKey,
  makeK1HoldingFactKey,
  makePartnershipK1FactKey,
  makeRefuelingPropertyFactKey,
  makeRentalFactKey,
  type K1HoldingFactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../src/index.js";
import { ELAYNE_NEW_VEHICLE } from "../../../scenarios/synthetic/elayne/facts.js";
import { elayneScenario } from "../../../scenarios/synthetic/elayne/index.js";
import { GARAGE_CHARGER } from "../../../scenarios/synthetic/pevara/facts.js";
import { pevaraScenario } from "../../../scenarios/synthetic/pevara/index.js";

type Scenario = typeof elayneScenario;

const ENTITY = "ironbark-fleet";
const K1_KEY = makePartnershipK1FactKey(ENTITY);
const EIN = "00-0093800";

const rowOf =
  (base: Scenario) =>
  (category: string, key: string, value: unknown): TaxFactRow => ({
    ...base.facts[0]!,
    id: `f-${key}`,
    category,
    key,
    value,
  });

/* A partnership K-1 with one box 15 credit, and the owner's holding answers. */
function k1Facts(base: Scenario, code: string, amount: number, materiallyParticipated: boolean) {
  const row = rowOf(base);
  const holding: K1HoldingFactValue = {
    owner: "taxpayer",
    materiallyParticipated,
    allInvestmentAtRisk: true,
    partnershipBasisAtStart: 10_000,
  };
  return [
    row("k1", K1_KEY, {
      form: "1065",
      entityName: "Ironbark Fleet Partners LP",
      entityEin: EIN,
      boxes: [{ box: "15", code, amount }],
    }),
    row("k1", makeK1HoldingFactKey(ENTITY), holding),
  ];
}

function factsWith(base: Scenario, changes: Record<string, unknown>, extra: TaxFactRow[]) {
  const kept = base.facts.map((fact) =>
    fact.key in changes ? { ...fact, value: changes[fact.key] } : fact,
  );
  return [...kept, ...extra];
}

function evaluate(base: Scenario, facts: TaxFactRow[]) {
  const result = evaluateScenario({
    filing: { id: "form-3800-passive-vehicle-test", taxYear: base.taxYear },
    facts,
    decisions: base.decisions,
    authEmail: null,
  });
  const files = (formId: string) => {
    const form = result.forms.get(formId);
    return form?.mustFile.ok ? form.mustFile.value : undefined;
  };
  const field = (formId: string, id: string) =>
    result.forms.get(formId)?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
  const value = (formId: string, id: string) => {
    const found = field(formId, id);
    return found?.ok ? found.value : undefined;
  };
  return { files, field, value };
}

const NEW_VEHICLE = makeCleanVehicleFactKey("aurelle-ridgeline");

/* Elayne's new vehicle at 40% business use ($3,000 on Form 8936 line 6), with a K-1 code AY credit. */
function vehicleReturn(amount: number, materiallyParticipated: boolean) {
  const base = elayneScenario;
  const facts = factsWith(
    base,
    { [NEW_VEHICLE]: { ...ELAYNE_NEW_VEHICLE, businessUsePercent: 40 } },
    [
      ...k1Facts(base, "AY", amount, materiallyParticipated),
      rowOf(base)("other", CLEAN_VEHICLE_KEYS.k1Credits, { newVehicleCodeAY: amount }),
    ],
  );
  return evaluate(base, facts);
}

describe("a K-1 new clean vehicle credit (code AY) next to Form 8936", () => {
  it("a passive owner's credit goes in column (d) and Form 8582-CR files; the own vehicle stays in column (e)", () => {
    const run = vehicleReturn(7_500, false);
    expect(run.value("form-8936", "0.line.8_business_investment_use_credit")).toBe(10_500);
    expect(run.files("form-8582-cr")).toBe(true);
    expect(run.value("form-3800", "2.part3.1y_form_8936_part_ii_col_d")).toBe(7_500);
    expect(run.value("form-3800", "2.part3.1y_form_8936_part_ii_col_e")).toBe(3_000);
    expect(run.value("form-3800", "2.part3.1y_form_8936_part_ii_col_c")).toBe(EIN);
    // No passive income: Form 8582-CR allows none of it, so column (g) is the vehicle's $3,000.
    expect(run.value("form-8582-cr", "1.line.37_passive_activity_credit_allowed")).toBe(0);
    expect(run.value("form-3800", "2.part3.1y_form_8936_part_ii_col_g")).toBe(3_000);
  });

  it("a nonpassive owner's credit joins the vehicle's in column (e)", () => {
    const run = vehicleReturn(7_500, true);
    expect(run.value("form-3800", "2.part3.1y_form_8936_part_ii_col_d")).toBeUndefined();
    expect(run.value("form-3800", "2.part3.1y_form_8936_part_ii_col_e")).toBe(10_500);
  });
});

const GARAGE = makeRefuelingPropertyFactKey("garage-charger");

describe("a K-1 refueling property credit (code AO) next to Form 8911", () => {
  it("a passive owner's credit goes in column (d); the own charger's business part stays in column (e)", () => {
    const base = pevaraScenario as Scenario;
    const mixed = { ...GARAGE_CHARGER, businessUsePercent: 40, meetsPwaRequirements: false };
    const facts = factsWith(base, { [GARAGE]: mixed }, k1Facts(base, "AO", 1_200, false));
    const run = evaluate(base, facts);
    expect(run.value("form-8911", "0.line.3_business_investment_use_credit")).toBe(1_300);
    expect(run.files("form-8582-cr")).toBe(true);
    expect(run.value("form-3800", "2.part3.1s_form_8911_part_i_col_d")).toBe(1_200);
    expect(run.value("form-3800", "2.part3.1s_form_8911_part_i_col_e")).toBe(100);
  });
});

describe("the taxpayer's own vehicle or charger in a passive activity", () => {
  const COURIER = { name: "Courier route", rentalRealEstate: false };

  it("a passive vehicle's business credit goes in column (d) and Form 8582-CR files", () => {
    const base = elayneScenario;
    const vehicle = {
      ...ELAYNE_NEW_VEHICLE,
      businessUsePercent: 40,
      passive: true,
      passiveActivity: COURIER,
    };
    const run = evaluate(base, factsWith(base, { [NEW_VEHICLE]: vehicle }, []));
    expect(run.value("form-8936", "0.line.6_business_use_credit_schedule_a")).toBe(3_000);
    expect(run.files("form-8582-cr")).toBe(true);
    expect(run.value("form-3800", "2.part3.1y_form_8936_part_ii_col_d")).toBe(3_000);
    expect(run.value("form-3800", "2.part3.1y_form_8936_part_ii_col_e")).toBeUndefined();
  });

  it("a passive charger's business part goes in column (d)", () => {
    const base = pevaraScenario as Scenario;
    const charger = {
      ...GARAGE_CHARGER,
      businessUsePercent: 40,
      meetsPwaRequirements: false,
      passive: true,
      passiveActivity: COURIER,
    };
    const run = evaluate(base, factsWith(base, { [GARAGE]: charger }, []));
    expect(run.files("form-8582-cr")).toBe(true);
    expect(run.value("form-3800", "2.part3.1s_form_8911_part_i_col_d")).toBe(100);
  });

  it("the answer is asked when the return has an activity that can be passive", () => {
    const base = elayneScenario;
    const vehicle = { ...ELAYNE_NEW_VEHICLE, businessUsePercent: 40 };
    const rental = rowOf(base)("rental", makeRentalFactKey("lakeside-cabin"), {});
    const result = evaluateScenario({
      filing: { id: "own-vehicle-ask", taxYear: base.taxYear },
      facts: factsWith(base, { [NEW_VEHICLE]: vehicle }, [rental]),
      decisions: base.decisions,
      authEmail: null,
    });
    expect(result.forms.get("form-3800")?.missingInputs).toContain(NEW_VEHICLE);
  });

  it("with no activity that can be passive it is not asked, and the credit stays in column (e)", () => {
    const run = vehicleReturn(0, true);
    expect(run.value("form-3800", "2.part3.1y_form_8936_part_ii_col_e")).toBe(3_000);
  });
});
