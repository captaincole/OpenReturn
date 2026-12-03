/*
 * Law audit 6251-F3: lines 2e, 2j, 2m and 2n once gave gap reasons that named
 * inputs the engine has now. The ulin scenario (tests/scenarios/synthetic/ulin)
 * has each: an NOL deduction on Schedule 1 line 8a, a trust K-1 with box 12
 * code A, and the stated passive activity and loss limitation adjustments.
 * Line 2a: "Enter the amount of all taxes from Schedule A (Form 1040), line 7,
 * except any generation-skipping transfer taxes on income distributions"
 * (irs-6251-inst-2025::sec::line-2a-taxes::b01); Schedule A line 6 holds such
 * a tax now.
 */

import { describe, expect, it } from "vitest";
import { AMT_ADJUSTMENT_KEYS, ITEMIZED_OTHER_KEYS } from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../src/index.js";
import { ulinScenario as base } from "../../../scenarios/synthetic/ulin/index.js";

const row = (category: string, key: string, value: unknown): TaxFactRow => ({
  ...base.facts[0]!,
  id: `f-${key}`,
  category,
  key,
  value,
});

function evaluate(facts: TaxFactRow[]) {
  const result = evaluateScenario({
    filing: { id: base.name, taxYear: base.taxYear },
    facts,
    decisions: base.decisions,
  });
  return (formId: string, fieldId: string) =>
    result.forms.get(formId)?.fields.find((each) => each.fieldId === fieldId)?.result;
}

const line = (short: string) => `form-6251.0.line.${short}`;

describe("Part I lines that once named missing inputs", () => {
  const field = evaluate(base.facts);

  it("lines 2e, 2j, 2m and 2n are figured, not gaps", () => {
    expect(field("form-6251", line("2e_net_operating_loss_deduction"))).toMatchObject({
      ok: true,
      value: 9000,
    });
    expect(field("form-6251", line("2j_estates_and_trusts"))).toMatchObject({
      ok: true,
      value: 4200,
    });
    expect(field("form-6251", line("2m_passive_activities"))).toMatchObject({
      ok: true,
      value: -1700,
    });
    expect(field("form-6251", line("2n_loss_limitations"))).toMatchObject({
      ok: true,
      value: 1200,
    });
  });
});

describe("line 2a leaves out the generation-skipping transfer tax on income distributions", () => {
  it("Schedule A line 6 of $1,000, $400 of it that tax: line 2a takes $600 of it", () => {
    const before = evaluate(base.facts)("form-6251", line("2a_taxes_or_standard_deduction"));
    const taxes = [
      row("state_local_tax", ITEMIZED_OTHER_KEYS.otherTaxes, 1000),
      row("state_local_tax", ITEMIZED_OTHER_KEYS.otherTaxesDescription, "GST tax"),
    ];
    const withSix = evaluate([...base.facts, ...taxes]);
    expect(withSix("schedule-a", "schedule-a.0.line.6_other_taxes_amount")).toMatchObject({
      value: 1000,
    });
    const field = evaluate([
      ...base.facts,
      ...taxes,
      row("other", AMT_ADJUSTMENT_KEYS.gstTaxOnIncomeDistributions, 400),
    ]);
    const twoA = (before as { value: number }).value;
    expect(field("form-6251", line("2a_taxes_or_standard_deduction"))).toMatchObject({
      value: twoA + 600,
    });
  });
});
