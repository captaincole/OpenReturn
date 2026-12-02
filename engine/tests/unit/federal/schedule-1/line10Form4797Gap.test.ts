/*
 * Schedule 1 line 10 adds line 4 (Form 4797 line 18b). While Form 4797's
 * summary is a gap (a passive loss on line 2 or 10 before Form 8582,
 * irs-4797-inst-2025::sec::passive-loss-limitations::b01), line 10 is that gap,
 * not a total that adds line 4 as 0. The made-up taxpayer mierin has such a
 * loss; without her loss sales the form has only a gain and line 10 adds it.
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
    line10: field("schedule-1", "schedule-1.0.line.10"),
    line9of1040: field("form-1040", "form-1040.line.9"),
  };
}

describe("Schedule 1 line 10 with a Form 4797 gap on line 4", () => {
  it("is the Form 4797 gap, and Form 1040 line 9 does not total", () => {
    const { line4, line10, line9of1040 } = resultsOf(mierinScenario);
    expect(line4).toMatchObject({ ok: false, unsupported: true });
    expect(line10).toMatchObject({ ok: false, unsupported: true });
    expect((line10 as { reason: string }).reason).toContain("Form 4797:");
    expect(line9of1040).not.toMatchObject({ ok: true, value: expect.any(Number) });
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
