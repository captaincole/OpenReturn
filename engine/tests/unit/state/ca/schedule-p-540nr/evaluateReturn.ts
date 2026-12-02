/*
 * A whole return with some facts or decisions changed: the made-up mayam
 * scenario (or another) is the base. Shared by the form tests of this folder.
 */

import type { AIDecisionRow, TaxFactRow } from "../../../../../src/facts/rows.js";
import { evaluateScenario, pendingInputs } from "../../../../../src/index.js";
import { decisionRow } from "../../../../helpers/fixtureBuilders.js";
import { mayamScenario } from "../../../../scenarios/synthetic/mayam/index.js";
import type { Scenario } from "../../../../types.js";

const categoryOf = (key: string) => (key.startsWith("ca_540nr.") ? "state_local_tax" : "other");

function changedFacts(scenario: Scenario, facts: Record<string, unknown>): TaxFactRow[] {
  const template = scenario.facts[0]!;
  const kept = scenario.facts.filter((fact) => !(fact.key in facts));
  const added = Object.entries(facts)
    .filter(([, value]) => value !== undefined)
    .map(([key, value]) => ({
      ...template,
      id: `f-${key}`,
      key,
      category: scenario.facts.find((fact) => fact.key === key)?.category ?? categoryOf(key),
      value,
    }));
  return [...kept, ...added];
}

function changedDecisions(scenario: Scenario, decisions: Record<string, unknown>): AIDecisionRow[] {
  return [
    ...scenario.decisions.filter((row) => !(row.decisionKey in decisions)),
    ...Object.entries(decisions)
      .filter(([, value]) => value !== undefined)
      .map(([key, value]) =>
        decisionRow({
          userId: scenario.userId,
          taxYear: scenario.taxYear,
          key,
          decision: value,
          rationale: "test",
        }),
      ),
  ];
}

export function evaluateReturn(
  facts: Record<string, unknown> = {},
  decisions: Record<string, unknown> = {},
  scenario: Scenario = mayamScenario,
) {
  const result = evaluateScenario({
    filing: { id: "schedule-p-540nr-test", taxYear: scenario.taxYear },
    facts: changedFacts(scenario, facts),
    decisions: changedDecisions(scenario, decisions),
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
    const each = field(id);
    return each?.ok ? each.value : undefined;
  };
  const reason = (id: string) => {
    const each = field(id) as { ok: boolean; reason?: string } | undefined;
    return each && !each.ok ? each.reason : undefined;
  };
  return { result, files, field, value, reason, pending: pendingInputs(result) };
}

export const SP = (line: string) => `schedule-p-540nr.${line}`;
export const NR = (line: string) => `form-540nr.${line}`;
