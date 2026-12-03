/* Shared helpers of the Schedule CA (540NR) unit tests that start from the synthetic nonresident malenarin. */

import type { AIDecisionRow, TaxFactRow } from "../../../../../src/facts/rows.js";
import { evaluateScenario, pendingInputs } from "../../../../../src/index.js";
import { malenarinScenario } from "../../../../scenarios/synthetic/malenarin/index.js";

export const malenarin = malenarinScenario;

export function stated(key: string, value: unknown, category = "state_local_tax"): TaxFactRow {
  return { ...malenarin.facts[0]!, id: `f-test-${key}`, category, key, value };
}

/* The facts with every fact of the given keys replaced by the new rows. */
export function withFacts(facts: TaxFactRow[], rows: TaxFactRow[]): TaxFactRow[] {
  const keys = new Set(rows.map((row) => row.key));
  return [...facts.filter((fact) => !keys.has(fact.key)), ...rows];
}

/* The decisions with each named key's decision replaced (or added). */
export function withDecisions(
  decisions: AIDecisionRow[],
  changes: Record<string, unknown>,
): AIDecisionRow[] {
  const kept = decisions.filter((row) => !(row.decisionKey in changes));
  const added = Object.entries(changes).map(([decisionKey, decision]) => ({
    ...decisions[0]!,
    id: `d-test-${decisionKey}`,
    decisionKey,
    decision,
  }));
  return [...kept, ...added];
}

export function run(facts: TaxFactRow[], decisions: AIDecisionRow[] = malenarin.decisions) {
  const result = evaluateScenario({
    filing: { id: "schedule-ca-540nr-test", taxYear: malenarin.taxYear },
    facts,
    decisions,
  });
  const field = (fieldId: string) =>
    result.forms.get(fieldId.split(".")[0]!)?.fields.find((entry) => entry.fieldId === fieldId)
      ?.result;
  const value = (fieldId: string) => {
    const found = field(fieldId);
    return found?.ok ? found.value : undefined;
  };
  const gap = (fieldId: string) => {
    const found = field(fieldId) as { ok: boolean; unsupported?: boolean } | undefined;
    return found?.ok === false && found.unsupported === true;
  };
  /* The root gap a blank line is behind (gapsOnRead.ts); undefined when it is not behind one. */
  const behindGapOf = (fieldId: string) => {
    const found = field(fieldId) as { behindGap?: { fieldId: string } } | undefined;
    return found?.behindGap?.fieldId;
  };
  const pending = () => pendingInputs(result).pendingFacts;
  return { value, gap, behindGapOf, pending, result };
}

/* A Schedule CA (540NR) field id. */
export const nr = (field: string) => `schedule-ca-540nr.${field}`;
