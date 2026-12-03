/*
 * A scenario with facts replaced by key (undefined drops one) and decisions
 * replaced (undefined drops one), evaluated on the product path: the Form
 * 540NR law-audit tests build their cases on a locked scenario this way.
 */

import type { AIDecisionRow, TaxFactRow } from "../../../../../src/facts/rows.js";
import { evaluateScenario, pendingInputs } from "../../../../../src/index.js";
import { decisionRow } from "../../../../helpers/fixtureBuilders.js";

interface BaseScenario {
  userId: string;
  taxYear: number;
  facts: TaxFactRow[];
  decisions: AIDecisionRow[];
}

export type FieldResult = {
  ok: boolean;
  value?: unknown;
  unsupported?: boolean;
  reason?: string;
  behindGap?: { fieldId: string; reason: string };
};

const categoryOf = (key: string) =>
  key.startsWith("ca_540nr.") ? "state_local_tax" : key.startsWith("k1.") ? "k1" : "other";

export function evaluateVariant(
  base: BaseScenario,
  facts: Record<string, unknown> = {},
  decisions: Record<string, unknown> = {},
) {
  const template = base.facts[0]!;
  const kept = base.facts.filter((fact) => !(fact.key in facts));
  const added: TaxFactRow[] = Object.entries(facts)
    .filter(([, value]) => value !== undefined)
    .map(([key, value]) => ({
      ...template,
      id: `f-${key}`,
      key,
      category: base.facts.find((fact) => fact.key === key)?.category ?? categoryOf(key),
      value,
    }));
  const decided: AIDecisionRow[] = [
    ...base.decisions.filter((row) => !(row.decisionKey in decisions)),
    ...Object.entries(decisions)
      .filter(([, value]) => value !== undefined)
      .map(([key, value]) =>
        decisionRow({
          userId: base.userId,
          taxYear: base.taxYear,
          key,
          decision: value,
          rationale: "test",
        }),
      ),
  ];
  const result = evaluateScenario({
    filing: { id: "form-540nr-variant-test", taxYear: base.taxYear },
    facts: [...kept, ...added],
    decisions: decided,
    authEmail: null,
  });
  const field = (id: string) => {
    const [formId] = id.split(".");
    return result.forms.get(formId!)?.fields.find((each) => each.fieldId === id)?.result as
      FieldResult | undefined;
  };
  const value = (id: string) => {
    const each = field(id);
    return each?.ok ? each.value : undefined;
  };
  const files = (formId: string) => {
    const form = result.forms.get(formId);
    return form?.mustFile.ok ? form.mustFile.value : undefined;
  };
  // Every answer the return asks for, facts and decisions together.
  const { pendingFacts, pendingDecisions } = pendingInputs(result);
  return { result, field, value, files, pending: [...pendingFacts, ...pendingDecisions] };
}
