/*
 * Schedule C line 27a: "Attach Form 7205 to your tax return"
 * (irs-1040sc-inst-2025::sec::line-27a::b01), and the taxpayer "must file Form
 * 7205 to claim the deduction". A stated amount with no building fact is not
 * deducted (law audit schedule-c-F16). The tcb-us-008 consultant.
 */

import { describe, expect, it } from "vitest";
import { makeBusinessFactKey, type BusinessFactValue } from "../../../../src/facts/index.js";
import { evaluateScenario } from "../../../../src/index.js";
import { tcbUs008Scenario as base } from "../../../scenarios/tcb-us-008/index.js";

const KEY = makeBusinessFactKey("consulting");

function evaluate(amount: number | undefined) {
  const facts = base.facts.map((fact) => {
    if (fact.key !== KEY) return fact;
    const value = fact.value as BusinessFactValue;
    return {
      ...fact,
      value: { ...value, expenses: { ...value.expenses, energyEfficientBuildings: amount } },
    };
  });
  const result = evaluateScenario({
    filing: { id: "schedule-c-line-27a", taxYear: base.taxYear },
    facts,
    decisions: base.decisions,
    authEmail: null,
  });
  const field = (form: string, id: string) =>
    result.forms.get(form)?.fields.find((each) => each.fieldId === `${form}.${id}`)?.result;
  return {
    value: (form: string, id: string) => {
      const found = field(form, id);
      return found?.ok ? found.value : undefined;
    },
    gap: (form: string, id: string) => {
      const found = field(form, id);
      return found !== undefined && !found.ok && found.unsupported === true;
    },
  };
}

describe("line 27a without Form 7205 (schedule-c-F16)", () => {
  it("does not deduct a stated amount that no building fact claims", () => {
    const run = evaluate(1000);
    expect(run.gap("schedule-c", "0.line.27a")).toBe(true);
    expect(run.gap("schedule-c", "0.line.31")).toBe(true);
    expect(run.value("schedule-1", "0.line.3")).toBeUndefined();
  });

  it("leaves a business with no line 27a amount alone", () => {
    const run = evaluate(undefined);
    expect(run.value("schedule-c", "0.line.27a")).toBeUndefined();
    expect(run.gap("schedule-c", "0.line.31")).toBe(false);
  });
});
