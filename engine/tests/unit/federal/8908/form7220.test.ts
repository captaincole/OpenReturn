/*
 * Form 8908 and Form 7220: a multifamily home on line 3 or 4 (the prevailing
 * wage requirements) needs a Form 7220 that covers it (federal/8908/form7220.ts).
 * The synthetic edelle scenario is the base: the four fourplex units are on
 * lines 3 and 4, each with its Form 7220.
 */

import { describe, expect, it } from "vitest";
import {
  makeEnergyEfficientHomeFactKey,
  type EnergyEfficientHomeFactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { needsForm7220 } from "../../../../src/federal/8908/form7220.js";
import { evaluateScenario } from "../../../../src/index.js";
import { isGap, scenarioHarness } from "../../../helpers/scenarioHarness.js";
import { gruenePwa, grueneUnitPwaKey, HOMES } from "../../../scenarios/synthetic/edelle/facts.js";
import { edelleScenario as base } from "../../../scenarios/synthetic/edelle/index.js";

const HOME_KEYS = HOMES.map(([slug]) => makeEnergyEfficientHomeFactKey(slug));
const COMAL_HOME = HOME_KEYS[0]!;
const GRUENE_1 = makeEnergyEfficientHomeFactKey("gruene-unit-1");
const GRUENE_3 = makeEnergyEfficientHomeFactKey("gruene-unit-3");
const homeOf = (key: string) => HOMES[HOME_KEYS.indexOf(key)]![1] as EnergyEfficientHomeFactValue;
const homeWith = (key: string, changes: Partial<EnergyEfficientHomeFactValue>) => ({
  [key]: { ...homeOf(key), ...changes },
});

const { decision, factsWith } = scenarioHarness(base);

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "form-8908-7220-test", taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const field = (formId: string, id: string) =>
    result.forms.get(formId)?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
  const value = (formId: string, id: string) => {
    const found = field(formId, id);
    return found?.ok ? found.value : undefined;
  };
  const files = (formId: string) => {
    const form = result.forms.get(formId);
    return form?.mustFile.ok ? form.mustFile.value : undefined;
  };
  const line = (id: string) => value("form-8908", id);
  const gap = (formId: string, id: string) => isGap(field(formId, id));
  const missing = (formId: string) => result.forms.get(formId)?.missingInputs ?? [];
  return { files, value, line, gap, missing };
}

const L1B = "0.line.1b_single_family_credit";
const L3B = "0.line.3b_multifamily_wage_credit";
const L4B = "0.line.4b_multifamily_wage_zero_energy_credit";
const L5B = "0.line.5b_multifamily_no_wage_credit";
const L8 = "1.line.8_total_energy_efficient_home_credit";
const P3800 = "2.part3.1p_form_8908_col_e";

describe("a home on line 3 or 4", () => {
  it("is figured with the Form 7220 that covers it", () => {
    const out = evaluate(base.facts);
    expect([out.line(L3B), out.line(L4B), out.line(L8)]).toEqual([5000, 10000, 27500]);
    expect(out.files("form-7220")).toBe(true);
    expect(out.missing("form-8908")).toEqual([]);
  });

  it("waits for its Form 7220 and names the fact; lines 1 to 6 and 8 wait", () => {
    const out = evaluate(factsWith({ [grueneUnitPwaKey(3)]: undefined }));
    expect(out.missing("form-8908")).toEqual([grueneUnitPwaKey(3)]);
    expect([out.line(L1B), out.line(L3B), out.line(L4B), out.line(L8)]).toEqual([
      undefined,
      undefined,
      undefined,
      undefined,
    ]);
  });

  it("is a gap on its line and line 8 when the return files no Form 7220", () => {
    const out = evaluate(base.facts, [
      ...base.decisions,
      decision("decisions.scope.must_file_7220", false),
    ]);
    expect([out.gap("form-8908", L3B), out.gap("form-8908", L4B)]).toEqual([true, true]);
    expect(out.gap("form-8908", L8)).toBe(true);
    expect(out.gap("form-3800", P3800)).toBe(true);
    // The lines with no increased credit stay.
    expect([out.line(L1B), out.line(L5B)]).toEqual([2500, 500]);
    expect(out.missing("form-8908")).toEqual([]);
  });

  it("is a gap when its Form 7220 checks another form on line 6", () => {
    const wrong = { ...gruenePwa(3), claimedOn: "7205" as const };
    const out = evaluate(factsWith({ [grueneUnitPwaKey(3)]: wrong }));
    expect(out.gap("form-8908", L4B)).toBe(true);
    expect(out.gap("form-8908", L8)).toBe(true);
    expect(out.gap("form-3800", P3800)).toBe(true);
    expect(out.line(L3B)).toBe(5000);
  });

  it("has no exception: an early home still needs its Form 7220", () => {
    const early = homeWith(GRUENE_3, { substantiallyCompletedOn: "2022-12-01" });
    const out = evaluate(factsWith({ ...early, [grueneUnitPwaKey(3)]: undefined }));
    expect(out.missing("form-8908")).toEqual([grueneUnitPwaKey(3)]);
  });
});

describe("a home with no increased credit", () => {
  it("a multifamily home without prevailing wages is on line 5 with no Form 7220, as before", () => {
    const noWage = homeWith(GRUENE_1, { prevailingWage: false });
    const out = evaluate(factsWith({ ...noWage, [grueneUnitPwaKey(1)]: undefined }));
    expect(out.missing("form-8908")).toEqual([]);
    expect([out.line(L3B), out.line(L5B), out.line(L8)]).toEqual([2500, 1000, 25500]);
    expect(needsForm7220({ key: GRUENE_1, value: noWage[GRUENE_1]! })).toBe(false);
  });

  it("a single-family home needs none, whatever its prevailing wage answer", () => {
    const single = homeWith(COMAL_HOME, { prevailingWage: true });
    const out = evaluate(factsWith(single));
    expect(out.missing("form-8908")).toEqual([]);
    expect(out.line(L1B)).toBe(2500);
    expect(needsForm7220({ key: COMAL_HOME, value: single[COMAL_HOME]! })).toBe(false);
  });
});
