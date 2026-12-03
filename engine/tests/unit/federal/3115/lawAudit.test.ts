/*
 * Form 3115 law-audit fixes (docs/law-audit/fixes/3115.md): each test is a
 * finding's case, on the synthetic scenario gaebril (a Schedule C business).
 */

import { describe, expect, it } from "vitest";
import type { AccountingMethodChangeFactValue } from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import type { Form3115FilingInfo } from "../../../../src/federal/3115/filingInfo.js";
import { requestBindings } from "../../../../src/federal/3115/requests.js";
import { evaluateScenario } from "../../../../src/index.js";
import { contractCosts } from "../../../scenarios/synthetic/gaebril/facts.js";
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

/* One field of a binding table, for a copy that prints `change`. */
function printed(
  bindings: Record<string, unknown>,
  id: string,
  change: AccountingMethodChangeFactValue,
): unknown {
  const info = { form3115Copies: [{ key: CONTRACTS, change }] } as Form3115FilingInfo;
  return (bindings[id] as (form: unknown, info: Form3115FilingInfo) => unknown)(undefined, info);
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

describe("3115-F9: line 7b Other is a category listed above the end-of-exam box", () => {
  it("an applicant under exam that states only Other does not also check Audit protection at end of exam", () => {
    const change = { ...contractCosts, auditProtectionCategories: ["other" as const] };
    expect(printed(requestBindings, "1.line.7b_other", change)).toBe(true);
    expect(printed(requestBindings, "1.line.7b_audit_protection_end_of_exam", change)).toBe(false);
  });
});
