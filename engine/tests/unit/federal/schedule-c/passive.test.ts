/*
 * Schedule C line 31 for a passive business (line G "No"): a profit with no
 * prior year unallowed passive loss is the net profit; a loss or a prior year
 * loss goes through Form 8582 (irs-1040sc-inst-2025::sec::line-31::b01),
 * which the engine does not do for a business (law audit schedule-c-F2).
 */

import { describe, expect, it } from "vitest";
import { makeBusinessFactKey, type BusinessFactValue } from "../../../../src/facts/index.js";
import { netProfit } from "../../../../src/federal/schedule-c/lines.js";
import { evaluateScenario } from "../../../../src/index.js";
import { tcbUs008Scenario as base } from "../../../scenarios/tcb-us-008/index.js";

const passive = (change: Partial<BusinessFactValue> = {}): BusinessFactValue => ({
  activity: "equipment leasing",
  grossReceipts: 30000,
  sellsGoods: false,
  materiallyParticipated: false,
  expenses: { supplies: 10000 },
  ...change,
});

describe("line 31 for a passive business (schedule-c-F2)", () => {
  it("is the profit when there is no prior year unallowed loss", () => {
    const business = passive({ priorYearUnallowedLoss: 0 });
    expect(netProfit(business, [business])).toBe(20000);
  });

  it("waits for the prior year loss answer", () => {
    const business = passive();
    expect(netProfit(business, [business])).toBeUndefined();
  });

  it("is blank for a loss or a prior year loss: Form 8582 decides it", () => {
    const loss = passive({
      grossReceipts: 0,
      priorYearUnallowedLoss: 0,
      allInvestmentAtRisk: true,
    });
    const carried = passive({ priorYearUnallowedLoss: 5000 });
    expect(netProfit(loss, [loss])).toBeUndefined();
    expect(netProfit(carried, [carried])).toBeUndefined();
  });
});

const KEY = makeBusinessFactKey("consulting");

function scheduleC(change: Partial<BusinessFactValue>) {
  const facts = base.facts.map((fact) =>
    fact.key === KEY
      ? { ...fact, value: { ...(fact.value as BusinessFactValue), ...change } }
      : fact,
  );
  const result = evaluateScenario({
    filing: { id: "schedule-c-passive", taxYear: base.taxYear },
    facts,
    decisions: base.decisions,
    authEmail: null,
  });
  const form = result.forms.get("schedule-c")!;
  const line31 = form.fields.find((each) => each.fieldId === "schedule-c.0.line.31")!.result;
  return { line31, missing: form.missingInputs };
}

describe("Schedule C as evaluated, line G No", () => {
  it("asks the prior year passive loss", () => {
    expect(scheduleC({ materiallyParticipated: false }).missing).toContain(KEY);
  });

  it("prints the profit with no prior year loss", () => {
    const { line31, missing } = scheduleC({
      materiallyParticipated: false,
      priorYearUnallowedLoss: 0,
    });
    expect(missing).not.toContain(KEY);
    expect(line31.ok && typeof line31.value).toBe("number");
  });

  it("names the gap with a prior year loss", () => {
    const { line31 } = scheduleC({ materiallyParticipated: false, priorYearUnallowedLoss: 500 });
    expect(!line31.ok && line31.unsupported === true ? line31.reason : undefined).toMatch(
      /Form 8582/,
    );
  });
});
