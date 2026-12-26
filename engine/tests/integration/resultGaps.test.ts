/*
 * Whole returns with nothing left to ask: one the engine could not figure is
 * not ready to file and names why; one whose gaps change no result is ready.
 */

import { describe, expect, it } from "vitest";
import { evaluateScenario, pendingInputs, readyToFile } from "../../src/index.js";
import { loadScenario } from "../scenarios/index.js";

/* The scenario with some facts and decisions set; the engine takes the newest row, so these come first. */
async function pendingOf(
  name: string,
  setFacts: Record<string, unknown> = {},
  setDecisions: Record<string, unknown> = {},
) {
  const { taxYear, facts, decisions } = await loadScenario(name);
  /* The category of a fact of the same kind ("business."), which some resolvers read. */
  const categoryOf = (key: string) =>
    facts.find((fact) => fact.key.split(".")[0] === key.split(".")[0])?.category ?? "test";
  const given = Object.entries(setFacts).map(([key, value]) => ({
    ...facts[0]!,
    id: `test-${key}`,
    category: categoryOf(key),
    key,
    value,
  }));
  const decided = Object.entries(setDecisions).map(([decisionKey, decision]) => ({
    ...decisions[0]!,
    id: `test-${decisionKey}`,
    decisionKey,
    decision,
  }));
  return pendingInputs(
    evaluateScenario({
      filing: { id: name, taxYear },
      facts: [...given, ...facts],
      decisions: [...decided, ...decisions],
      authEmail: null,
    }),
  );
}

/* A fact of the scenario, with some fields of its value changed. */
async function changed(name: string, key: string, fields: object) {
  const { facts } = await loadScenario(name);
  const value = facts.find((fact) => fact.key === key)?.value as object;
  return { ...value, ...fields };
}

const NOTHING_TO_ASK = { pendingDecisions: [], pendingFacts: [], pendingAssumptions: [] };

describe("a return the engine could not figure is not ready to file", () => {
  it.each([
    ["garen", "Form 8854 Section C puts income of the year of expatriation on the return"],
    ["nesta", "uncollected social security tax in box 12 (code A or M)"],
    ["romanda", "Form 2555 reports a business or partnership on line 20a or 20b"],
  ])("%s: nothing is left to ask, and the gap is named once", async (name, reason) => {
    const pending = await pendingOf(name);
    expect(pending).toMatchObject(NOTHING_TO_ASK);
    expect(pending.notHandled).toHaveLength(1);
    expect(pending.notHandled[0]?.reason).toContain(reason);
    expect(readyToFile(pending)).toBe(false);
  });
});

/* Alanna's landscaping business, with two trucks at actual cost and a mileage log for one. */
const BUSINESS = "business.greenfield-grounds";
const TRUCK = {
  placedInService: "2023-02-01",
  businessMiles: 6000,
  standardMileageRate: false,
  depreciated: false,
};
const TWO_TRUCKS_ONE_LOG = {
  vehicles: [
    { ...TRUCK, hasEvidence: true },
    { ...TRUCK, hasEvidence: false },
  ],
};
/* What the engine asks while the profit is not known. */
const ASKED = {
  "eic.barred_by_irs": false,
  "eic.claimable_as_dependent": false,
  "eic.denied_in_earlier_year": false,
  "eic.main_home_in_us": true,
  "eic.nonresident_alien": false,
  "eic.qualifying_child_of_another": false,
};
const DECIDED = {
  "decisions.scope.must_file_8959": false,
  "decisions.scope.must_file_8995_a_schedule_c": false,
  "decisions.scope.must_file_schedule_2": true,
  "decisions.scope.must_file_schedule_se": true,
};

describe("the reason of a gap reaches the result", () => {
  it.each([
    ["the first business", BUSINESS],
    ["a later business", "business.snow-removal"],
  ])("a Schedule C line 31 gap of %s", async (_, key) => {
    const withGap = await changed("alanna", BUSINESS, TWO_TRUCKS_ONE_LOG);
    const pending = await pendingOf("alanna", { ...ASKED, [key]: withGap }, DECIDED);
    expect(pending).toMatchObject(NOTHING_TO_ASK);
    expect(pending.notHandled).toEqual([
      { fieldId: "schedule-1.0.line.3", reason: expect.stringContaining("Part IV line 47a") },
    ]);
  });

  it("a spouse's business on a return that is not joint", async () => {
    const spouses = await changed("alanna", BUSINESS, { owner: "spouse" });
    const pending = await pendingOf("alanna", { ...ASKED, "business.bakery": spouses }, DECIDED);
    expect(pending).toMatchObject(NOTHING_TO_ASK);
    expect(pending.notHandled).toEqual([
      { fieldId: "schedule-1.0.line.3", reason: expect.stringContaining("business.bakery") },
    ]);
  });

  it("an earned income credit the engine cannot figure", async () => {
    const wages = "employer.high-plains-home-health";
    const pending = await pendingOf("maigan", {
      [wages]: await changed("maigan", wages, { box12: [{ code: "II", amount: 5000 }] }),
      "other_income.medicaid_waiver_in_w2_box1": 5000,
    });
    expect(pending).toMatchObject(NOTHING_TO_ASK);
    expect(pending.notHandled).toHaveLength(1);
    expect(pending.notHandled[0]?.reason).toContain("Nontaxable Medicaid waiver payments");
  });

  it("a California return with no federal one names the decision to correct", async () => {
    const pending = await pendingOf("alex", {}, { "decisions.scope.must_file_federal": false });
    expect(pending).toMatchObject(NOTHING_TO_ASK);
    expect(pending.notHandled).toEqual([
      {
        fieldId: "form-540.line.13_federal_agi",
        reason: expect.stringContaining("decisions.scope.must_file_federal"),
      },
    ]);
  });
});

/* Why Cade corrects what a reason names before it hands the return over. */
describe("a reason that names a decision to correct is gone once it is corrected", () => {
  it("a W-2 that Form 540 2EZ cannot take: file Form 540", async () => {
    const wages = "employer.arden-park-dental";
    const texas = {
      [wages]: await changed("mezar", wages, { box15: "TX", box16: undefined, box17: undefined }),
    };
    const with2EZ = await pendingOf("mezar", texas);
    expect(with2EZ).toMatchObject(NOTHING_TO_ASK);
    expect(with2EZ.notHandled.map((gap) => gap.reason)).toEqual([
      expect.stringContaining("file Form 540"),
    ]);
    const with540 = await pendingOf("mezar", texas, {
      "decisions.scope.must_file_540_2ez": false,
      "decisions.scope.must_file_ca_540": true,
      "decisions.refund.refund_full_overpayment_ca": true,
    });
    expect(readyToFile(with540)).toBe(true);
  });
});

describe("a gap that changes no result does not hold the return back", () => {
  /* Form 2441 lines 3 to 9c are blank behind line 30, and there is no tax for the credit to reduce. */
  it("tcb-ca-003 is ready to file once its occupations and phone are in", async () => {
    const pending = await pendingOf("tcb-ca-003", {
      "identity.occupation": "Teacher",
      "identity.phone": "5555550100",
      "identity.spouse.occupation": "Nurse",
    });
    expect(pending).toEqual({ ...NOTHING_TO_ASK, notHandled: [] });
    expect(readyToFile(pending)).toBe(true);
  });
});

/* It leaves the standard deduction blank, so the tax too, with no gap. */
describe("a date of birth the engine cannot read is asked again", () => {
  it.each([
    ["alex", "identity.dob"],
    ["lan", "identity.spouse.dob"],
  ])("%s: %s", async (name, key) => {
    const pending = await pendingOf(name, { [key]: "April 12, 1990" });
    expect(pending.pendingFacts).toEqual([key]);
    expect(readyToFile(pending)).toBe(false);
  });
});
