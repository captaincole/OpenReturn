/*
 * 3115-F1 and 3115-F6 on the receiving schedules: a change whose Form 3115
 * does not file (decisions.scope.must_file_3115 false) is a named gap on the
 * receiving line, and a change that lacks an answer makes the receiving line
 * and the lines that add it wait. gaebril has a Schedule C business; hadnan
 * a farm (Schedule F) and a rental (Schedule E).
 */

import { describe, expect, it } from "vitest";
import type { AccountingMethodChangeFactValue } from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../src/index.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { gaebrilScenario as gaebril } from "../../../scenarios/synthetic/gaebril/index.js";
import { hadnanScenario as hadnan } from "../../../scenarios/synthetic/hadnan/index.js";
import type { Scenario } from "../../../types.js";

const PREFIX = "accounting_method_change.";

function evaluate(base: Scenario, facts: TaxFactRow[], decisions: AIDecisionRow[]) {
  const result = evaluateScenario({
    filing: { id: "form-3115-held", taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const field = (formId: string, id: string) =>
    result.forms.get(formId)?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
  const value = (formId: string, id: string) => {
    const found = field(formId, id);
    return found?.ok ? found.value : undefined;
  };
  const isGap = (formId: string, id: string) =>
    (field(formId, id) as { unsupported?: boolean } | undefined)?.unsupported === true;
  const missing = result.forms.get("form-3115")?.missingInputs ?? [];
  return { value, isGap, missing };
}

const declined = (base: Scenario): AIDecisionRow[] => [
  ...base.decisions,
  decisionRow({
    userId: base.userId,
    taxYear: base.taxYear,
    key: "decisions.scope.must_file_3115",
    decision: false,
    rationale: "test",
  }),
];

/* The base facts with the change `key` lacking its line 27 answer. */
const lacking = (base: Scenario, key: string): TaxFactRow[] =>
  base.facts.map((fact) =>
    fact.key === `${PREFIX}${key}`
      ? {
          ...fact,
          value: {
            ...(fact.value as AccountingMethodChangeFactValue),
            priorAdjustmentRemaining: undefined,
          },
        }
      : fact,
  );

describe("3115-F1: Form 3115 does not file, so no adjustment is placed", () => {
  it("Schedule C line 6 is a named gap, not 18,000, and the adjustment leaves Part V", () => {
    const run = evaluate(gaebril, gaebril.facts, declined(gaebril));
    expect(run.value("schedule-c", "0.line.6")).not.toBe(18000);
    expect(run.isGap("schedule-c", "0.line.6")).toBe(true);
    expect(run.isGap("schedule-c", "0.line.7")).toBe(true);
    expect(run.isGap("schedule-c", "0.line.31")).toBe(true);
    expect(run.value("schedule-c", "0.line.27b")).toBe(1850);
  });

  it("Schedule F line 43 and Schedule E line 19 are named gaps", () => {
    const run = evaluate(hadnan, hadnan.facts, declined(hadnan));
    expect(run.isGap("schedule-f", "1.line.43_other_income_accrual")).toBe(true);
    expect(run.isGap("schedule-f", "0.line.34_net_farm_profit_loss")).toBe(true);
    expect(run.isGap("schedule-e", "0.line.19_other_a")).toBe(true);
    expect(run.isGap("schedule-e", "0.line.21_income_or_loss_a")).toBe(true);
  });
});

describe("3115-F6: a change that lacks an answer makes the receiving line wait", () => {
  it("Schedule C lines 6, 7 and 31 wait, and so does Schedule SE", () => {
    const run = evaluate(gaebril, lacking(gaebril, "contract-cost-allocation"), gaebril.decisions);
    expect(run.missing).toEqual([`${PREFIX}contract-cost-allocation`]);
    for (const line of ["0.line.6", "0.line.7", "0.line.31"]) {
      expect(run.value("schedule-c", line)).toBeUndefined();
      expect(run.isGap("schedule-c", line)).toBe(false);
    }
    expect(run.value("schedule-se", "0.line.2")).toBeUndefined();
  });

  it("Schedule F line 43 and line 34 wait", () => {
    const run = evaluate(hadnan, lacking(hadnan, "cattle-inventory"), hadnan.decisions);
    expect(run.missing).toEqual([`${PREFIX}cattle-inventory`]);
    expect(run.value("schedule-f", "1.line.43_other_income_accrual")).toBeUndefined();
    expect(run.isGap("schedule-f", "1.line.43_other_income_accrual")).toBe(false);
    expect(run.value("schedule-f", "0.line.34_net_farm_profit_loss")).toBeUndefined();
  });

  it("Schedule E line 19 and line 21 wait", () => {
    const run = evaluate(hadnan, lacking(hadnan, "rental-house-depreciation"), hadnan.decisions);
    expect(run.missing).toEqual([`${PREFIX}rental-house-depreciation`]);
    expect(run.value("schedule-e", "0.line.19_other_a")).toBeUndefined();
    expect(run.isGap("schedule-e", "0.line.19_other_a")).toBe(false);
    expect(run.value("schedule-e", "0.line.21_income_or_loss_a")).toBeUndefined();
  });
});
