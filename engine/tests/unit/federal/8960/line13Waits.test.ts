/*
 * Form 8960 line 13 while Form 1040 line 11b waits (8960-F11): "your MAGI is
 * your AGI as reported on Form 1040" (irs-8960-inst-2025::sec::line-13-modified-adjusted-gross-income-magi::b01).
 * berelain's print shop with line G "No" and no answer for its earlier
 * passive losses leaves Schedule C line 31, and so AGI, blank; a 300,000 W-2
 * puts her over the threshold, and the passive business files Form 8960.
 */

import { describe, expect, it } from "vitest";
import { makeW2FactKey } from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../src/index.js";
import { berelainScenario as base } from "../../../scenarios/synthetic/berelain/index.js";

const template = base.facts.find((fact) => fact.category === "wages")!;

const bigW2: TaxFactRow = {
  ...template,
  id: "f-big-w2",
  key: makeW2FactKey("plains-hospital"),
  value: {
    ...(template.value as object),
    employerName: "Plains Regional Hospital",
    box1: 300000,
    box2: 60000,
    box3: 176100,
    box4: 10918,
    box5: 300000,
    box6: 4350,
  },
};

const passive = (fact: TaxFactRow): TaxFactRow =>
  fact.category === "self_employment" && (fact.value as { activity?: unknown }).activity
    ? { ...fact, value: { ...(fact.value as object), materiallyParticipated: false } }
    : fact;

function evaluate(facts: TaxFactRow[]) {
  const result = evaluateScenario({
    filing: { id: "form-8960-line-13-waits-test", taxYear: base.taxYear },
    facts,
    decisions: base.decisions,
    authEmail: null,
  });
  return (formId: string, id: string) => {
    const found = result.forms
      .get(formId)
      ?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
    return found?.ok ? found.value : undefined;
  };
}

describe("Form 8960 line 13 while AGI waits (8960-F11)", () => {
  it("waits with Form 1040 line 11b, so lines 15 to 17 show no $0", () => {
    const value = evaluate([...base.facts.map(passive), bigW2]);
    expect(value("form-1040", "line.11b")).toBeUndefined();
    expect(value("form-8960", "0.line.13")).toBeUndefined();
    expect(value("form-8960", "0.line.17")).toBeUndefined();
  });
});
