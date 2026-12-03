/*
 * Line 4b: "Other interest expense includes investment interest, interest
 * incurred in a trade or business, passive activity interest, deductible
 * student loan interest, and qualified passenger vehicle loan interest ...
 * Otherwise, each type of interest expense is apportioned separately using an
 * 'asset method'" (irs-1116-inst-2025::sec::line-4b::b01). The galad return has
 * more than $5,000 of gross foreign income, so each kind of interest must reach
 * the line 4b gap, not leave line 4b blank.
 */

import { describe, expect, it } from "vitest";
import { form1116Set } from "../../../../src/federal/1116/copies.js";
import { evaluateScenario } from "../../../../src/index.js";
import { galadScenario as base } from "../../../scenarios/synthetic/galad/index.js";

function galadValues() {
  const result = evaluateScenario({
    filing: { id: "form-1116-interest", taxYear: base.taxYear },
    facts: base.facts,
    decisions: base.decisions,
    authEmail: null,
  });
  const values: Record<string, unknown> = {};
  for (const form of result.forms.values()) {
    for (const each of form.fields) if (each.result.ok) values[each.fieldId] = each.result.value;
  }
  return { values, info: result.filingInfo };
}

type CopyPartI = { category: string; partI: unknown };

function partIWith(fieldId: string, amount: number) {
  const { values, info } = galadValues();
  const set = form1116Set({ ...values, [fieldId]: amount }, info) as { copies: CopyPartI[] };
  return set.copies.map((copy) => copy.partI);
}

describe("line 4b: every kind of other interest is apportioned by the asset method", () => {
  it("galad as filed: no other interest, Part I computes", () => {
    const { values, info } = galadValues();
    const set = form1116Set(values, info) as { copies: CopyPartI[] };
    for (const copy of set.copies) expect(Array.isArray(copy.partI)).toBe(true);
  });

  it.each([
    ["Schedule E line 12 (rental mortgage interest)", "schedule-e.0.line.12_mortgage_interest_a"],
    ["Schedule E line 13 (rental other interest)", "schedule-e.0.line.13_other_interest_b"],
    ["Schedule C line 16a (business mortgage interest)", "schedule-c.0.line.16a"],
    ["Schedule C line 16b (business other interest)", "schedule-c.0.line.16b"],
  ])("%s: Part I is the line 4b gap", (_, fieldId) => {
    for (const partI of partIWith(fieldId, 12000)) {
      expect(partI).toMatchObject({ unsupported: true });
      expect((partI as { reason: string }).reason).toContain("line-4b");
    }
  });
});
