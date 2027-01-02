import { describe, expect, it } from "vitest";
import {
  FEDERAL_RETURN_KEYS,
  makeBusinessFactKey,
  makeFarmFactKey,
  makeW2FactKey,
} from "../../../../src/facts/index.js";
import { scenarioHarness } from "../../../helpers/scenarioHarness.js";
import { egweneScenario as base } from "../../../scenarios/synthetic/egwene/index.js";

const { row, decision, evaluate } = scenarioHarness(base, { formId: "form-8995-a" });
const key = "decisions.itemize_vs_standard";
const open = base.decisions.filter((answer) => answer.decisionKey !== key);
const wages = (box1: number) =>
  row("wages", makeW2FactKey("job"), {
    employerName: "Example",
    employerEin: "00-0000001",
    box1,
    box2: 0,
    box3: 176_100,
    box5: box1,
  });
const business = row("self_employment", makeBusinessFactKey("photo"), {
  activity: "Photography",
  grossReceipts: 15_000,
  sellsGoods: false,
  materiallyParticipated: true,
  specifiedService: false,
  w2WagesPaid: 0,
  qualifiedPropertyUbia: 0,
});

/*
 * Each income bound falls from $200,000 to $184,250 with the standard deduction,
 * crossing $197,300 (irs-8995-inst-2025::sec::who-can-take-the-deduction::b01).
 */
describe.each([
  { pay: "W-2 only", facts: [wages(185_000), business] },
  {
    pay: "W-2 and household pay",
    facts: [
      wages(182_000),
      row("other", FEDERAL_RETURN_KEYS.householdEmployeeWages, 3_000),
      business,
    ],
  },
])("deduction choice with a business and $pay", ({ facts }) => {
  it("lists the open choice once on Form 8995-A and in the return's pending decisions", () => {
    const run = evaluate(facts, open);
    expect(run.files("form-8995-a")).toBe(true);
    expect(run.missing).toEqual([key]);
    expect(run.pending.pendingDecisions).toContain(key);
  });

  it.each(["standard", "itemized"])("files one form without asking again for %s", (choice) => {
    const run = evaluate(facts, [...open, decision(key, choice)]);
    expect(run.files("form-8995")).toBe(choice === "standard");
    expect(run.files("form-8995-a")).toBe(choice === "itemized");
    expect(run.missing).not.toContain(key);
    expect(run.pending.pendingDecisions).not.toContain(key);
  });
});

describe("no deduction question when the choice cannot switch QBI forms", () => {
  const patron = row("self_employment", makeFarmFactKey("farm"), {
    activity: "Corn",
    cooperativeDistributions: 100,
  });

  it.each([
    { reason: "at $197,300 before deductions", facts: [wages(182_300), business], long: false },
    { reason: "$197,301 even with standard", facts: [wages(198_051), business], long: true },
    { reason: "no business or REIT income", facts: [wages(200_000)], long: false },
    { reason: "a cooperative patron", facts: [wages(185_000), business, patron], long: true },
  ])("$reason", ({ facts, long }) => {
    const run = evaluate(facts, open);
    expect(run.files("form-8995-a")).toBe(long);
    expect(run.missing).not.toContain(key);
    expect(run.pending.pendingDecisions).not.toContain(key);
  });

  it.each([
    ["decisions.scope.must_file_8995_a", true],
    ["decisions.scope.must_file_8995", false],
  ] as const)("respects an explicit %s answer", (formKey, answer) => {
    const run = evaluate([wages(185_000), business], [...open, decision(formKey, answer)]);
    expect(run.files("form-8995-a")).toBe(true);
    expect(run.missing).not.toContain(key);
    expect(run.pending.pendingDecisions).not.toContain(key);
  });
});
