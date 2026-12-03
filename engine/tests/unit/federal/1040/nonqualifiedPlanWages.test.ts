/*
 * Law audit 1040-F22: "If you received a pension or an annuity from a
 * nonqualified deferred compensation plan or a nongovernmental section 457
 * plan and it was reported in box 1 of Form W-2, do not include this amount on
 * Form 1040, line 1a. This amount is reported on Schedule 1, line 8t"
 * (irs-1040-inst-2025::sec::line-1a::b02); it "may be shown in box 11 of Form
 * W-2" (::line-8t::b01). The finding's example: a W-2 of $15,000 in box 1 and
 * $15,000 in box 11 (the caraline scenario's identity).
 */

import { describe, expect, it } from "vitest";
import { makeW2FactKey, OTHER_INCOME_KEYS, type W2FactValue } from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario, pendingInputs } from "../../../../src/index.js";
import { caralineScenario as base } from "../../../scenarios/synthetic/caraline/index.js";

const identity = base.facts.filter((fact) => fact.category === "identity");
const template = base.facts[0]!;

const row = (category: string, key: string, value: unknown): TaxFactRow => ({
  ...template,
  id: `f-${key}`,
  category,
  key,
  value,
});

const w2 = row("wages", makeW2FactKey("old-mill"), {
  owner: "taxpayer",
  employerName: "Old Mill Paper Co",
  employerEin: "00-0000303",
  box1: 15000,
  box2: 1500,
  box3: 0,
  box5: 0,
  box11: 15000,
} satisfies W2FactValue);

const answer = (amount: number) =>
  row("other", OTHER_INCOME_KEYS.nonqualifiedPensionInW2Box1, amount);

function evaluate(facts: TaxFactRow[]) {
  const result = evaluateScenario({
    filing: { id: "nonqualified-plan", taxYear: base.taxYear },
    facts: [...identity, ...facts],
    decisions: base.decisions,
    authEmail: null,
  });
  const found = (formId: string, line: string) =>
    result.forms.get(formId)?.fields.find((each) => each.fieldId === `${formId}.${line}`)?.result;
  const value = (formId: string, line: string) => {
    const each = found(formId, line);
    return each?.ok ? each.value : undefined;
  };
  return { found, value, pending: pendingInputs(result) };
}

describe("1040-F22: a W-2 with box 11", () => {
  it("asks how much of box 1 is a nonqualified plan's pension, and line 1a waits", () => {
    const run = evaluate([w2]);
    expect(run.pending.pendingFacts).toContain(OTHER_INCOME_KEYS.nonqualifiedPensionInW2Box1);
    expect(run.found("form-1040", "line.1a")).toMatchObject({ ok: false });
    expect(run.value("form-1040", "line.1a")).not.toBe(15000);
  });

  it("moves the pension to Schedule 1 line 8t", () => {
    const run = evaluate([w2, answer(15000)]);
    expect(run.value("form-1040", "line.1a")).toBe(0);
    expect(run.value("schedule-1", "0.line.8t")).toBe(15000);
    expect(run.pending.pendingFacts).not.toContain(OTHER_INCOME_KEYS.nonqualifiedPensionInW2Box1);
  });

  it("keeps box 1 on line 1a when box 11 is a deferral, not a pension", () => {
    expect(evaluate([w2, answer(0)]).value("form-1040", "line.1a")).toBe(15000);
  });

  it("asks nothing of a W-2 with no box 11", () => {
    const plain = row("wages", makeW2FactKey("old-mill"), {
      ...(w2.value as W2FactValue),
      box11: 0,
    });
    const run = evaluate([plain]);
    expect(run.pending.pendingFacts).not.toContain(OTHER_INCOME_KEYS.nonqualifiedPensionInW2Box1);
    expect(run.value("form-1040", "line.1a")).toBe(15000);
  });
});
