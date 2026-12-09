/*
 * Law audit schedule-se-F1: line 8a is "Total social security wages and tips
 * (total of boxes 3 and 7 on Form(s) W-2) and railroad retirement (tier 1)
 * compensation. If $176,100 or more, skip lines 8b through 10"
 * (irs-1040sse-face-2025::sec::face-part-i::b02). guybon's railroad W-2
 * (box 14 "RRTA compensation") with a Schedule C business for him.
 */

import { describe, expect, it } from "vitest";
import {
  makeBusinessFactKey,
  makeW2FactKey,
  type BusinessFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../src/index.js";
import { guybonW2 } from "../../../scenarios/synthetic/guybon/facts.js";
import { guybonScenario as base } from "../../../scenarios/synthetic/guybon/index.js";

const template = base.facts.find((fact) => fact.category === "wages")!;
const others = base.facts.filter((fact) => fact.category !== "wages");

const business: TaxFactRow = {
  ...template,
  id: "f-consulting",
  category: "self_employment",
  key: makeBusinessFactKey("consulting"),
  value: {
    owner: "taxpayer",
    activity: "Rail safety consulting",
    code: "541690",
    name: "consulting",
    accountingMethod: "cash",
    materiallyParticipated: true,
    startedThisYear: false,
    paymentsRequire1099: false,
    sellsGoods: false,
    grossReceipts: 20000,
    expenses: {},
    specifiedService: false,
    w2WagesPaid: 0,
    qualifiedPropertyUbia: 0,
  } satisfies BusinessFactValue,
};

const railroad = (compensation: number): W2FactValue => ({
  ...guybonW2,
  box14: [
    { label: "RRTA compensation", amount: compensation },
    { label: "Tier 1 tax", amount: 0.062 * Math.min(compensation, 176100) },
  ],
});

function evaluate(w2: W2FactValue) {
  return evaluateScenario({
    filing: { id: "schedule-se-railroad", taxYear: base.taxYear },
    facts: [...others, { ...template, key: makeW2FactKey("rail"), value: w2 }, business],
    decisions: base.decisions,
    authEmail: null,
  });
}

function lines(w2: W2FactValue) {
  const result = evaluate(w2);
  const field = (id: string) =>
    result.forms.get("schedule-se")?.fields.find((each) => each.fieldId === `schedule-se.${id}`)
      ?.result;
  return (id: string) => {
    const found = field(id);
    return found?.ok ? found.value : found;
  };
}

describe("schedule-se-F1: railroad retirement (tier 1) compensation on line 8a", () => {
  it("$180,000 of tier 1 compensation fills the base: line 10 is not figured, line 12 is line 11", () => {
    const value = lines(railroad(180000));
    // Line 6: 20,000 x 92.35% = 18,470. Line 8a: 176,100, so lines 8b to 10 are skipped.
    expect(value("0.line.6")).toBe(18470);
    expect(value("0.line.8a")).toBe(176100);
    expect(value("0.line.10")).not.toEqual(expect.any(Number));
    expect(value("0.line.12")).toBe(536); // 18,470 x 2.9% = 535.63
  });

  it("$100,000 of tier 1 compensation leaves $76,100 of the base: line 10 is 12.4% of line 6", () => {
    const value = lines(railroad(100000));
    expect(value("0.line.8a")).toBe(100000);
    expect(value("0.line.9")).toBe(76100);
    expect(value("0.line.10")).toBe(2290);
  });

  it("a railroad W-2 with no RRTA compensation entry: line 8a waits and the W-2 is asked", () => {
    const unread: W2FactValue = { ...guybonW2, box14: [{ label: "Tier 1 tax", amount: 10918.2 }] };
    const value = lines(unread);
    // Line 11 reads line 6 alone; lines 8a, 9, 10 and 12 wait (not 0, not a gap).
    expect(value("0.line.11")).toBe(536);
    for (const id of ["0.line.8a", "0.line.8d", "0.line.9", "0.line.10", "0.line.12"]) {
      expect(value(id)).toMatchObject({ ok: false, reason: expect.stringContaining("blocked") });
      expect(value(id)).not.toMatchObject({ unsupported: true });
    }
    const missing = evaluate(unread).filingInfo.missingInputs?.["schedule-se"];
    expect(missing).toContain(makeW2FactKey("rail"));
  });
});
