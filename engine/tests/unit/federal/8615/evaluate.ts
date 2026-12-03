/*
 * The Form 8615 tests' return: the synthetic nynaeve scenario with facts
 * replaced by key (undefined drops one) and decisions added or replaced.
 */

import {
  CHILD_UNEARNED_INCOME_KEYS as KEYS,
  type ParentReturnFactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario, pendingInputs } from "../../../../src/index.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { PARENT_RETURN } from "../../../scenarios/synthetic/nynaeve/facts.js";
import { nynaeveScenario as base } from "../../../scenarios/synthetic/nynaeve/index.js";

export { base };

const decision = (key: string, value: unknown): AIDecisionRow =>
  decisionRow({
    userId: base.userId,
    taxYear: base.taxYear,
    key,
    decision: value,
    rationale: "test",
  });

/* A replaced fact keeps its category; a new one goes in the category its key names. */
function categoryOf(key: string, categories: Record<string, string>): string {
  const existing = base.facts.find((fact) => fact.key === key);
  if (existing) return existing.category;
  if (categories[key]) return categories[key]!;
  if (key.startsWith("account.")) return "investment_income";
  return key.startsWith("identity.") ? "identity" : "other";
}

/* The base return with facts replaced by key (undefined drops one) and decisions added or replaced. */
export function evaluate(
  facts: Record<string, unknown> = {},
  decisions: Record<string, unknown> = {},
  categories: Record<string, string> = {},
) {
  const template = base.facts[0]!;
  const kept = base.facts.filter((fact) => !(fact.key in facts));
  const added: TaxFactRow[] = Object.entries(facts)
    .filter(([, value]) => value !== undefined)
    .map(([key, value]) => ({
      ...template,
      id: `f-${key}`,
      key,
      category: categoryOf(key, categories),
      value,
    }));
  const decided = base.decisions.filter((row) => !(row.decisionKey in decisions));
  const result = evaluateScenario({
    filing: { id: "form-8615-test", taxYear: base.taxYear },
    facts: [...kept, ...added],
    decisions: [
      ...decided,
      ...Object.entries(decisions).map(([key, value]) => decision(key, value)),
    ],
    authEmail: null,
  });
  const files = (formId: string) => {
    const form = result.forms.get(formId);
    return form?.mustFile.ok ? form.mustFile.value : undefined;
  };
  const field = (id: string) => {
    const [formId] = id.split(".");
    return result.forms.get(formId!)?.fields.find((each) => each.fieldId === id)?.result;
  };
  const value = (id: string) => {
    const found = field(id);
    return found?.ok ? found.value : undefined;
  };
  return { files, field, value, pending: pendingInputs(result) };
}

export const parentWith = (overrides: Partial<ParentReturnFactValue>) => ({
  [KEYS.parentReturn]: { ...PARENT_RETURN, ...overrides },
});

export const LINE = (id: string) => `form-8615.0.line.${id}`;
export const LINE_16 = "form-1040.line.16";
export const UNSUPPORTED = { ok: false, unsupported: true };
