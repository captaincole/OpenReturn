/*
 * Schedule A (Form 8911) and Form 7220: line 13 "Yes" on a business part
 * needs a Form 7220 for the property (irs-8911-inst-2025::sec::line-13::b01),
 * except with construction before January 29, 2023. The synthetic doesine
 * scenario is the base: its home charger has a 40% business part, construction
 * in May 2025 and line 13 "No".
 */

import { describe, expect, it } from "vitest";
import {
  makePwaFacilityFactKey,
  makeRefuelingPropertyFactKey,
  type PwaFacilityFactValue,
  type RefuelingPropertyFactValue,
} from "../../../../src/facts/index.js";
import { isGap, scenarioHarness } from "../../../helpers/scenarioHarness.js";
import { HOME_CHARGER, STUDIO_CHARGER } from "../../../scenarios/synthetic/doesine/facts.js";
import { doesineScenario as base } from "../../../scenarios/synthetic/doesine/index.js";

const SCHEDULE = "form-8911-schedule-a";
const HOME = makeRefuelingPropertyFactKey("home-charger");
const STUDIO = makeRefuelingPropertyFactKey("studio-charger");
const HOME_7220 = makePwaFacilityFactKey("home-charger");
const LINE_14 = "0.line.14_tentative_business_credit";
const LINE_16 = "0.line.16_business_use_credit";
const LINE_21 = "0.line.21_personal_use_credit";
const FORM_8911_LINE_1 = "0.line.1_business_credit_from_schedule_a";
const STUDIO_LINE_16 = 6420;

const { row, decisionsWith, factsWith, evaluate } = scenarioHarness(base);

/* Line 13 "Yes" on the home charger: line 10 $2,500 × 30% = $750. */
const PWA_HOME: RefuelingPropertyFactValue = { ...HOME_CHARGER, meetsPwaRequirements: true };

/* The smallest Form 7220 for the home charger: one wage row, one apprentice row, no corrections. */
const FORM_7220: PwaFacilityFactValue = {
  creditFactKey: HOME,
  claimedOn: "8911_schedule_a_part_ii",
  description: HOME_CHARGER.description,
  constructionBegan: "2025-05-12",
  placedInService: "2025-05-16",
  projectLaborAgreement: false,
  alterationsOrRepairs: false,
  wages: [
    {
      employer: "Test Electric LLC",
      ein: "00-0089201",
      classification: "Electrician",
      workers: 1,
      hours: 16,
      wages: 960,
      fringeBenefits: 240,
    },
  ],
  apprentices: [
    {
      employer: "Test Electric LLC",
      ein: "00-0089201",
      classification: "Electrician",
      apprentices: 1,
      hours: 4,
      wages: 120,
      fringeBenefits: 30,
      hoursShort: 0,
    },
  ],
  corrections: [],
  goodFaithRequests: [],
};

const form7220 = (value: PwaFacilityFactValue = FORM_7220) => row("other", HOME_7220, value);

describe("Schedule A line 13 'Yes' waits for Form 7220", () => {
  it("with no Form 7220: lines 14 and 16 and Form 8911 line 1 wait, and both forms name the key", () => {
    const run = evaluate(factsWith({ [HOME]: PWA_HOME }));
    expect(run.missingOf(SCHEDULE)).toEqual([HOME_7220]);
    expect(run.missingOf("form-8911")).toEqual([HOME_7220]);
    expect(run.value(SCHEDULE, "0.line.13_prevailing_wage_yes")).toBe(true);
    expect(run.value(SCHEDULE, "0.line.12_cost_less_section_179")).toBe(2500);
    expect(run.value(SCHEDULE, LINE_14)).toBeUndefined();
    expect(run.value(SCHEDULE, LINE_16)).toBeUndefined();
    expect(run.value(SCHEDULE, LINE_21)).toBe(1000);
    expect(run.value("form-8911", FORM_8911_LINE_1)).toBeUndefined();
  });

  it("with a Form 7220 that names the property: 30% of $2,500 = $750", () => {
    const run = evaluate(factsWith({ [HOME]: PWA_HOME }, [form7220()]));
    expect(run.missingOf(SCHEDULE)).toEqual([]);
    expect(run.missingOf("form-8911")).toEqual([]);
    expect(run.value(SCHEDULE, LINE_14)).toBe(750);
    expect(run.value(SCHEDULE, LINE_16)).toBe(750);
    expect(run.value("form-8911", FORM_8911_LINE_1)).toBe(750 + STUDIO_LINE_16);
    expect(run.files("form-7220")).toBe(true);
  });

  it("a Form 7220 with the property's key and no creditFactKey covers it too", () => {
    const run = evaluate(
      factsWith({ [HOME]: PWA_HOME }, [form7220({ ...FORM_7220, creditFactKey: undefined })]),
    );
    expect(run.missingOf(SCHEDULE)).toEqual([]);
    expect(run.value(SCHEDULE, LINE_16)).toBe(750);
  });
});

describe("Form 7220 gaps", () => {
  it("Form 7220 declined by decision: lines 14 and 16 and Form 8911 line 1 are gaps; Part III stays", () => {
    const run = evaluate(
      factsWith({ [HOME]: PWA_HOME }, [form7220()]),
      decisionsWith("decisions.scope.must_file_7220", false),
    );
    expect(isGap(run.field(SCHEDULE, LINE_14))).toBe(true);
    expect(isGap(run.field(SCHEDULE, LINE_16))).toBe(true);
    expect(isGap(run.field("form-8911", FORM_8911_LINE_1))).toBe(true);
    expect(run.value(SCHEDULE, "0.line.13_prevailing_wage_yes")).toBe(true);
    expect(run.value(SCHEDULE, LINE_21)).toBe(1000);
    expect(run.value("form-8911", "0.line.4_personal_credit_from_schedule_a")).toBe(1000);
  });

  it("a Form 7220 that checks another form on line 6: lines 14 and 16 are gaps", () => {
    const run = evaluate(
      factsWith({ [HOME]: PWA_HOME }, [form7220({ ...FORM_7220, claimedOn: "8835" })]),
    );
    expect(run.missingOf(SCHEDULE)).toEqual([]);
    expect(isGap(run.field(SCHEDULE, LINE_14))).toBe(true);
    expect(isGap(run.field(SCHEDULE, LINE_16))).toBe(true);
    expect(isGap(run.field("form-8911", FORM_8911_LINE_1))).toBe(true);
    expect(run.value(SCHEDULE, LINE_21)).toBe(1000);
  });
});

describe("no Form 7220 is needed", () => {
  it("construction before January 29, 2023 (the BOC exception): line 13 'Yes', 30%, no wait", () => {
    const studio = { ...STUDIO_CHARGER, meetsPwaRequirements: true };
    const run = evaluate(factsWith({ [STUDIO]: studio }));
    expect(run.missingOf(SCHEDULE)).toEqual([]);
    expect(run.value("form-8911", FORM_8911_LINE_1)).toBe(150 + STUDIO_LINE_16);
  });

  it("a charger with no business part: the 30% personal rate is not an increase", () => {
    const personal = { ...PWA_HOME, businessUsePercent: 0 };
    const run = evaluate(factsWith({ [HOME]: personal }));
    expect(run.missingOf(SCHEDULE)).toEqual([]);
    expect(run.value(SCHEDULE, LINE_21)).toBe(1000);
  });

  it("with no construction date the property fact waits, not a Form 7220", () => {
    const noDate = { ...PWA_HOME, constructionBeganDate: undefined };
    expect(evaluate(factsWith({ [HOME]: noDate })).missingOf(SCHEDULE)).toEqual([HOME]);
  });

  it("line 13 'No' is unchanged: 6% of $2,500 = $150, no Form 7220", () => {
    const run = evaluate();
    expect(run.missingOf(SCHEDULE)).toEqual([]);
    expect(run.value(SCHEDULE, LINE_16)).toBe(150);
    expect(run.files("form-7220")).toBe(false);
  });
});
