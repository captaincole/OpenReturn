/*
 * Form 8933's increased credit and its Form 7220 (federal/8933/form7220.ts):
 * lines 1i, 2i and 3k wait for a Form 7220 that covers the facility, are a gap
 * when that Form 7220 cannot count, and the credit before the increase (lines
 * 1h, 2h, 3j) never needs one. The synthetic talene scenario is the base: its
 * facility's construction began in April 2023, it meets the requirements, and
 * its Form 7220 covers it.
 */

import { describe, expect, it } from "vitest";
import type { CarbonOxideFacilityFactValue } from "../../../../src/facts/index.js";
import { MUST_FILE_7220_DECISION } from "../../../../src/facts/kinds/pwaVerification.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { carbonOxideSourcesOf } from "../../../../src/federal/8933/form3800.js";
import { resolve8933Info } from "../../../../src/federal/8933/resolveInfo.js";
import { makeResolverInputs } from "../../../../src/resolverInputs.js";
import { scenarioHarness } from "../../../helpers/scenarioHarness.js";
import {
  dacFacility,
  FACILITY_KEY,
  FACILITY_PWA_KEY,
  facilityPwa,
} from "../../../scenarios/synthetic/talene/facts.js";
import { taleneScenario as base } from "../../../scenarios/synthetic/talene/index.js";

const P3 = "2.part3.";
const P4 = "3.part3.";
const LINE_1H = `${P3}1h_tons_times_rate`;
const LINE_1I = `${P3}1i_increased_credit_amount`;
const LINE_3K = `${P4}3k_increased_credit_amount`;
const LINE_6 = `${P4}6_subtract_5d_from_4`;
const LINE_9 = `${P4}9_add_lines_6_7f_8`;

const { decision, factsWith } = scenarioHarness(base);

const isGap = (value: unknown) =>
  (value as { unsupported?: boolean } | undefined)?.unsupported === true;

const inputsOf = (facts: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) =>
  makeResolverInputs({ facts, decisions });

function facilityOf(facts: TaxFactRow[], decisions?: AIDecisionRow[]) {
  const info = resolve8933Info(inputsOf(facts, decisions));
  const copy = (info.form8933Copies ?? []).find((each) => each.key === FACILITY_KEY);
  return { cells: copy!.cells, missing: info.missingInputs?.["form-8933"] ?? [] };
}

const withFacility = (change: Partial<CarbonOxideFacilityFactValue>, form7220?: unknown) =>
  factsWith({ [FACILITY_KEY]: { ...dacFacility, ...change }, [FACILITY_PWA_KEY]: form7220 });

describe("Form 8933 increased credit and Form 7220 (increased-credit-amount-for-facilities::b03)", () => {
  it("computes five times when a Form 7220 covers the facility", () => {
    const { cells, missing } = facilityOf(base.facts);
    expect(cells[LINE_1I]).toBe((cells[LINE_1H] as number) * 5);
    expect(typeof cells[LINE_9]).toBe("number");
    expect(missing).toEqual([]);
  });

  it("waits with no Form 7220 and names the Form 7220 fact; line 1h stays", () => {
    const facts = factsWith({ [FACILITY_PWA_KEY]: undefined });
    const { cells, missing } = facilityOf(facts);
    expect(cells[LINE_1H]).toBe(39600);
    expect(cells[LINE_1I]).toBeUndefined();
    expect(cells[LINE_3K]).toBeUndefined();
    expect(cells[LINE_9]).toBeUndefined();
    expect(missing).toEqual([FACILITY_PWA_KEY]);
    const forCredit = carbonOxideSourcesOf(inputsOf(facts));
    expect(forCredit.missing).toEqual([FACILITY_PWA_KEY]);
    expect(forCredit.sources.map((source) => source.credit.key)).not.toContain(FACILITY_KEY);
  });

  it("a Form 7220 with no creditFactKey covers the facility by its key", () => {
    const facts = factsWith({ [FACILITY_PWA_KEY]: { ...facilityPwa, creditFactKey: undefined } });
    expect(facilityOf(facts).cells[LINE_1I]).toBe(198000);
  });

  it("is a gap when the return declines Form 7220; line 1h stays", () => {
    const decisions = [...base.decisions, decision(MUST_FILE_7220_DECISION, false)];
    const { cells, missing } = facilityOf(base.facts, decisions);
    expect(cells[LINE_1H]).toBe(39600);
    expect(isGap(cells[LINE_1I])).toBe(true);
    expect(isGap(cells[LINE_3K])).toBe(true);
    expect(isGap(cells[LINE_6])).toBe(true);
    expect(isGap(cells[LINE_9])).toBe(true);
    expect(missing).toEqual([]);
  });

  it("is a gap when the covering Form 7220 checks another form on line 6", () => {
    const facts = factsWith({ [FACILITY_PWA_KEY]: { ...facilityPwa, claimedOn: "7213_part_ii" } });
    const { cells } = facilityOf(facts);
    expect(isGap(cells[LINE_1I])).toBe(true);
    expect(String((cells[LINE_1I] as { reason?: string }).reason)).toContain('"7213_part_ii"');
  });

  it("the beginning-of-construction exception: before January 29, 2023, no Form 7220", () => {
    const { cells, missing } = facilityOf(withFacility({ constructionBegan: "2023-01-28" }));
    expect(cells[LINE_1I]).toBe(198000);
    expect(missing).toEqual([]);
  });

  it("a facility placed in service before 2023 gets no increase and needs no Form 7220", () => {
    const facts = withFacility({ placedInService: "2021-06-01", constructionBegan: "2020-03-01" });
    const { cells, missing } = facilityOf(facts);
    expect(cells[LINE_1I]).toBe(cells[LINE_1H]);
    expect(missing).toEqual([]);
  });

  it("PWA requirements not met: line 1i is line 1h, with no Form 7220", () => {
    const { cells, missing } = facilityOf(withFacility({ prevailingWageAndApprenticeship: false }));
    expect(cells[LINE_1I]).toBe(39600);
    expect(missing).toEqual([]);
  });
});
