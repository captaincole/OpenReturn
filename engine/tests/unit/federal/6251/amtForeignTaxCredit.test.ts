/*
 * Form 6251 line 8, the AMT foreign tax credit, from the AMT Forms 1116
 * (irs-6251-inst-2025::sec::foreign-earned-income-tax-worksheet-line-7::b04–b13).
 * The returns are three synthetic scenarios; their READMEs check each line by hand.
 */

import { describe, expect, it } from "vitest";
import { PRIOR_YEAR_KEYS } from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario, pendingInputs } from "../../../../src/index.js";
import { galadScenario } from "../../../scenarios/synthetic/galad/index.js";
import { ilyenaScenario } from "../../../scenarios/synthetic/ilyena/index.js";
import { weilinScenario } from "../../../scenarios/synthetic/weilin/index.js";
import type { Scenario } from "../../../types.js";

function evaluate(scenario: Scenario, facts: TaxFactRow[] = scenario.facts) {
  const result = evaluateScenario({
    filing: { id: scenario.name, taxYear: scenario.taxYear },
    facts,
    decisions: scenario.decisions,
  });
  const line = (formId: string, fieldId: string) => {
    const field = result.forms.get(formId)?.fields.find((each) => each.fieldId === fieldId);
    return field?.result.ok ? field.result.value : undefined;
  };
  return { result, line };
}

const L8 = "form-6251.0.line.8_amt_foreign_tax_credit";
const L9 = "form-6251.0.line.9_tentative_minimum_tax";
const L11 = "form-6251.0.line.11_amt";

describe("Form 6251 line 8 with Form 1116", () => {
  it("weilin: one general AMT Form 1116, no standard deduction for the AMT", () => {
    const { line } = evaluate(weilinScenario);
    // 93,000 / 403,000 = 0.2308 × 69,698 (Form 6251 line 7).
    expect(line("form-6251", L8)).toBe(16086);
    expect(line("form-6251", L9)).toBe(53612);
    expect(line("form-6251", L11)).toBe(0);
    expect(line("schedule-2", "schedule-2.0.line.2_alternative_minimum_tax")).toBe(0);
    expect(line("form-1040", "form-1040.line.18")).toBe(74854);
  });

  it("galad: the AMT adjustment of foreign qualified dividends and the AMT Worksheet for Line 18", () => {
    const { line } = evaluate(galadScenario);
    // General 5,624 + passive 2,911; line 18 = 206,105 − 28,305 × 0.4643.
    expect(line("form-6251", L8)).toBe(8535);
    expect(line("form-6251", L11)).toBe(0);
    expect(line("form-1040", "form-1040.line.22")).toBe(26369);
  });

  it("ilyena: the passive credit is its foreign tax, with an AMT carryover of 0", () => {
    const { line } = evaluate(ilyenaScenario);
    expect(line("form-6251", L8)).toBe(5375);
    expect(line("form-6251", L11)).toBe(0);
  });

  it("asks for the AMT carryover when the regular carryover is above 0, and waits for it", () => {
    const key = PRIOR_YEAR_KEYS.amtForeignTaxCarryoverPassive;
    const { result, line } = evaluate(
      galadScenario,
      galadScenario.facts.filter((fact) => fact.key !== key),
    );
    expect(pendingInputs(result).pendingFacts).toContain(key);
    expect(line("form-6251", L8)).toBeUndefined();
    expect(line("form-6251", L9)).toBeUndefined();
    expect(line("form-6251", L11)).toBeUndefined();
  });

  it("uses a stated AMT carryover on line 10 of the passive AMT Form 1116", () => {
    const key = PRIOR_YEAR_KEYS.amtForeignTaxCarryoverPassive;
    const facts = ilyenaScenario.facts.map((fact) =>
      fact.key === key ? { ...fact, value: 1000 } : fact,
    );
    // Passive line 14 is 380 + 1,000, so line 24 is the limit 9,500 / 169,500 × 21,164 = 1,185.
    expect(evaluate(ilyenaScenario, facts).line("form-6251", L8)).toBe(4995 + 1185);
  });
});
