/*
 * Schedule A (Form 8911) on a whole return: who files, one copy for each
 * property, the waits, and Form 8911 reading the schedules. The synthetic
 * doesine scenario is the base; wren (no refueling property) checks that
 * nothing files.
 */

import { describe, expect, it } from "vitest";
import {
  makeRefuelingPropertyFactKey,
  type RefuelingPropertyFactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { scheduleABindings } from "../../../../src/federal/8911-schedule-a/bindings.js";
import catalogJson from "../../../../src/federal/8911-schedule-a/catalog.json";
import { resolveFilingInfo } from "../../../../src/filingInfo.js";
import { evaluateScenario } from "../../../../src/index.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { HOME_CHARGER, STUDIO_CHARGER } from "../../../scenarios/synthetic/doesine/facts.js";
import { doesineScenario as base } from "../../../scenarios/synthetic/doesine/index.js";
import { wrenScenario } from "../../../scenarios/synthetic/wren/index.js";

const SCHEDULE = "form-8911-schedule-a";
const HOME = makeRefuelingPropertyFactKey("home-charger");
const STUDIO = makeRefuelingPropertyFactKey("studio-charger");

const decision = (key: string, value: unknown): AIDecisionRow =>
  decisionRow({
    userId: base.userId,
    taxYear: base.taxYear,
    key,
    decision: value,
    rationale: "test",
  });

/* The base facts with each fact for a key replaced (undefined drops it). */
function factsWith(changes: Record<string, RefuelingPropertyFactValue | undefined>): TaxFactRow[] {
  return base.facts
    .filter((fact) => !(fact.key in changes) || changes[fact.key] !== undefined)
    .map((fact) => (fact.key in changes ? { ...fact, value: changes[fact.key] } : fact));
}

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "schedule-a-8911-test", taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const files = (formId: string) => {
    const form = result.forms.get(formId);
    return form?.mustFile.ok ? form.mustFile.value : undefined;
  };
  const value = (formId: string, id: string) => {
    const found = result.forms
      .get(formId)
      ?.fields.find((each) => each.fieldId === `${formId}.${id}`);
    return found?.result.ok ? found.result.value : undefined;
  };
  const missing = (formId: string) => result.forms.get(formId)?.missingInputs ?? [];
  return { files, value, missing };
}

/* One field of copy `index`, read through the bindings with the return's info. */
function copyField(facts: TaxFactRow[], index: number, id: keyof typeof scheduleABindings) {
  const info = resolveFilingInfo({ facts, decisions: base.decisions });
  return scheduleABindings[id]({}, { ...info, form8911ScheduleACopyIndex: index });
}

describe("the bindings", () => {
  it("bind every catalog field", () => {
    const bound = Object.keys(scheduleABindings).sort();
    const fields = catalogJson.fields
      .map((each) => each.fieldId.slice(`${SCHEDULE}.`.length))
      .sort();
    expect(bound).toEqual(fields);
  });
});

describe("who files Schedule A (Form 8911)", () => {
  it("one Schedule A for each property, and Form 8911 totals them", () => {
    const run = evaluate(base.facts);
    expect(run.files(SCHEDULE)).toBe(true);
    const info = resolveFilingInfo({ facts: base.facts, decisions: base.decisions });
    expect(info.refuelingSchedulesA?.map((sheet) => sheet.factKey)).toEqual([HOME, STUDIO]);
    expect(run.value(SCHEDULE, "0.line.16_business_use_credit")).toBe(150);
    expect(copyField(base.facts, 1, "0.line.16_business_use_credit")).toBe(6420);
    expect(run.value("form-8911", "0.line.1_business_credit_from_schedule_a")).toBe(150 + 6420);
    expect(run.value("form-8911", "0.line.4_personal_credit_from_schedule_a")).toBe(1000);
    expect(run.value("form-8911", "0.header.a_number_of_refueling_properties")).toBe(2);
    expect(run.missing(SCHEDULE)).toEqual([]);
  });

  it("no refueling property: no Schedule A", () => {
    const run = evaluate(wrenScenario.facts, wrenScenario.decisions);
    expect(run.files(SCHEDULE)).toBe(false);
    const info = resolveFilingInfo({
      facts: wrenScenario.facts,
      decisions: wrenScenario.decisions,
    });
    expect(info.refuelingSchedulesA).toBeUndefined();
  });

  it("a property outside an eligible census tract, or placed in service in 2026, has no Schedule A", () => {
    const outside = { ...STUDIO_CHARGER, eligibleCensusTract: false };
    const info = resolveFilingInfo({
      facts: factsWith({ [STUDIO]: outside }),
      decisions: base.decisions,
    });
    expect(info.refuelingSchedulesA?.map((sheet) => sheet.factKey)).toEqual([HOME]);
    const later = { ...HOME_CHARGER, placedInServiceDate: "2026-02-10" };
    const run = evaluate(factsWith({ [STUDIO]: outside, [HOME]: later }));
    expect(run.files(SCHEDULE)).toBe(false);
    expect(run.files("form-8911")).toBe(false);
  });

  it("no Form 8911, no Schedule A; the explicit decisions win", () => {
    const no8911 = [...base.decisions, decision("decisions.scope.must_file_8911", false)];
    expect(evaluate(base.facts, no8911).files(SCHEDULE)).toBe(false);
    const noSchedule = [
      ...base.decisions,
      decision("decisions.scope.must_file_8911_schedule_a", false),
    ];
    const run = evaluate(base.facts, noSchedule);
    expect(run.files(SCHEDULE)).toBe(false);
    // Form 8911 reads only the schedules: with none, no property credit, and the form leaves.
    expect(run.files("form-8911")).toBe(false);
  });

  it("no credit claimed on Form 8911: the form leaves, and Schedule A stays (a known gap)", () => {
    /*
     * A personal-use charger only, and no regular tax: Form 8911 lines 7 and 9 "stop here; do
     * not file this form unless you are claiming a credit on line 3" (irs-8911-face-2025::sec::face-part-ii::b01).
     * Schedule A should leave with it; that needs a form that files only with another form
     * (QUESTIONS.md item 17 and "Pattern change"). No tax amount changes. When the engine
     * can do it, this test expects false for the schedule and no missing inputs.
     */
    const facts = base.facts
      .filter((fact) => fact.key !== STUDIO && fact.category !== "self_employment")
      .map((fact) => {
        if (fact.key === HOME)
          return { ...fact, value: { ...HOME_CHARGER, businessUsePercent: 0 } };
        if (fact.category !== "wages") return fact;
        const w2 = fact.value as Record<string, unknown>;
        return { ...fact, value: { ...w2, box1: 12000, box3: 12000, box5: 12000 } };
      });
    const run = evaluate(facts);
    expect(run.files("form-8911")).toBe(false);
    expect(run.files(SCHEDULE)).toBe(true);
    expect(run.value(SCHEDULE, "0.line.21_personal_use_credit")).toBe(1000);
  });
});

describe("the copies", () => {
  it("Part I of the second copy prints its own property", () => {
    expect(copyField(base.facts, 1, "0.line.2a_property_description")).toBe(
      STUDIO_CHARGER.description,
    );
    expect(copyField(base.facts, 1, "0.line.4_date_construction_began")).toBe("12/05/2022");
    expect(copyField(base.facts, 1, "0.line.3b_i_latitude_decimal")).toBe("656710");
    expect(copyField(base.facts, 1, "0.line.3b_ii_longitude_decimal")).toBe("395980");
    expect(copyField(base.facts, 1, "0.line.9_business_use_percentage")).toBe("100");
    // Construction before January 29, 2023: line 13 "Yes" with no PWA answer.
    expect(copyField(base.facts, 1, "0.line.13_prevailing_wage_yes")).toBe(true);
    expect(copyField(base.facts, 1, "0.line.13_prevailing_wage_no")).toBe(false);
    expect(copyField(base.facts, 1, "0.line.14_tentative_business_credit")).toBe(6420);
    // 100% business use stops at line 16: Part III is blank.
    expect(copyField(base.facts, 1, "0.line.17_main_home_yes")).toBeUndefined();
    expect(copyField(base.facts, 1, "0.line.18_personal_use_cost")).toBeUndefined();
    expect(copyField(base.facts, 1, "0.header.taxpayer_name")).toBe("Doesine Tallmoor");
  });

  it("a copy past the last one is blank", () => {
    expect(copyField(base.facts, 2, "0.line.8_refueling_property_cost")).toBeUndefined();
    expect(copyField(base.facts, 2, "0.header.taxpayer_name")).toBeUndefined();
  });

  it("lines 1 and 2b print only what the fact states: an election number, another owner", () => {
    expect(copyField(base.facts, 0, "0.line.1_irs_registration_number")).toBeUndefined();
    expect(copyField(base.facts, 0, "0.line.2b_i_owner_name")).toBeUndefined();
    const owned = {
      ...STUDIO_CHARGER,
      registrationNumber: "TEST30C00001",
      ownerName: "Sprague Street Properties LLC",
      ownerTin: "00-0089160",
    };
    const facts = factsWith({ [STUDIO]: owned });
    expect(copyField(facts, 1, "0.line.1_irs_registration_number")).toBe("TEST30C00001");
    expect(copyField(facts, 1, "0.line.2b_i_owner_name")).toBe("Sprague Street Properties LLC");
    expect(copyField(facts, 1, "0.line.2b_ii_owner_tin")).toBe("00-0089160");
  });

  it("a home charger with a business part not at the main home checks line 17 'No'", () => {
    const facts = factsWith({ [HOME]: { ...HOME_CHARGER, mainHome: false } });
    expect(copyField(facts, 0, "0.line.17_main_home_no")).toBe(true);
    expect(copyField(facts, 0, "0.line.17_main_home_yes")).toBe(false);
    expect(copyField(facts, 0, "0.line.21_personal_use_credit")).toBeUndefined();
    expect(
      evaluate(facts).value("form-8911", "0.line.4_personal_credit_from_schedule_a"),
    ).toBeUndefined();
  });
});

describe("the waits", () => {
  it("no address and no coordinates: the property waits on Schedule A only", () => {
    const facts = factsWith({
      [HOME]: { ...HOME_CHARGER, address: undefined, latitude: undefined, longitude: undefined },
    });
    const run = evaluate(facts);
    expect(run.missing(SCHEDULE)).toEqual([HOME]);
    expect(run.missing("form-8911")).toEqual([]);
    expect(run.value("form-8911", "0.line.1_business_credit_from_schedule_a")).toBe(6570);
  });

  it("coordinates alone are a location; one coordinate alone is not", () => {
    const coordinatesOnly = { ...HOME_CHARGER, address: undefined };
    expect(evaluate(factsWith({ [HOME]: coordinatesOnly })).missing(SCHEDULE)).toEqual([]);
    const half = { ...coordinatesOnly, longitude: undefined };
    expect(evaluate(factsWith({ [HOME]: half })).missing(SCHEDULE)).toEqual([HOME]);
  });

  it("no construction date or no GEOID: the property waits", () => {
    const noDate = { ...HOME_CHARGER, constructionBeganDate: undefined };
    expect(evaluate(factsWith({ [HOME]: noDate })).missing(SCHEDULE)).toEqual([HOME]);
    const noGeoid = { ...STUDIO_CHARGER, censusTractGeoid: undefined };
    expect(evaluate(factsWith({ [STUDIO]: noGeoid })).missing(SCHEDULE)).toEqual([STUDIO]);
  });

  it("no PWA answer: lines 14 and 16 and Form 8911 line 1 wait; the rest of the copy prints", () => {
    const facts = factsWith({ [HOME]: { ...HOME_CHARGER, meetsPwaRequirements: undefined } });
    const run = evaluate(facts);
    expect(run.missing(SCHEDULE)).toEqual([HOME]);
    expect(run.missing("form-8911")).toEqual([HOME]);
    expect(run.value(SCHEDULE, "0.line.12_cost_less_section_179")).toBe(2500);
    expect(run.value(SCHEDULE, "0.line.14_tentative_business_credit")).toBeUndefined();
    expect(run.value(SCHEDULE, "0.line.13_prevailing_wage_yes")).toBeUndefined();
    expect(run.value(SCHEDULE, "0.line.21_personal_use_credit")).toBe(1000);
    expect(run.value("form-8911", "0.line.1_business_credit_from_schedule_a")).toBeUndefined();
  });
});
