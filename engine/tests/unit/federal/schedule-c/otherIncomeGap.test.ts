/*
 * Schedule C line 7 is "Add lines 5 and 6" (the form face): a line 6 amount the
 * engine cannot add holds line 7 and the lines after it, and the forms that
 * read the profit wait (law audit schedule-c-F3). The tcb-us-008 consultant on
 * the accrual method, with a Form 4136 claim for its business.
 */

import { describe, expect, it } from "vitest";
import {
  makeBusinessFactKey,
  makeFuelTaxActivityFactKey,
  type BusinessFactValue,
  type FuelTaxActivityFactValue,
} from "../../../../src/facts/index.js";
import { evaluateScenario } from "../../../../src/index.js";
import { tcbUs008Scenario as base } from "../../../scenarios/tcb-us-008/index.js";

const KEY = makeBusinessFactKey("consulting");

const fuelClaim: FuelTaxActivityFactValue = {
  kind: "business",
  businessKey: KEY,
  claims: [{ line: "3b", gallons: 1000, actualFuelCost: 3500, typeOfUse: 1 }],
};

function evaluate(method: "cash" | "accrual") {
  const facts = base.facts.map((fact) =>
    fact.key === KEY
      ? { ...fact, value: { ...(fact.value as BusinessFactValue), accountingMethod: method } }
      : fact,
  );
  const result = evaluateScenario({
    filing: { id: "schedule-c-line-6-gap", taxYear: base.taxYear },
    facts: [
      ...facts,
      {
        ...facts[0]!,
        key: makeFuelTaxActivityFactKey("consulting"),
        category: "other",
        value: fuelClaim,
      },
    ],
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
    unsupported: (form: string, id: string) => {
      const found = field(form, id);
      return found && !found.ok && found.unsupported === true ? found.reason : undefined;
    },
  };
}

describe("a line 6 amount the engine cannot add (schedule-c-F3)", () => {
  it("holds line 7 and line 31, and leaves Schedule 1 line 3 blank", () => {
    const run = evaluate("accrual");
    expect(run.unsupported("schedule-c", "0.line.6")).toMatch(/accrual/);
    expect(run.unsupported("schedule-c", "0.line.7")).toMatch(/accrual/);
    expect(run.unsupported("schedule-c", "0.line.29")).toMatch(/accrual/);
    expect(run.unsupported("schedule-c", "0.line.31")).toMatch(/accrual/);
    expect(run.value("schedule-1", "0.line.3")).toBeUndefined();
  });

  it("changes nothing for a business on the cash method", () => {
    const run = evaluate("cash");
    expect(run.value("schedule-c", "0.line.7")).toBe(3882);
    expect(typeof run.value("schedule-1", "0.line.3")).toBe("number");
  });
});
