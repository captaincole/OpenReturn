/*
 * 3805e-F2: interest on the deferred tax of installment obligations. "You must
 * pay interest on the deferred tax from all installment obligations arising
 * from the disposition of timeshares and residential lots. See IRC Section
 * 453(l)" (ca-3805e-inst-2025::sec::interest-on-deferred-tax::b01), figured
 * with California's maximum rate and entered "on Form 540, line 63 or Form
 * 540NR, line 73" (::how-to-report-the-interest::b01; ca-rtc-2025::sec::s17560::d).
 * The federal interest (Schedule 2 line 14) is a stated answer; California's
 * is too, asked only when the federal return has it. Section 453A interest is
 * on line 63 already (law audit 540-F16).
 */

import { describe, expect, it } from "vitest";
import { ADDITIONAL_TAX_KEYS, CA_OTHER_TAX_KEYS } from "../../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../../src/facts/rows.js";
import { evaluateScenario, pendingInputs } from "../../../../../src/index.js";
import { jarnaScenario } from "../../../../scenarios/synthetic/jarna/index.js";
import { pevinScenario } from "../../../../scenarios/synthetic/pevin/index.js";
import type { Scenario } from "../../../../types.js";

const added = (scenario: Scenario, key: string, value: unknown): TaxFactRow => ({
  ...scenario.facts[0]!,
  id: `f-${key}`,
  category: "other",
  key,
  value,
});

function run(scenario: Scenario, extra: TaxFactRow[] = []) {
  const result = evaluateScenario({
    filing: { id: "ftb-3805e-interest", taxYear: scenario.taxYear },
    facts: [...scenario.facts, ...extra],
    decisions: scenario.decisions,
    authEmail: null,
  });
  const value = (formId: string, id: string) => {
    const found = result.forms
      .get(formId)
      ?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
    return found?.ok ? found.value : undefined;
  };
  const pending = pendingInputs(result);
  return { value, pending: [...pending.pendingDecisions, ...pending.pendingFacts] };
}

const FEDERAL = ADDITIONAL_TAX_KEYS.residentialLotInterest;
const CALIFORNIA = CA_OTHER_TAX_KEYS.section453LInterest;

describe("section 453(l)(3) interest on Form 540 line 63", () => {
  const line63 = "line.63_other_taxes_credit_recapture";
  const base = run(jarnaScenario);

  it("$1,200 of federal interest and $310 of California interest: $310 on line 63", () => {
    const both = run(jarnaScenario, [
      added(jarnaScenario, FEDERAL, 1_200),
      added(jarnaScenario, CALIFORNIA, 310),
    ]);
    expect(base.value("form-540", line63)).toBeUndefined();
    expect(both.value("form-540", line63)).toBe(310);
    expect(both.value("form-540", "line.64_total_tax")).toBe(
      (base.value("form-540", "line.64_total_tax") as number) + 310,
    );
  });

  it("asks for California's interest when the federal return has it; lines 63 and 64 wait", () => {
    const asked = run(jarnaScenario, [added(jarnaScenario, FEDERAL, 1_200)]);
    expect(asked.pending).toContain(CALIFORNIA);
    expect(asked.value("form-540", line63)).toBeUndefined();
    expect(asked.value("form-540", "line.64_total_tax")).toBeUndefined();
    expect(base.pending).not.toContain(CALIFORNIA);
  });
});

describe("section 453(l)(3) interest on Form 540NR line 73", () => {
  const line73 = "2.line.73_other_taxes_credit_recapture";

  it("takes the stated California interest, and asks for it", () => {
    const base = run(pevinScenario);
    const both = run(pevinScenario, [
      added(pevinScenario, FEDERAL, 900),
      added(pevinScenario, CALIFORNIA, 120),
    ]);
    expect(both.value("form-540nr", line73)).toBe(
      ((base.value("form-540nr", line73) as number | undefined) ?? 0) + 120,
    );
    const asked = run(pevinScenario, [added(pevinScenario, FEDERAL, 900)]);
    expect(asked.pending).toContain(CALIFORNIA);
    expect(asked.value("form-540nr", line73)).toBeUndefined();
  });
});
