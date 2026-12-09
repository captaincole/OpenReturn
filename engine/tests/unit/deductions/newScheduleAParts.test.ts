/*
 * The itemize-or-standard comparison counts Schedule A's newer parts as
 * Schedule A does: the federal estate tax of a Form 4972 Part II alone on line
 * 16 (irs-4972-inst-2025::sec::line-6::b02) and the self-employed premiums
 * Schedule 1 line 17 does not take on line 1
 * (irs-7206-inst-2025::sec::general-instructions::b09). The comparison's
 * itemized total is Schedule A line 17 of an itemized run of the same facts.
 */

import { describe, expect, it } from "vitest";
import {
  makeLumpSumDistributionFactKey,
  makeRetirementDistributionFactKey,
  makeSelfEmployedHealthPlanFactKey,
  type LumpSumDistributionFactValue,
  type RetirementDistributionFactValue,
  type SelfEmployedHealthPlanFactValue,
} from "../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../src/facts/rows.js";
import { evaluateScenario } from "../../../src/index.js";
import { decisionRow } from "../../helpers/fixtureBuilders.js";
import { ispanScenario } from "../../scenarios/synthetic/ispan/index.js";
import { LUMP_SUM_KEY } from "../../scenarios/synthetic/siuan/facts.js";
import { siuanScenario } from "../../scenarios/synthetic/siuan/index.js";
import type { Scenario } from "../../types.js";

const LINE_17 = "schedule-a.0.line.17_total_itemized_deductions";

const itemizedOf = (scenario: Scenario): AIDecisionRow[] => [
  ...scenario.decisions.filter((each) => each.decisionKey !== "decisions.itemize_vs_standard"),
  decisionRow({
    userId: scenario.userId,
    taxYear: scenario.taxYear,
    key: "decisions.itemize_vs_standard",
    decision: "itemized",
    rationale: "test",
  }),
];

/* Schedule A line 17 of an itemized run, and the comparison's federal itemized total. */
function totals(scenario: Scenario, facts: TaxFactRow[]) {
  const result = evaluateScenario({
    filing: { id: "deductions-new-parts", taxYear: scenario.taxYear },
    facts,
    decisions: itemizedOf(scenario),
    authEmail: null,
  });
  const line17 = result.forms
    .get("schedule-a")
    ?.fields.find((field) => field.fieldId === LINE_17)?.result;
  return {
    line17: line17?.ok ? line17.value : undefined,
    compared: result.deductions.comparison?.federal?.itemized,
    line1: result.forms
      .get("schedule-a")
      ?.fields.find((field) => field.fieldId === "schedule-a.0.line.1_medical_dental_expenses")
      ?.result,
    line16: result.forms
      .get("schedule-a")
      ?.fields.find(
        (field) => field.fieldId === "schedule-a.0.line.16_other_itemized_deductions_amount",
      )?.result,
  };
}

describe("the comparison and Schedule A's newer parts", () => {
  it("counts the $8,000 of federal estate tax on line 16 (Form 4972 Part II alone)", () => {
    const father = makeLumpSumDistributionFactKey("father");
    const template = siuanScenario.facts.find((fact) => fact.key === father)!;
    const row1099 = siuanScenario.facts.find((fact) => fact.key === LUMP_SUM_KEY)!;
    const facts = [
      ...siuanScenario.facts.filter((fact) => fact.key !== father && fact.key !== LUMP_SUM_KEY),
      {
        ...template,
        value: {
          ...(template.value as LumpSumDistributionFactValue),
          includeNua: false,
          deathBenefitExclusion: undefined,
          tenYearOption: false,
          federalEstateTax: 10_000,
        },
      },
      {
        ...row1099,
        id: "f-lump-sum",
        key: makeRetirementDistributionFactKey("harlow-tool-works", "lump-sum"),
        value: {
          ...(row1099.value as RetirementDistributionFactValue),
          box1: 100_000,
          box2a: 100_000,
          box3: 20_000,
          box6: 0,
          box8: 0,
        },
      },
    ];
    const run = totals(siuanScenario, facts);
    expect(run.line16).toMatchObject({ ok: true, value: 8_000 });
    expect(run.line17).toEqual(expect.any(Number));
    expect(run.compared).toBe(run.line17);
  });

  it("counts the premiums over Schedule 1 line 17 on line 1 (Form 7206)", () => {
    const isPlan = (fact: TaxFactRow) => fact.key.startsWith("se_health_plan.");
    const template = ispanScenario.facts.find(isPlan)!;
    const facts = [
      ...ispanScenario.facts.filter((fact) => !isPlan(fact)),
      {
        ...template,
        id: "f-all",
        key: makeSelfEmployedHealthPlanFactKey("all"),
        value: {
          ...(template.value as SelfEmployedHealthPlanFactValue),
          healthPremiums: 200000,
          longTermCare: undefined,
        },
      },
      {
        ...template,
        id: "f-medical",
        category: "medical",
        key: "medical.expenses_total",
        value: 5000,
      },
    ];
    const run = totals(ispanScenario, facts);
    const line1 = run.line1?.ok ? (run.line1.value as number) : 0;
    expect(line1).toBeGreaterThan(5000);
    expect(run.line17).toEqual(expect.any(Number));
    expect(run.compared).toBe(run.line17);
  });
});
