/*
 * Shared setup of the Form 8938 law-audit tests: the synthetic amys scenario
 * with facts and decisions changed, evaluated on the product path.
 */

import { makeForeignFinancialAssetFactKey } from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../src/index.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { amysScenario as base } from "../../../scenarios/synthetic/amys/index.js";

export { base };

export const decision = (key: string, value: unknown): AIDecisionRow =>
  decisionRow({
    userId: base.userId,
    taxYear: base.taxYear,
    key,
    decision: value,
    rationale: "test",
  });

export const row = (category: string, key: string, value: unknown): TaxFactRow => ({
  ...base.facts[0]!,
  id: `f-${key}`,
  category,
  key,
  value,
});

export const ASSET = (slug: string) => makeForeignFinancialAssetFactKey(slug);

/* The base facts with each fact for a key replaced (undefined drops it) and extra facts added. */
export function factsWith(
  changes: Record<string, unknown>,
  extra: TaxFactRow[] = [],
): TaxFactRow[] {
  const kept = base.facts
    .filter((fact) => !(fact.key in changes) || changes[fact.key] !== undefined)
    .map((fact) => (fact.key in changes ? { ...fact, value: changes[fact.key] } : fact));
  return [...kept, ...extra];
}

/* The base decisions with each named decision replaced (undefined drops it). */
export function decisionsWith(changes: Record<string, unknown>): AIDecisionRow[] {
  const kept = base.decisions.filter((each) => !(each.decisionKey in changes));
  const added = Object.entries(changes)
    .filter(([, value]) => value !== undefined)
    .map(([key, value]) => decision(key, value));
  return [...kept, ...added];
}

/*
 * The base facts without any foreign asset or its income, plus the given
 * facts. The return-level answers (foreign_assets.*) stay.
 */
export function withoutForeignAssets(extra: TaxFactRow[] = []): TaxFactRow[] {
  const foreignSlugs = new Set(
    base.facts
      .filter((fact) => fact.category === "foreign" && fact.key.startsWith("account."))
      .map((fact) => fact.key.split(".")[1]),
  );
  const kept = base.facts.filter(
    (fact) => !(fact.key.startsWith("account.") && foreignSlugs.has(fact.key.split(".")[1])),
  );
  return [...kept, ...extra];
}

export function evaluate(
  facts: TaxFactRow[] = base.facts,
  decisions: AIDecisionRow[] = base.decisions,
) {
  const result = evaluateScenario({
    filing: { id: "form-8938-law-test", taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const files = (formId: string) => {
    const form = result.forms.get(formId);
    return form?.mustFile.ok ? form.mustFile.value : undefined;
  };
  const field = (formId: string, id: string) =>
    result.forms.get(formId)?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
  const value = (formId: string, id: string) => {
    const found = field(formId, id);
    return found?.ok ? found.value : undefined;
  };
  const line = (id: string) => value("form-8938", id);
  const missingOf = (formId: string) => result.forms.get(formId)?.missingInputs ?? [];
  return { result, files, field, value, line, missing: missingOf("form-8938"), missingOf };
}
