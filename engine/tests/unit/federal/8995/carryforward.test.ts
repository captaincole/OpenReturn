/*
 * Form 8995 line 7 as the engine evaluates it: the stated REIT/PTP loss carried
 * from the prior year (qbi.reit_ptp_loss_carryforward) against REIT dividends
 * from a 1099-DIV. The tcb-us-008 filer (MFS, under the threshold) without its
 * business, as in ../8995.test.ts.
 */

import { describe, expect, it } from "vitest";
import {
  QBI_REIT_PTP_LOSS_CARRYFORWARD_KEY,
  makeDividendFactKey,
  type DividendFactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../src/index.js";
import { tcbUs008Scenario as base } from "../../../scenarios/tcb-us-008/index.js";

const row = (category: string, key: string, value: unknown): TaxFactRow => ({
  id: `f-${key}`,
  userId: base.userId,
  taxYear: base.taxYear,
  category,
  key,
  value,
  sourceNote: "unit test",
  createdAt: "2026-12-01T00:00:00Z",
});

const reitDividends: DividendFactValue = {
  payerName: "Fund",
  payerTin: "00-0000001",
  box1a: 2000.4,
  box5: 2000.4,
};

const dividendFact = row("investment_income", makeDividendFactKey("fund"), reitDividends);
const carryforward = (amount: number) => row("other", QBI_REIT_PTP_LOSS_CARRYFORWARD_KEY, amount);

/* tcb-us-008 without its business and 1099-NEC, plus the given facts. */
function evaluate(facts: TaxFactRow[]) {
  const kept = base.facts.filter((fact) => fact.category !== "self_employment");
  const result = evaluateScenario({
    filing: { id: "form-8995-carryforward-test", taxYear: base.taxYear },
    facts: [...kept, ...facts],
    decisions: base.decisions,
    authEmail: null,
  });
  const valueOf = (formId: string, fieldId: string) => {
    const field = result.forms.get(formId)?.fields.find((each) => each.fieldId === fieldId);
    return field?.result.ok ? field.result.value : undefined;
  };
  const form = result.forms.get("form-8995");
  return {
    files: form?.mustFile.ok ? form.mustFile.value : undefined,
    line: (line: string) => valueOf("form-8995", `form-8995.0.${line}`),
    line13a: () => valueOf("form-1040", "form-1040.line.13a"),
    // A blank line is a blocked result too; an engine gap carries `unsupported`.
    isGap: (line: string) => {
      const result = form?.fields.find((each) => each.fieldId === `form-8995.0.${line}`)?.result;
      return result !== undefined && !result.ok && result.unsupported === true;
    },
  };
}

const REIT_LINES = ["line.6", "line.7", "line.8", "line.9", "line.10", "line.15", "line.17"];

describe("Form 8995 line 7, the REIT/PTP loss carried from the prior year", () => {
  it("is blank with no carryforward, and the REIT lines are as before", () => {
    const form = evaluate([dividendFact]);
    expect(form.isGap("line.7")).toBe(false);
    expect(REIT_LINES.map(form.line)).toEqual([2000, undefined, 2000, 400, 400, 400, 0]);
    expect(form.line13a()).toBe(400);
  });

  it("takes a smaller carried loss off the dividends: line 8 is 500, nothing carries on", () => {
    const form = evaluate([dividendFact, carryforward(1500)]);
    expect(REIT_LINES.map(form.line)).toEqual([2000, 1500, 500, 100, 100, 100, 0]);
    expect(form.line13a()).toBe(100);
  });

  it("carries the rest of a larger loss to next year on line 17, with no deduction", () => {
    const form = evaluate([dividendFact, carryforward(3000)]);
    expect(REIT_LINES.map(form.line)).toEqual([2000, 3000, 0, 0, 0, 0, 1000]);
    expect(form.line13a()).toBe(0);
  });

  it("does not file the form for a carryforward alone (no QBI, no REIT dividends)", () => {
    const form = evaluate([carryforward(3000)]);
    expect(form.files).not.toBe(true);
  });
});
