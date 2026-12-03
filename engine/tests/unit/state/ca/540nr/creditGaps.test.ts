/*
 * The special credits on Form 540NR (lines 58 to 63): "Add line 50 and line
 * 55 through line 61. These are your total credits" (line 62), "Subtract line
 * 62 from line 42" (line 63). The engine figures the credit forms for Form 540
 * only (californiaForms.ts), so a credit the return needs is a named gap on
 * lines 62 and 63 and the lines after them, never $0. The synthetic malind
 * scenario (a part-year resident) is the base.
 */

import { describe, expect, it } from "vitest";
import {
  CA_HISTORIC_REHAB_KEYS,
  makeOtherStateTaxFactKey,
} from "../../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../../src/index.js";
import { decisionRow } from "../../../../helpers/fixtureBuilders.js";
import { malindScenario as base } from "../../../../scenarios/synthetic/malind/index.js";

/* The base return with facts added by key (with their category) and decisions added or replaced. */
function evaluate(facts: TaxFactRow[] = [], decisions: Record<string, unknown> = {}) {
  const decided: AIDecisionRow[] = [
    ...base.decisions.filter((row) => !(row.decisionKey in decisions)),
    ...Object.entries(decisions).map(([key, value]) =>
      decisionRow({
        userId: base.userId,
        taxYear: base.taxYear,
        key,
        decision: value,
        rationale: "test",
      }),
    ),
  ];
  const result = evaluateScenario({
    filing: { id: "form-540nr-credit-gaps-test", taxYear: base.taxYear },
    facts: [...base.facts.filter((fact) => !facts.some((each) => each.key === fact.key)), ...facts],
    decisions: decided,
    authEmail: null,
  });
  const field = (id: string) =>
    result.forms.get("form-540nr")?.fields.find((each) => each.fieldId === `form-540nr.${id}`)
      ?.result as { ok: boolean; value?: unknown; unsupported?: boolean; reason?: string };
  return { field };
}

const fact = (key: string, category: string, value: unknown): TaxFactRow => ({
  ...base.facts[0]!,
  id: `f-${key}`,
  key,
  category,
  value,
});

const TOTAL_LINES = [
  "2.line.62_total_credits",
  "2.line.63_tax_after_credits",
  "2.line.74_total_tax",
  "2.line.101_overpaid_tax",
  "4.line.125_refund_or_no_amount_due",
];

describe("a credit form of Form 540's lines 43 to 45 that this return needs", () => {
  const FORMS: Array<[string, string]> = [
    ["3503", "FTB 3503"],
    ["3521", "FTB 3521"],
    ["3523", "FTB 3523"],
    ["3548", "FTB 3548"],
    ["3592", "FTB 3592"],
    ["3805z", "FTB 3805Z"],
    ["3807", "FTB 3807"],
    ["3808", "FTB 3808"],
    ["3809", "FTB 3809"],
  ];
  it.each(FORMS)("FTB %s: lines 62, 63, 74 and the refund name %s, not $0", (form, name) => {
    const run = evaluate([], { [`decisions.scope.must_file_${form}`]: true });
    for (const line of TOTAL_LINES) {
      expect(run.field(line), line).toMatchObject({
        unsupported: true,
        reason: expect.stringContaining(name),
      });
    }
  });

  it("FTB 3835 with a credit carried over: lines 62 and 63 name FTB 3835", () => {
    const run = evaluate([fact(CA_HISTORIC_REHAB_KEYS.carryover, "state_local_tax", 5000)]);
    for (const line of TOTAL_LINES) {
      expect(run.field(line), line).toMatchObject({
        unsupported: true,
        reason: expect.stringContaining("FTB 3835"),
      });
    }
  });

  it("FTB 3835 with only a recapture: no credit, so line 63 keeps its amount", () => {
    const run = evaluate([
      fact(CA_HISTORIC_REHAB_KEYS.recapture, "state_local_tax", {
        event: "residence_not_principal",
        creditAllowed: 2000,
      }),
    ]);
    expect(run.field("2.line.62_total_credits")).toMatchObject({ ok: true, value: 726 });
    expect(run.field("2.line.63_tax_after_credits")).toMatchObject({ ok: true, value: 0 });
  });
});

describe("no credit form needed", () => {
  it("lines 62 and 63 keep their amounts", () => {
    const run = evaluate();
    expect(run.field("2.line.62_total_credits")).toMatchObject({ ok: true, value: 726 });
    expect(run.field("2.line.63_tax_after_credits")).toMatchObject({ ok: true, value: 0 });
  });
});

/*
 * "California nonresident individuals ... that are residents of one of the
 * following states or U.S. possessions and paid a net income tax to that
 * state ... may claim the other state tax credit: Arizona (AZ), Guam (GU),
 * Oregon (OR), and Virginia (VA)" (ca-540-sched-s-inst-2025::sec::d-california-nonresidents::b01).
 * A part-year resident follows both lists (::e-california-part-year-residents::b01).
 */
describe("Schedule S on Form 540NR", () => {
  const otherState = (state: string) =>
    fact(makeOtherStateTaxFactKey(state.toLowerCase()), "state_local_tax", {
      state,
      items: [{ description: "Wages", californiaAmount: 20000, otherStateAmount: 20000 }],
      taxPaid: 2000,
      otherStateAdjustedGrossIncome: 40000,
    });
  const NONRESIDENT = { "decisions.scope.ca_residency": "non_resident" };

  it.each(["AZ", "GU", "OR", "VA"])(
    "a nonresident who lives in %s and paid its tax: lines 62, 63 and 74 name Schedule S",
    (state) => {
      const run = evaluate([otherState(state)], NONRESIDENT);
      for (const line of TOTAL_LINES) {
        expect(run.field(line), line).toMatchObject({
          unsupported: true,
          reason: expect.stringContaining("Schedule S"),
        });
      }
    },
  );

  it("a part-year resident with Oregon tax: Schedule S is needed", () => {
    const run = evaluate([otherState("OR")]);
    expect(run.field("2.line.63_tax_after_credits")).toMatchObject({
      unsupported: true,
      reason: expect.stringContaining("Schedule S"),
    });
  });

  it("a nonresident who paid New York tax has no credit: lines 62 and 63 keep their amounts", () => {
    const run = evaluate([otherState("NY")], NONRESIDENT);
    expect(run.field("2.line.62_total_credits")).toMatchObject({ ok: true });
    expect(run.field("2.line.63_tax_after_credits")).toMatchObject({ ok: true });
  });

  it("a part-year resident who paid New York tax: the residents' list needs Schedule S", () => {
    const run = evaluate([otherState("NY")]);
    expect(run.field("2.line.63_tax_after_credits")).toMatchObject({
      unsupported: true,
      reason: expect.stringContaining("Schedule S"),
    });
  });
});
