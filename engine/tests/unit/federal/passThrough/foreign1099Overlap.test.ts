/*
 * A foreign partnership's Schedule K-1 next to a Form 1099 (law audit
 * schedule-e-F17, 10 December re-check): "If you received both Schedule K-1 and
 * Form 1099 for the same type and source of partnership income, report on
 * Schedule E only the income shown on Schedule K-1"
 * (irs-1040se-inst-2025::sec::foreign-partnerships::b01). The base is tcb-ca-005,
 * whose Form 1099-INT gives $330 of interest.
 */

import { describe, expect, it } from "vitest";
import {
  FOREIGN_PARTNERSHIP_1099_OVERLAP_KEY,
  makeForeignPartnershipK1FactKey,
  makeK1HoldingFactKey,
  makePartnershipK1FactKey,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { FOREIGN_PARTNERSHIP_1099_OVERLAP_GAP } from "../../../../src/federal/passThrough/foreign1099Overlap.js";
import { evaluateScenario, pendingInputs } from "../../../../src/index.js";
import { tcbCa005Scenario as base } from "../../../scenarios/tcb-ca-005/index.js";

const ID = "corvana";
const k1 = (form: "8865" | "1065") =>
  form === "8865"
    ? {
        form,
        entityName: "Corvana KG",
        entityEin: "",
        referenceId: "CORVANA1",
        boxes: [{ box: "5", amount: 2000 }],
      }
    : {
        form,
        entityName: "Corvana LP",
        entityEin: "00-0001065",
        foreignPartnership: true,
        boxes: [{ box: "5", amount: 2000 }],
      };

function evaluate(form: "8865" | "1065", overlap?: boolean, without1099 = false) {
  const template = base.facts[0]!;
  const row = (key: string, category: string, value: unknown): TaxFactRow => ({
    ...template,
    id: `f-${key}`,
    key,
    category,
    value,
  });
  const key = form === "8865" ? makeForeignPartnershipK1FactKey(ID) : makePartnershipK1FactKey(ID);
  const facts = [
    ...base.facts.filter((fact) => !(without1099 && fact.key.endsWith(".interest"))),
    row(key, "k1", k1(form)),
    row(makeK1HoldingFactKey(ID), "k1", { owner: "taxpayer" }),
    ...(overlap === undefined ? [] : [row(FOREIGN_PARTNERSHIP_1099_OVERLAP_KEY, "k1", overlap)]),
  ];
  const result = evaluateScenario({
    filing: { id: "foreign-partnership-1099-overlap", taxYear: base.taxYear },
    facts,
    decisions: base.decisions,
    authEmail: null,
  });
  const field = (id: string) =>
    result.forms.get(id.split(".")[0]!)?.fields.find((each) => each.fieldId === id)?.result;
  const value = (id: string) => {
    const found = field(id);
    return found?.ok ? found.value : undefined;
  };
  return { field, value, pending: pendingInputs(result).pendingFacts };
}

describe("a foreign partnership's K-1 interest next to a Form 1099-INT", () => {
  it("asks whether a Form 1099 repeats the K-1, and line 2b waits for the answer", () => {
    const run = evaluate("8865");
    expect(run.pending).toContain(FOREIGN_PARTNERSHIP_1099_OVERLAP_KEY);
    expect(run.value("form-1040.line.2b")).toBeUndefined();
  });

  it("a no adds both: $330 + $2,000", () => {
    const run = evaluate("8865", false);
    expect(run.pending).not.toContain(FOREIGN_PARTNERSHIP_1099_OVERLAP_KEY);
    expect(run.value("form-1040.line.2b")).toBe(2330);
  });

  it("a yes is a named gap on line 2b, not $2,000 counted twice", () => {
    const run = evaluate("8865", true);
    expect(run.field("form-1040.line.2b")).toMatchObject({
      unsupported: true,
      reason: expect.stringContaining(FOREIGN_PARTNERSHIP_1099_OVERLAP_GAP),
    });
  });

  it("a Form 1065 K-1 that says the partnership is foreign asks too", () => {
    const run = evaluate("1065");
    expect(run.pending).toContain(FOREIGN_PARTNERSHIP_1099_OVERLAP_KEY);
  });

  it("asks nothing with no Form 1099-INT on the return (its 1099-DIV and 1099-B are another type)", () => {
    const run = evaluate("8865", undefined, true);
    expect(run.pending).not.toContain(FOREIGN_PARTNERSHIP_1099_OVERLAP_KEY);
    expect(run.value("form-1040.line.2b")).toBe(2000);
  });
});
