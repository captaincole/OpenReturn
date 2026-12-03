/*
 * Form 3115 law-audit fixes (docs/law-audit/fixes/3115.md): each test is a
 * finding's case, on the synthetic scenario gaebril (a Schedule C business).
 */

import { describe, expect, it } from "vitest";
import type { AccountingMethodChangeFactValue } from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../src/index.js";
import { gaebrilScenario as gaebril } from "../../../scenarios/synthetic/gaebril/index.js";

const CHANGE_PREFIX = "accounting_method_change.";
const CONTRACTS = `${CHANGE_PREFIX}contract-cost-allocation`;

function evaluate(facts: TaxFactRow[]) {
  const result = evaluateScenario({
    filing: { id: "form-3115-law-audit", taxYear: gaebril.taxYear },
    facts,
    decisions: gaebril.decisions,
    authEmail: null,
  });
  const value = (formId: string, id: string) => {
    const found = result.forms
      .get(formId)
      ?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
    return found?.ok ? found.value : undefined;
  };
  const missing = result.forms.get("form-3115")?.missingInputs ?? [];
  return { value, missing };
}

/* gaebril's facts with the change `key` edited. */
function withChange(
  key: string,
  edit: (value: AccountingMethodChangeFactValue) => AccountingMethodChangeFactValue,
): TaxFactRow[] {
  return gaebril.facts.map((fact) =>
    fact.key === key ? { ...fact, value: edit(fact.value as AccountingMethodChangeFactValue) } : fact,
  );
}

describe("3115-F6: a change that lacks an answer places nothing by a default", () => {
  it("lines 27 and 28 unanswered: the +$12,000 adjustment waits instead of a 4-year default", () => {
    const facts = withChange(CONTRACTS, (value) => ({
      ...value,
      priorAdjustmentRemaining: undefined,
      fullAdjustmentElection: undefined,
    }));
    const run = evaluate(facts);
    expect(run.missing).toEqual([CONTRACTS]);
    // Line 6 keeps only the complete change's part ($60,000 / 4), not 12,000 / 4 by default.
    expect(run.value("schedule-c", "0.line.6")).toBe(15000);
  });
});
