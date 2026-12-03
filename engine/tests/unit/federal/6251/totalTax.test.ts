/*
 * Law audit 6251-F2: a gap on line 7 or in Part III must not leave line 11
 * blank while Form 1040 prints its total tax without the AMT. Line 11: "Enter
 * here and on Schedule 2 (Form 1040), line 2" (irs-6251-face-2025::sec::face-part-ii::b02);
 * Part III line 14: "Enter the amount from Schedule D (Form 1040), line 19"
 * (irs-6251-face-2025::sec::face-part-iii::b01).
 */

import { describe, expect, it } from "vitest";
import { AMT_KEYS, makeDividendFactKey } from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../src/index.js";
import { bairScenario } from "../../../scenarios/synthetic/bair/index.js";
import { tcbUs001Scenario } from "../../../scenarios/tcb-us-001/index.js";
import type { Scenario } from "../../../types.js";

const row = (scenario: Scenario, category: string, key: string, value: unknown): TaxFactRow => ({
  ...scenario.facts[0]!,
  id: `f-${key}`,
  category,
  key,
  value,
});

function evaluate(scenario: Scenario, facts: TaxFactRow[]) {
  const result = evaluateScenario({
    filing: { id: "form-6251-total-tax", taxYear: scenario.taxYear },
    facts,
    decisions: scenario.decisions,
    authEmail: null,
  });
  const field = (formId: string, fieldId: string) =>
    result.forms.get(formId)?.fields.find((each) => each.fieldId === fieldId)?.result;
  const value = (formId: string, fieldId: string) => {
    const found = field(formId, fieldId);
    return found?.ok ? found.value : undefined;
  };
  return { field, value };
}

const LINE_7 = "form-6251.0.line.7_tax_on_line_6";
const LINE_11 = "form-6251.0.line.11_amt";
const SCHEDULE_2_LINE_2 = "schedule-2.0.line.2_alternative_minimum_tax";

describe("the AMT reaches the total tax, or the total tax is not printed", () => {
  it("a $250,000 spread and unrecaptured section 1250 gain on Schedule D line 19: Part III is figured", () => {
    // tcb-us-001 states a $250,000 spread; a fund adds $5,000 of capital gain distributions, $3,000 of it box 2b.
    const fund = row(tcbUs001Scenario, "investment_income", makeDividendFactKey("realty-fund"), {
      payerName: "Realty fund",
      box1a: 0,
      box2a: 5000,
      box2b: 3000,
    });
    const run = evaluate(tcbUs001Scenario, [...tcbUs001Scenario.facts, fund]);
    expect(run.value("schedule-d", "schedule-d.1.line.19_unrecaptured_sec1250_gain")).toBe(3000);
    expect(run.value("form-6251", "form-6251.1.line.14_schedule_d_line_19")).toBe(3000);
    const line7 = run.value("form-6251", LINE_7);
    expect(typeof line7).toBe("number");
    const line11 = run.value("form-6251", LINE_11) as number;
    expect(line11).toBeGreaterThan(0);
    expect(run.value("schedule-2", SCHEDULE_2_LINE_2)).toBe(line11);
    expect(run.value("form-1040", "form-1040.line.17")).toBe(line11);
  });

  it("Form 2555 with a $250,000 spread: line 7 is a gap, and Form 1040 lines 17 and 18 print no number", () => {
    const spread = row(bairScenario, "other", AMT_KEYS.isoExerciseSpread, 250000);
    const run = evaluate(bairScenario, [...bairScenario.facts, spread]);
    expect(run.field("form-6251", LINE_7)).toMatchObject({ ok: false, unsupported: true });
    for (const [formId, fieldId] of [
      ["form-6251", LINE_11],
      ["schedule-2", SCHEDULE_2_LINE_2],
      ["form-1040", "form-1040.line.17"],
      ["form-1040", "form-1040.line.18"],
      ["form-1040", "form-1040.line.24"],
    ]) {
      expect(run.field(formId, fieldId)?.ok, fieldId).toBe(false);
    }
  });
});
