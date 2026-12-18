/*
 * The Form 7220 join of Form 7210 (federal/7210/form7220.ts, decision
 * 7210-1): line 10's increase waits for a Form 7220 that covers the facility,
 * and is a gap when that form is declined or names another form on line 6.
 * The rand scenario is the base: its facility claims the increase and states
 * a yearly Form 7220.
 */

import { describe, expect, it } from "vitest";
import type { CleanHydrogenFacilityFactValue } from "../../../../src/facts/index.js";
import { isGap, scenarioHarness } from "../../../helpers/scenarioHarness.js";
import { FACILITY_KEY, PWA_KEY, facility, pwa } from "../../../scenarios/synthetic/rand/facts.js";
import { randScenario as base } from "../../../scenarios/synthetic/rand/index.js";

const LINE_10 = "0.line.10_increased_credit_amount";
const LINE_12 = "0.line.12_clean_hydrogen_credit";
const LINE_9 = "0.line.9_credit_after_bond_reduction";
const LINE_1G = "2.part3.1g_form_7210_col_e";

const { factsWith, decisionsWith, evaluate } = scenarioHarness(base, { formId: "form-7210" });

/* The rand facts with the facility changed and its Form 7220 removed. */
const withoutForm7220 = (value: Partial<CleanHydrogenFacilityFactValue>) =>
  factsWith({ [FACILITY_KEY]: { ...facility, ...value }, [PWA_KEY]: undefined });

describe("Form 7210 line 10 and Form 7220", () => {
  it("with a covering Form 7220 the increase is figured", () => {
    const run = evaluate();
    expect(run.line(LINE_10)).toBe(40_610);
    expect(run.missing).toEqual([]);
    expect(run.files("form-7220")).toBe(true);
  });

  it("without one the facility waits and names the Form 7220 fact", () => {
    const run = evaluate(factsWith({ [PWA_KEY]: undefined }));
    expect(run.missing).toEqual([PWA_KEY]);
    expect(run.line(LINE_10)).toBeUndefined();
    expect(run.line(LINE_9)).toBeUndefined();
    expect(run.missingOf("form-3800")).toContain(PWA_KEY);
  });

  it("a Form 7220 that names the facility by creditFactKey under another key covers it", () => {
    const run = evaluate(
      factsWith({ [PWA_KEY]: undefined }, [
        {
          ...base.facts[0]!,
          id: "f-other",
          category: "other",
          key: "pwa.facility.plant",
          value: pwa,
        },
      ]),
    );
    expect(run.line(LINE_10)).toBe(40_610);
  });

  it("a declined Form 7220 makes line 10, line 12 and Form 3800 line 1g gaps; line 9 stays", () => {
    const run = evaluate(base.facts, decisionsWith("decisions.scope.must_file_7220", false));
    expect(isGap(run.field("form-7210", LINE_10))).toBe(true);
    expect(isGap(run.field("form-7210", LINE_12))).toBe(true);
    expect(run.line(LINE_9)).toBe(8_122);
    expect(isGap(run.field("form-3800", LINE_1G))).toBe(true);
  });

  it("a Form 7220 that checks another form on line 6 makes line 10 a gap", () => {
    const run = evaluate(factsWith({ [PWA_KEY]: { ...pwa, claimedOn: "7218" } }));
    expect(isGap(run.field("form-7210", LINE_10))).toBe(true);
    expect(run.line(LINE_9)).toBe(8_122);
  });

  describe("construction before January 29, 2023 (line-5::b02, item 3)", () => {
    const early = { constructionBegan: "2023-01-28", apprenticeshipMet: undefined };

    it("waits on its own fact while the alteration-or-repair answer is missing", () => {
      const run = evaluate(withoutForm7220(early));
      expect(run.missing).toEqual([FACILITY_KEY]);
      expect(run.line(LINE_9)).toBeUndefined();
      expect(run.line(LINE_10)).toBeUndefined();
    });

    it("an alteration or repair in the year needs a Form 7220", () => {
      const run = evaluate(withoutForm7220({ ...early, alterationOrRepairThisYear: true }));
      expect(run.missing).toEqual([PWA_KEY]);
      expect(run.line(LINE_10)).toBeUndefined();
    });

    it("with one stated, the increase is figured", () => {
      const facts = factsWith({
        [FACILITY_KEY]: { ...facility, ...early, alterationOrRepairThisYear: true },
      });
      const run = evaluate(facts);
      expect(run.missing).toEqual([]);
      expect(run.line(LINE_10)).toBe(40_610);
    });

    it("no alteration or repair in the year needs none", () => {
      const run = evaluate(withoutForm7220({ ...early, alterationOrRepairThisYear: false }));
      expect(run.missing).toEqual([]);
      expect(run.line(LINE_10)).toBe(40_610);
      expect(run.files("form-7220")).toBe(false);
    });
  });

  it("construction on January 29, 2023 needs one", () => {
    const run = evaluate(withoutForm7220({ constructionBegan: "2023-01-29" }));
    expect(run.missing).toEqual([PWA_KEY]);
  });

  it("a facility placed in service in 2025 needs one too", () => {
    const run = evaluate(withoutForm7220({ placedInService: "2025-02-01" }));
    expect(run.missing).toEqual([PWA_KEY]);
  });

  it("a No answer on line 5 needs no Form 7220 and keeps the base credit", () => {
    const run = evaluate(withoutForm7220({ apprenticeshipMet: false }));
    expect(run.missing).toEqual([]);
    expect(run.line(LINE_10)).toBe(8_122);
  });

  it("a gap of the facility comes first", () => {
    const run = evaluate(
      withoutForm7220({
        transfer: { direction: "purchased", amount: 1, registrationNumber: "x" },
      }),
    );
    expect(run.missing).toEqual([]);
    expect(isGap(run.field("form-3800", LINE_1G))).toBe(true);
  });
});
