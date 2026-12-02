/*
 * Schedule 1 line 10 adds line 4 (Form 4797 line 18b). A passive rental's loss
 * on Form 4797 line 2 or 10 goes on as Form 8582 allows it
 * (irs-4797-inst-2025::sec::passive-loss-limitations::b01; 4797/passiveLimit.ts).
 * The made-up taxpayer mierin has such losses: Form 8582 allows 10,000 of her
 * passive losses, all of her passive income, so line 4 and Schedule E line 26
 * offset and line 10 is 0. Without her loss sales the form has only a gain.
 */

import { describe, expect, it } from "vitest";
import { evaluateScenario } from "../../../../src/index.js";
import { decisionsWithPreparerStyle } from "../../../helpers/preparer.js";
import { mierinScenario } from "../../../scenarios/synthetic/mierin/index.js";
import type { Scenario } from "../../../types.js";

const LOSS_SALES = ["condo-furniture", "condo-television", "cottage-furniture"];

function resultsOf(scenario: Scenario) {
  const evaluated = evaluateScenario({
    filing: { id: scenario.name, taxYear: scenario.taxYear },
    facts: scenario.facts,
    decisions: decisionsWithPreparerStyle(scenario),
  });
  const field = (formId: string, fieldId: string) =>
    evaluated.forms.get(formId)?.fields.find((each) => each.fieldId === fieldId)?.result;
  return {
    line4: field("schedule-1", "schedule-1.0.line.4"),
    line5: field("schedule-1", "schedule-1.0.line.5"),
    line10: field("schedule-1", "schedule-1.0.line.10"),
    line9of1040: field("form-1040", "form-1040.line.9"),
  };
}

describe("Schedule 1 line 10 with a passive loss on Form 4797", () => {
  it("adds the allowed loss of line 4, and Form 1040 line 9 totals", () => {
    const { line4, line5, line10, line9of1040 } = resultsOf(mierinScenario);
    expect(line4).toMatchObject({ ok: true, value: -785 });
    expect(line5).toMatchObject({ ok: true, value: 785 });
    expect(line10).toMatchObject({ ok: true, value: 0 });
    expect(line9of1040).toMatchObject({ ok: true, value: 142000 });
  });

  it("adds line 4 when Form 4797 has only a gain", () => {
    const gainOnly: Scenario = {
      ...mierinScenario,
      facts: mierinScenario.facts.filter(
        (fact) => !LOSS_SALES.some((slug) => fact.key.endsWith(slug)),
      ),
    };
    const { line4, line10 } = resultsOf(gainOnly);
    expect(line4).toMatchObject({ ok: true, value: 2000 });
    expect(line10).toMatchObject({ ok: true, value: expect.any(Number) });
  });
});
