/*
 * The farming loss Part II carries back (172-F4): "The amount that would be
 * the NOL for the tax year if only income and deductions from farming
 * businesses ... were taken into account" (irs-172-inst-2025::sec::when-to-use-an-nol::b02).
 * A farm's self-employed health insurance (Schedule 1 line 17, a Form 7206
 * plan established under the farm) is a deduction from that farming business.
 * Galina (an $80,000 farm loss) is the base.
 */

import { describe, expect, it } from "vitest";
import {
  makeArmedForcesMoveFactKey,
  makeFarmFactKey,
  makeSelfEmployedHealthPlanFactKey,
  type ArmedForcesMoveFactValue,
  type FarmFactValue,
  type SelfEmployedHealthPlanFactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../src/index.js";
import { farm } from "../../../scenarios/synthetic/galina/facts.js";
import { galinaScenario as galina } from "../../../scenarios/synthetic/galina/index.js";

const row = (category: string, key: string, value: unknown): TaxFactRow => ({
  ...galina.facts[0]!,
  id: `f-${key}`,
  category,
  key,
  value,
});

/* Farm A: $30,000 of profit; the plan under it pays $6,000 of premiums. */
const FARM_A = makeFarmFactKey("hay-meadow");
const farmA: FarmFactValue = { ...farm, activity: "Hay", productSales: 30000, expenses: {} };
const plan: SelfEmployedHealthPlanFactValue = {
  description: "Prairie family plan",
  establishedUnder: { kind: "schedule_f", factKey: FARM_A },
  healthPremiums: 6000,
};
/* $20,000 of Armed Forces moving expenses, a business deduction outside farming, so the NOL is more than the farms' net loss. */
const move: ArmedForcesMoveFactValue = {
  description: "Permanent change of station",
  certifiesRequirements: true,
  governmentReimbursements: 0,
  householdGoods: 20000,
  travel: {},
};

function evaluate(facts: TaxFactRow[]) {
  const result = evaluateScenario({
    filing: { id: "form-172-farming-loss", taxYear: galina.taxYear },
    facts,
    decisions: galina.decisions,
    authEmail: null,
  });
  return (formId: string, id: string) => {
    const found = result.forms
      .get(formId)
      ?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
    return found?.ok ? found.value : undefined;
  };
}

describe("the farming loss with a farm's health insurance", () => {
  const facts = [
    ...galina.facts,
    row("self_employment", FARM_A, farmA),
    row("health_coverage", makeSelfEmployedHealthPlanFactKey("prairie"), plan),
    row("other", makeArmedForcesMoveFactKey("pcs"), move),
  ];

  it("adds Farm A's $6,000 deduction to the farms' $50,000 net loss: $56,000 carried back", () => {
    const value = evaluate(facts);
    expect(value("schedule-1", "0.line.6")).toBe(-50000);
    expect(value("schedule-1", "1.line.17")).toBe(6000);
    const nol = value("form-172", "0.part1.24_net_operating_loss");
    expect(typeof nol === "number" && nol <= -56000).toBe(true);
    expect(value("form-172", "1.part2.1_nol_deduction_2nd_preceding")).toBe(56000);
  });
});
