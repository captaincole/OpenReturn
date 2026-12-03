/*
 * Law audit schedule-3-F2: "If you made the election to defer net income tax
 * attributable to the gain on the sale or exchange of qualified farmland
 * property, use Form 1062 ... On line 13z, enter 75% of your applicable net tax
 * liability from Form 1062, line 14. Identify as '1062NL'"
 * (irs-1040-inst-2025::sec::virgin-islands-enter-form-8689-and::b01). The
 * synthetic nacelle is the base: line 15 $2,970 with no line 13 amount.
 */

import { describe, expect, it } from "vitest";
import {
  ESTIMATED_TAX_KEYS,
  FARMER_ESTIMATED_TAX_KEYS,
  makeW2FactKey,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../src/index.js";
import { nacelleScenario as base } from "../../../scenarios/synthetic/nacelle/index.js";

const LIABILITY = FARMER_ESTIMATED_TAX_KEYS.section1062NetTaxLiability;

const row = (key: string, value: unknown): TaxFactRow => ({
  ...base.facts[0]!,
  id: `f-${key}`,
  category: "estimated_payments",
  key,
  value,
});

function evaluate(facts: TaxFactRow[]) {
  const result = evaluateScenario({
    filing: { id: "schedule-3-farmland-test", taxYear: base.taxYear },
    facts,
    decisions: base.decisions,
    authEmail: null,
  });
  const value = (formId: string, id: string) => {
    const found = result.forms
      .get(formId)
      ?.fields.find((each) => each.fieldId === `${formId}.${id}`);
    return found?.result.ok ? found.result.value : undefined;
  };
  const form = result.forms.get("schedule-3");
  return { files: form?.mustFile.ok ? form.mustFile.value : undefined, value };
}

describe("line 13z, 1062NL", () => {
  it("a $40,000 applicable net tax liability puts $30,000 on lines 13z, 14 and 15 and Form 1040 line 31", () => {
    const run = evaluate([...base.facts, row(LIABILITY, 40000)]);
    expect(run.value("schedule-3", "0.line.13z_description")).toBe("1062NL");
    expect(run.value("schedule-3", "0.line.13z_amount")).toBe(30000);
    expect(run.value("schedule-3", "0.line.14")).toBe(30000);
    expect(run.value("schedule-3", "0.line.15")).toBe(32970);
    expect(run.value("form-1040", "line.31")).toBe(32970);
  });

  it("alone, it files Schedule 3", () => {
    const facts = base.facts
      .filter((fact) => fact.key !== makeW2FactKey("washoe-valley"))
      .filter((fact) => fact.key !== ESTIMATED_TAX_KEYS.extensionPayment);
    expect(evaluate(facts).files).toBe(false);
    const run = evaluate([...facts, row(LIABILITY, 1001)]);
    expect(run.files).toBe(true);
    // 75% of $1,001 = $750.75, a calculated line: $751.
    expect(run.value("schedule-3", "0.line.15")).toBe(751);
  });
});
