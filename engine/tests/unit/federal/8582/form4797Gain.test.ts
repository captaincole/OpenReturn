/*
 * Law audit 8582-F6: "A Schedule E rental activity has current year profit of
 * $5,000 and a Form 4797 gain of $2,000. You enter $7,000 in column (a)"
 * (irs-8582-inst-2025::sec::part-iv-2::b01), and passive activity income
 * includes "gain ... from the disposition of property used in a passive
 * activity" (::passive-activity-income::b01). mierin's cottage (a passive
 * rental, Part V) sells its furniture at a gain instead of a loss.
 */

import { describe, expect, it } from "vitest";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../src/index.js";
import { decisionsWithPreparerStyle } from "../../../helpers/preparer.js";
import { mierinScenario as scenario } from "../../../scenarios/synthetic/mierin/index.js";

function form8582(facts: TaxFactRow[]) {
  const result = evaluateScenario({
    filing: { id: "8582-form-4797-gain", taxYear: scenario.taxYear },
    facts,
    decisions: decisionsWithPreparerStyle(scenario),
  });
  return (fieldId: string) => {
    const found = result.forms
      .get("form-8582")
      ?.fields.find((field) => field.fieldId === `form-8582.${fieldId}`)?.result;
    return found?.ok ? found.value : undefined;
  };
}

describe("8582-F6: a passive rental's Form 4797 gain is passive income on its row", () => {
  it("the cottage's $2,000 profit and $8,000 furniture gain: column (a) $10,000, line 3 income", () => {
    // Sold for $11,400 with a $3,400 adjusted basis ($7,000 less $3,600 of depreciation).
    const facts = scenario.facts.map((fact) =>
      fact.key.endsWith("cottage-furniture")
        ? { ...fact, value: { ...(fact.value as object), grossSalesPrice: 11400 } }
        : fact,
    );
    const value = form8582(facts);
    expect(value("1.part5.row_2_name")).toBe("71 Heron Lane, Dunedin, FL 34698");
    expect(value("1.part5.row_2_col_a_net_income")).toBe(10000);
    expect(value("1.part5.row_2_col_b_net_loss")).toBeUndefined();
    // Line 3 was an $8,800 loss with the furniture sold at a $3,000 loss.
    expect(form8582(scenario.facts)("0.line.3_combined")).toBe(-8800);
    expect(value("0.line.3_combined")).toBe(2200);
  });
});
