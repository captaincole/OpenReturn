/*
 * Schedule A (Form 8911) on a whole return: who files, one copy for each
 * property, the waits, and Form 8911 reading the schedules. The synthetic
 * doesine scenario is the base; wren (no refueling property) checks that
 * nothing files.
 */

import { describe, expect, it } from "vitest";
import {
  makeBusinessFactKey,
  makeRefuelingPropertyFactKey,
  type BusinessFactValue,
  type DepreciableAsset,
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
  const field = (formId: string, id: string) =>
    result.forms.get(formId)?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
  const value = (formId: string, id: string) => {
    const found = field(formId, id);
    return found?.ok ? found.value : undefined;
  };
  const isGap = (formId: string, id: string) =>
    (field(formId, id) as { unsupported?: boolean } | undefined)?.unsupported === true;
  const missing = (formId: string) => result.forms.get(formId)?.missingInputs ?? [];
  return { files, field, value, isGap, missing };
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

  it("8911-schedule-a-F4: no credit claimed on Form 8911: Form 8911 and Schedule A both leave the return", () => {
    /*
     * A personal-use charger only, and no regular tax: Form 8911 lines 7 and 9 "stop here; do
     * not file this form unless you are claiming a credit on line 3" (irs-8911-face-2025::sec::face-part-ii::b01).
     * Schedule A declares filesOnlyWith: "form-8911", so it leaves with Form 8911 and clears its missingInputs.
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
    expect(run.files(SCHEDULE)).toBe(false);
    expect(run.missing(SCHEDULE)).toEqual([]);
    expect(run.value(SCHEDULE, "0.line.21_personal_use_credit")).toBeUndefined();
  });

  it("8911-F3: electOut: true excludes a refueling property from Schedule A and Form 8911", () => {
    const optedOut: RefuelingPropertyFactValue = { ...STUDIO_CHARGER, electOut: true };
    const run = evaluate(factsWith({ [STUDIO]: optedOut }));
    expect(run.files(SCHEDULE)).toBe(true);
    expect(run.files("form-8911")).toBe(true);
    expect(run.value("form-8911", "0.header.a_number_of_refueling_properties")).toBe(1);
    expect(run.value("form-8911", "0.line.1_business_credit_from_schedule_a")).toBe(150);
    const bothOptedOut = evaluate(
      factsWith({ [STUDIO]: optedOut, [HOME]: { ...HOME_CHARGER, electOut: true } }),
    );
    expect(bothOptedOut.files("form-8911")).toBe(false);
    expect(bothOptedOut.files(SCHEDULE)).toBe(false);
  });
});

describe("8911-schedule-a-F1: section 179 coordination with Form 4562 and >50% business use", () => {
  const STUDIO_BUSINESS = makeBusinessFactKey("tallmoor-studio");

  function withLinkedAsset(
    assetOverrides: Partial<DepreciableAsset>,
    chargerOverrides: Partial<RefuelingPropertyFactValue> = {},
    section179BusinessIncome: number | undefined = 50_000,
  ): TaxFactRow[] {
    const asset: DepreciableAsset = {
      description: "Studio EV charger",
      placedInService: "2025-03-18",
      cost: 10_000,
      recoveryClass: "5_year",
      method: "200DB",
      convention: "HY",
      electedOutOfSpecialAllowance: true,
      ...assetOverrides,
    };
    const linkedCharger: RefuelingPropertyFactValue = {
      ...STUDIO_CHARGER,
      cost: 10_000,
      businessUsePercent: 100,
      depreciationAsset: { activityKey: STUDIO_BUSINESS, asset: "Studio EV charger" },
      ...chargerOverrides,
    };
    return base.facts
      .filter((fact) => fact.key !== HOME)
      .map((fact) => {
        if (fact.key === STUDIO) return { ...fact, value: linkedCharger };
        if (fact.key === STUDIO_BUSINESS) {
          const business = fact.value as BusinessFactValue;
          return {
            ...fact,
            value: {
              ...business,
              depreciation: {
                assets: [asset],
                ...(section179BusinessIncome !== undefined ? { section179BusinessIncome } : {}),
              },
            },
          };
        }
        return fact;
      });
  }

  it("derives line 11 from linked Form 4562 asset full section 179 election, yielding $0 credit and no double benefit", () => {
    const run = evaluate(withLinkedAsset({ section179Elected: 10_000 }));
    expect(run.files("form-8911")).toBe(false);
    expect(run.files(SCHEDULE)).toBe(false);
    expect(run.files("form-3800")).toBe(false);
    expect(run.value("form-4562", "0.line.12_section_179_expense_deduction")).toBe(10_000);
    expect(run.value("form-4562", "1.line.22_total")).toBe(10_000);
  });

  it("derives line 11 from partial section 179 election and reduces Form 4562 basis by the resulting line 16", () => {
    /*
     * $10,000 cost - $4,000 §179 = $6,000 line 12 -> 30% (pre-2023 construction) = $1,800 line 16.
     * Form 4562 remaining depreciable basis = $10,000 - $4,000 - $1,800 = $4,200 -> 20% HY 5-yr = $840.
     */
    const run = evaluate(withLinkedAsset({ section179Elected: 4_000 }));
    expect(run.value(SCHEDULE, "0.line.11_section_179_deduction")).toBe(4_000);
    expect(run.value(SCHEDULE, "0.line.12_cost_less_section_179")).toBe(6_000);
    expect(run.value(SCHEDULE, "0.line.16_business_use_credit")).toBe(1_800);
    expect(run.value("form-8911", "0.line.1_business_credit_from_schedule_a")).toBe(1_800);
    expect(run.value("form-3800", "2.part3.1s_form_8911_part_i_col_e")).toBe(1_800);
    expect(run.value("form-4562", "0.line.12_section_179_expense_deduction")).toBe(4_000);
    expect(run.value("form-4562", "1.line.22_total")).toBe(4_840);
  });

  it("emits a gap when stated section179Deduction conflicts with linked Form 4562 asset election", () => {
    const run = evaluate(
      withLinkedAsset({ section179Elected: 4_000 }, { section179Deduction: 1_000 }),
    );
    expect(run.isGap(SCHEDULE, "0.line.11_section_179_deduction")).toBe(true);
    expect(run.isGap(SCHEDULE, "0.line.16_business_use_credit")).toBe(true);
    expect(run.isGap("form-8911", "0.line.1_business_credit_from_schedule_a")).toBe(true);
    expect(run.isGap("form-3800", "2.part3.1s_form_8911_part_i_col_e")).toBe(true);
    expect(run.isGap("form-4562", "1.line.22_total")).toBe(true);
  });

  it("emits a gap when Form 4562 Part I business-income limits reduce the section 179 deduction", () => {
    const run = evaluate(withLinkedAsset({ section179Elected: 4_000 }, {}, 2_000));
    expect(run.isGap(SCHEDULE, "0.line.11_section_179_deduction")).toBe(true);
    expect(run.isGap(SCHEDULE, "0.line.16_business_use_credit")).toBe(true);
    expect(run.isGap("form-8911", "0.line.1_business_credit_from_schedule_a")).toBe(true);
    expect(run.isGap("form-3800", "2.part3.1s_form_8911_part_i_col_e")).toBe(true);
    expect(run.isGap("form-4562", "1.line.22_total")).toBe(true);
  });

  it("guards section179Deduction > 0 when businessUsePercent is 50% or less", () => {
    const facts = factsWith({
      [STUDIO]: undefined,
      [HOME]: { ...HOME_CHARGER, businessUsePercent: 40, section179Deduction: 500 },
    });
    const run = evaluate(facts);
    expect(run.isGap(SCHEDULE, "0.line.11_section_179_deduction")).toBe(true);
    expect(run.isGap(SCHEDULE, "0.line.16_business_use_credit")).toBe(true);
    expect(run.isGap("form-8911", "0.line.1_business_credit_from_schedule_a")).toBe(true);
    expect(run.isGap("form-3800", "2.part3.1s_form_8911_part_i_col_e")).toBe(true);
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
