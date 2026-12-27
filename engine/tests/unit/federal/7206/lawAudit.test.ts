/*
 * Law-audit findings of Form 7206 (docs/law-audit/fixes/7206.md): two plans
 * under one business (F1), and the premiums over line 13 on Schedule A line 1
 * (F2). The synthetic ispan scenario is the base.
 */

import { describe, expect, it } from "vitest";
import {
  makeSelfEmployedHealthPlanFactKey,
  type SelfEmployedHealthPlanFactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../src/index.js";
import { ispanScenario as base } from "../../../scenarios/synthetic/ispan/index.js";

const isPlan = (fact: TaxFactRow) => fact.key.startsWith("se_health_plan.");
const template = base.facts.find(isPlan)!;
const basePlan = template.value as SelfEmployedHealthPlanFactValue;

const plan = (slug: string, healthPremiums: number): TaxFactRow => ({
  ...template,
  id: `f-${slug}`,
  key: makeSelfEmployedHealthPlanFactKey(slug),
  value: { ...basePlan, healthPremiums, longTermCare: undefined },
});

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "form-7206-law-audit", taxYear: base.taxYear },
    facts: [...base.facts.filter((fact) => !isPlan(fact)), ...facts],
    decisions,
    authEmail: null,
  });
  const value = (formId: string, id: string) => {
    const found = result.forms
      .get(formId)
      ?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
    return found?.ok ? found.value : undefined;
  };
  return { result, value };
}

const LINE_13 = "0.line.13_earned_income_limit";
const LINE_17 = "1.line.17";

describe("7206-F1: two plans under one business share its line 13", () => {
  it("one Form 7206 for the business; line 17 is line 13, not line 13 twice", () => {
    // One plan: the Form 1040 worksheet caps the $200,000 at the business's limit.
    const limit = evaluate([plan("all", 200000)]).value("schedule-1", LINE_17) as number;
    expect(limit).toBeLessThan(200000);
    const two = evaluate([plan("medical", 150000), plan("dental", 50000)]);
    expect(two.result.filingInfo.form7206Plans).toHaveLength(1);
    expect(two.value("form-7206", "0.line.1_health_insurance_paid")).toBe(200000);
    expect(two.value("form-7206", LINE_13)).toBe(limit);
    expect(two.value("schedule-1", LINE_17)).toBe(limit);
  });
});

describe("7206-F2: premiums over line 13 go on Schedule A line 1", () => {
  const itemized = [
    ...base.decisions.filter((each) => each.decisionKey !== "decisions.itemize_vs_standard"),
    { ...base.decisions[0]!, decisionKey: "decisions.itemize_vs_standard", decision: "itemized" },
  ] as AIDecisionRow[];
  const medical = (amount: number): TaxFactRow => ({
    ...template,
    id: "f-medical",
    category: "medical",
    key: "medical.expenses_total",
    value: amount,
  });

  it("$200,000 of premiums and a lower limit: line 1 is $5,000 of other bills plus the rest", () => {
    const limit = evaluate([plan("all", 200000)]).value("schedule-1", LINE_17) as number;
    const run = evaluate([plan("all", 200000), medical(5000)], itemized);
    expect(run.value("schedule-a", "0.line.1_medical_dental_expenses")).toBe(5000 + 200000 - limit);
  });

  it("rounds line 1 when the other bills have cents", () => {
    const limit = evaluate([plan("all", 200000)]).value("schedule-1", LINE_17) as number;
    const run = evaluate([plan("all", 200000), medical(5000.6)], itemized);
    expect(run.value("schedule-a", "0.line.1_medical_dental_expenses")).toBe(5001 + 200000 - limit);
  });

  it("premiums all deducted on line 17: line 1 is the other bills only", () => {
    const run = evaluate([plan("all", 9000), medical(5000)], itemized);
    expect(run.value("schedule-1", LINE_17)).toBe(9000);
    expect(run.value("schedule-a", "0.line.1_medical_dental_expenses")).toBe(5000);
  });
});
