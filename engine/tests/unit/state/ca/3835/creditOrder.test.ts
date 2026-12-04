/*
 * The State Historic Rehabilitation Tax Credit next to the other Schedule P
 * (540) Section B2 credits: after FTB 3592's College Access Tax Credit (narg)
 * and before FTB 3503's natural heritage preservation credit (kari). The
 * DECISION in state/ca/3835/creditUsed.ts sets the order. Each credit after
 * it (FTB 3503, Schedule S line 2, FTB 3804-CR) takes the tax it leaves.
 */

import { describe, expect, it } from "vitest";
import {
  CA_HISTORIC_REHAB_KEYS,
  type CaHistoricRehabAllocationFactValue,
} from "../../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../../src/index.js";
import { decisionRow } from "../../../../helpers/fixtureBuilders.js";
import { kariScenario } from "../../../../scenarios/synthetic/kari/index.js";
import { nargScenario } from "../../../../scenarios/synthetic/narg/index.js";
import type { Scenario } from "../../../../types.js";

const K1: CaHistoricRehabAllocationFactValue = {
  confirmationNumber: "SHRTC-25-0990",
  generatedBy: "pass_through_entity",
  entityName: "Mission Adobe Partners LLC",
  entityIdType: "fein",
  entityId: "123409990",
  currentYearCredit: 0,
  qualifiedResidence: false,
};

function withCredit(scenario: Scenario, amount: number): TaxFactRow[] {
  const row = (category: string, key: string, value: unknown): TaxFactRow => ({
    id: `f-${key}`,
    userId: scenario.userId,
    taxYear: scenario.taxYear,
    category,
    key,
    value,
    sourceNote: "test",
    createdAt: "2026-11-28T00:00:00Z",
  });
  return [
    ...scenario.facts,
    row("state_local_tax", CA_HISTORIC_REHAB_KEYS.allocation, { ...K1, currentYearCredit: amount }),
    row("other", CA_HISTORIC_REHAB_KEYS.carryover, 0),
  ];
}

function evaluate(scenario: Scenario, facts: TaxFactRow[]) {
  const result = evaluateScenario({
    filing: { id: "form-3835-order-test", taxYear: scenario.taxYear },
    facts,
    decisions: scenario.decisions,
    authEmail: null,
  });
  const value = (formId: string, id: string) => {
    const found = result.forms
      .get(formId)
      ?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
    return found?.ok ? found.value : undefined;
  };
  const sectionB2 = (line: number, column: string) =>
    value("schedule-p", `3.part3.${line}_${column}`);
  return { value, sectionB2 };
}

describe("after the College Access Tax Credit (narg)", () => {
  it("takes line 17 and the tax the College Access credit leaves", () => {
    const before = evaluate(nargScenario, nargScenario.facts);
    const run = evaluate(nargScenario, withCredit(nargScenario, 2000));
    expect(run.sectionB2(16, "credit_code")).toBe("235");
    expect(run.sectionB2(16, "credit_used_col_b")).toBe(before.sectionB2(16, "credit_used_col_b"));
    expect(run.sectionB2(17, "credit_code")).toBe("243");
    expect(run.sectionB2(17, "credit_used_col_b")).toBe(2000);
    const left = before.sectionB2(16, "tax_balance_col_c") as number;
    expect(run.sectionB2(17, "tax_balance_col_c")).toBe(left - 2000);
    expect(run.value("form-3835", "0.line.5a_credit_claimed")).toBe(2000);
    const pteBefore = before.value("schedule-p", "3.part3.21_pte_elective_tax_credit_used_col_b");
    expect(run.value("schedule-p", "3.part3.21_pte_elective_tax_credit_used_col_b")).toBe(
      pteBefore,
    );
    // Schedule S line 2 takes the tax net of the new credit, so the other state credit can fall.
    const used = [
      run.sectionB2(16, "credit_used_col_b"),
      run.sectionB2(17, "credit_used_col_b"),
      run.value("schedule-p", "3.part3.20_other_state_tax_credit_used_col_b"),
      run.value("schedule-p", "3.part3.21_pte_elective_tax_credit_used_col_b"),
    ] as number[];
    const line45 = used.reduce((total, amount) => total + amount, 0);
    expect(run.value("form-540", "line.45_schedule_p_credits")).toBe(line45);
    const otherStateBefore = before.value(
      "schedule-p",
      "3.part3.20_other_state_tax_credit_used_col_b",
    ) as number;
    expect(used[2]).toBeLessThanOrEqual(otherStateBefore);
  });
});

describe("before the natural heritage preservation credit (kari)", () => {
  /*
   * kari has two credits and no AMT, so Schedule P (540) files only by her
   * choice: the decision files it, to show the order of lines 16 and 17.
   */
  const kari: Scenario = {
    ...kariScenario,
    decisions: [
      ...kariScenario.decisions,
      decisionRow({
        userId: kariScenario.userId,
        taxYear: kariScenario.taxYear,
        key: "decisions.scope.must_file_schedule_p",
        decision: true,
        rationale: "test",
      }),
    ],
  };

  it("takes line 16, and FTB 3503 takes the tax it leaves on line 17", () => {
    const before = evaluate(kari, kari.facts);
    const heritageBefore = before.value("form-3503", "0.line.7a_credit_claimed") as number;
    const run = evaluate(kari, withCredit(kari, 5000));
    expect(run.sectionB2(16, "credit_code")).toBe("243");
    expect(run.sectionB2(16, "credit_used_col_b")).toBe(5000);
    expect(run.sectionB2(17, "credit_code")).toBe("213");
    expect(run.sectionB2(17, "credit_used_col_b")).toBe(heritageBefore - 5000);
    expect(run.value("form-3503", "0.line.7a_credit_claimed")).toBe(heritageBefore - 5000);
    expect(run.value("form-540", "line.43_credit_code")).toBe("243");
    expect(run.value("form-540", "line.44_credit_code")).toBe("213");
    expect(run.value("form-540", "line.48_tax_after_credits")).toBe(0);
  });
});
