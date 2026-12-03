/*
 * FTB 3461 tests on a whole return: a scenario evaluated with changed facts
 * or decisions, and the fields its tests read.
 */

import type { SCorporationK1FactValue } from "../../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../../src/facts/rows.js";
import { evaluateScenario, pendingInputs } from "../../../../../src/index.js";
import { decisionRow } from "../../../../helpers/fixtureBuilders.js";
import type { Scenario } from "../../../../types.js";

export function evaluate(
  base: Scenario,
  facts: TaxFactRow[] = base.facts,
  extra: AIDecisionRow[] = [],
) {
  const extraKeys = new Set(extra.map((row) => row.decisionKey));
  const result = evaluateScenario({
    filing: { id: "form-3461-test", taxYear: base.taxYear },
    facts,
    decisions: [...base.decisions.filter((row) => !extraKeys.has(row.decisionKey)), ...extra],
  });
  const field = (fieldId: string) =>
    result.forms.get(fieldId.split(".")[0])?.fields.find((entry) => entry.fieldId === fieldId)
      ?.result as
      { ok: boolean; value?: unknown; unsupported?: boolean; reason?: string } | undefined;
  const value = (fieldId: string) => {
    const found = field(fieldId);
    return found?.ok ? found.value : undefined;
  };
  const reason = (fieldId: string) => {
    const found = field(fieldId);
    return found?.unsupported ? found.reason : undefined;
  };
  const files = (formId: string) => {
    const form = result.forms.get(formId);
    return form?.mustFile.ok === true && form.mustFile.value === true;
  };
  const pending = pendingInputs(result);
  return {
    value,
    reason,
    files,
    pending: pending.pendingFacts,
    pendingDecisions: pending.pendingDecisions,
  };
}

export const decision = (base: Scenario, key: string, value: unknown): AIDecisionRow =>
  decisionRow({
    userId: base.userId,
    taxYear: base.taxYear,
    key,
    decision: value,
    rationale: "test",
  });

export const LINE = (line: string) => `form-3461.0.line.${line}`;
export const CA = (line: string) => `schedule-ca.${line}`;
export const L16 = LINE("16_excess_business_loss");
export const L17 = LINE("17_excess_business_loss_adjustment");
export const L14A = LINE("14a_business_income_or_loss");
export const L14B = LINE("14b_prior_year_excess_loss_carryover");
export const COLUMN_B_8P = CA("1.line.b8p_subtractions");
export const COLUMN_C_8P = CA("1.line.b8p_additions");
export const COLUMN_B_8Z = CA("1.line.b8z_subtractions");

const K1_KEYS: Record<string, string> = {
  egeanin: "k1.s_corporation.seanchan-dry-dock",
  nisao: "k1.s_corporation.malkier-instruments",
};

/* The base's K-1 with a new box 1 amount (other boxes kept). */
export function withK1Loss(base: Scenario, amount: number): TaxFactRow[] {
  return base.facts.map((fact) => {
    if (fact.key !== K1_KEYS[base.name]) return fact;
    const value = fact.value as SCorporationK1FactValue;
    const boxes = value.boxes.map((box) => (box.box === "1" ? { ...box, amount } : box));
    return { ...fact, value: { ...value, boxes } };
  });
}

export const without = (facts: TaxFactRow[], key: string) =>
  facts.filter((fact) => fact.key !== key);
export const withFact = (facts: TaxFactRow[], key: string, value: number): TaxFactRow[] => [
  ...without(facts, key),
  { ...facts[0], id: `f-${key}`, category: "other", key, value },
];
