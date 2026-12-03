/* Shared helpers of the Schedule CA (540) unit tests that start from the synthetic taxpayer jisao. */

import type { AIDecisionRow, TaxFactRow } from "../../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../../src/index.js";
import { jisaoScenario } from "../../../../scenarios/synthetic/jisao/index.js";

export const jisao = jisaoScenario;

export function stated(key: string, value: unknown, category = "state_local_tax"): TaxFactRow {
  return { ...jisao.facts[0]!, id: `f-test-${key}`, category, key, value };
}

/* The facts with every fact of the given keys replaced by the new rows. */
export function withFacts(facts: TaxFactRow[], rows: TaxFactRow[]): TaxFactRow[] {
  const keys = new Set(rows.map((row) => row.key));
  return [...facts.filter((fact) => !keys.has(fact.key)), ...rows];
}

export function run(facts: TaxFactRow[], decisions: AIDecisionRow[] = jisao.decisions) {
  const result = evaluateScenario({
    filing: { id: "schedule-ca-stated-test", taxYear: jisao.taxYear },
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
  return { value, gap, behindGapOf };
}
