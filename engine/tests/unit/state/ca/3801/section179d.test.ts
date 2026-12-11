/*
 * 3801-F6: a rental with a federal section 179D deduction (Form 7205) on
 * Schedule E line 19. "Section 179D of the Internal Revenue Code ... shall
 * not apply" (ca-rtc-2025::sec::s17257.2::text), so the rental's California
 * amount (FTB 3801 Side 2, "California income (loss) from passive
 * activities", ca-3801-face-2025::sec::face-part-iii::b02) adds the deduction
 * back and depreciates the asset on its basis before the reduction, which
 * FTB 3885A already uses (3885a/lines.ts californiaCostBasis). The synthetic
 * niall scenario, made a California resident, with the warehouse's rent
 * lowered to a loss.
 */

import { describe, expect, it } from "vitest";
import {
  makeCaPassiveCarryoverKey,
  makeEnergyEfficientBuildingFactKey,
} from "../../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../../src/index.js";
import { decisionRow } from "../../../../helpers/fixtureBuilders.js";
import {
  BUILDINGS,
  warehouse,
  WAREHOUSE_KEY,
} from "../../../../scenarios/synthetic/niall/facts.js";
import { niallScenario as base } from "../../../../scenarios/synthetic/niall/index.js";

const decision = (key: string, value: unknown): AIDecisionRow =>
  decisionRow({ userId: base.userId, taxYear: base.taxYear, key, decision: value, rationale: "t" });

const CALIFORNIA = [
  ...base.decisions.filter(
    (each) =>
      each.decisionKey !== "decisions.scope.must_file_ca_540" &&
      each.decisionKey !== "decisions.scope.ca_residency",
  ),
  decision("decisions.scope.must_file_ca_540", true),
  decision("decisions.scope.ca_residency", "full_year_resident"),
];

const carryover: TaxFactRow = {
  ...base.facts[0]!,
  id: "f-ca-carryover",
  category: "rental",
  key: makeCaPassiveCarryoverKey(WAREHOUSE_KEY),
  value: 0,
};

const WAREHOUSE_BUILDING = makeEnergyEfficientBuildingFactKey(BUILDINGS[1]![0]);

function run(withBuilding: boolean) {
  const facts = base.facts
    .filter((fact) => withBuilding || fact.key !== WAREHOUSE_BUILDING)
    .map((fact) =>
      fact.key === WAREHOUSE_KEY
        ? { ...fact, value: { ...warehouse, rentsReceived: 12_000 } }
        : fact,
    );
  const result = evaluateScenario({
    filing: { id: "ftb-3801-179d", taxYear: base.taxYear },
    facts: [...facts, carryover],
    decisions: CALIFORNIA,
    authEmail: null,
  });
  const form = result.forms.get("form-3801");
  const field = (formId: string, id: string) =>
    result.forms.get(formId)?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
  const line3 = field("form-3801", "0.line.3_total_passive_income_or_loss");
  return { files: form?.mustFile.ok ? form.mustFile.value : undefined, line3, field };
}

describe("FTB 3801 with a federal section 179D deduction on a rental (3801-F6)", () => {
  it("adds the deduction back: the California loss is the same as with no deduction", () => {
    const withIt = run(true);
    const without = run(false);
    expect(withIt.files).toBe(true);
    // California allows neither the $5,600 deduction nor the lower basis it leaves.
    expect(withIt.line3).toMatchObject({ ok: true, value: -3687 });
    expect(without.line3).toMatchObject({ ok: true, value: -3687 });
  });

  it("Schedule CA line 5 column C takes FTB 3801's add-back: $5,600 less $54 of California depreciation", () => {
    const { field } = run(true);
    expect(field("schedule-e", "0.line.19_other_a")).toMatchObject({ ok: true, value: 5600 });
    expect(field("schedule-ca", "0.line.b5_additions")).toMatchObject({ ok: true, value: 5546 });
  });
});
