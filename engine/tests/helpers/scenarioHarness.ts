/*
 * Shared test harness for whole-return unit tests (`tests/unit/**`).
 *
 * Replaces the repeated `row`, `decision`, `decisionsWith`, `factsWith`, and
 * `evaluate` boilerplate around `evaluateScenario` while keeping each test's
 * assertions and scenario fixtures explicit.
 */

import type { AIDecisionRow, TaxFactRow } from "../../src/facts/rows.js";
import {
  evaluateScenario,
  pendingInputs,
  type EvaluatedScenario,
  type PendingInputs,
} from "../../src/index.js";
import type { DerivationResult } from "../../src/types.js";
import { decisionRow } from "./fixtureBuilders.js";

export interface ScenarioLike {
  userId: string;
  taxYear: number;
  facts: TaxFactRow[];
  decisions: AIDecisionRow[];
}

export interface ScenarioHarnessOptions {
  /** Primary form id for `line(id)` and `missing` (for example `"form-3800"`). */
  formId?: string;
  /** Optional prefix prepended by `line(id)` (for example `"0.line."` on single-page CA forms). */
  linePrefix?: string;
  /** Filing id passed to `evaluateScenario`; defaults to `${formId ?? "scenario"}-test`. */
  filingId?: string;
}

export interface EvaluatedScenarioView {
  result: EvaluatedScenario;
  files: (formId: string) => boolean | undefined;
  field: (formId: string, id: string) => DerivationResult<unknown> | undefined;
  value: (formId: string, id: string) => unknown;
  line: (id: string) => unknown;
  missing: string[];
  missingOf: (formId: string) => string[];
  readonly pending: PendingInputs;
}

/* True when a field result is an explicit unsupported gap (not blank or waiting). */
export const isGap = (result: unknown): boolean =>
  (result as { unsupported?: boolean } | undefined)?.unsupported === true;

/* Read evaluated forms, field results, values, and pending inputs from one scenario run. */
export function inspectScenario(
  result: EvaluatedScenario,
  formId?: string,
  linePrefix = "",
): EvaluatedScenarioView {
  const files = (targetFormId: string): boolean | undefined => {
    const form = result.forms.get(targetFormId);
    return form?.mustFile.ok ? form.mustFile.value : undefined;
  };
  const field = (targetFormId: string, id: string): DerivationResult<unknown> | undefined =>
    result.forms.get(targetFormId)?.fields.find((each) => each.fieldId === `${targetFormId}.${id}`)
      ?.result;
  const value = (targetFormId: string, id: string): unknown => {
    const found = field(targetFormId, id);
    return found?.ok ? found.value : undefined;
  };
  const line = (id: string): unknown => (formId ? value(formId, `${linePrefix}${id}`) : undefined);
  const missingOf = (targetFormId: string): string[] =>
    result.forms.get(targetFormId)?.missingInputs ?? [];
  const missing = formId ? missingOf(formId) : [];
  let cachedPending: PendingInputs | undefined;
  return {
    result,
    files,
    field,
    value,
    line,
    missing,
    missingOf,
    get pending(): PendingInputs {
      cachedPending ??= pendingInputs(result);
      return cachedPending;
    },
  };
}

/* Bind fact/decision builders and `evaluate()` to a base scenario fixture. */
export function scenarioHarness(base: ScenarioLike, options: ScenarioHarnessOptions = {}) {
  const filingId = options.filingId ?? `${options.formId ?? "scenario"}-test`;

  const row = (category: string, key: string, value: unknown): TaxFactRow => ({
    ...base.facts[0]!,
    id: `f-${key}`,
    category,
    key,
    value,
  });

  const decision = (key: string, value: unknown, rationale = "test"): AIDecisionRow =>
    decisionRow({
      userId: base.userId,
      taxYear: base.taxYear,
      key,
      decision: value,
      rationale,
    });

  /* Base decisions with one decision key replaced (or appended if absent). */
  const decisionsWith = (key: string, value: unknown, rationale = "test"): AIDecisionRow[] => [
    ...base.decisions.filter((each) => each.decisionKey !== key),
    decision(key, value, rationale),
  ];

  /* Base facts with each key in `changes` replaced (`undefined` drops it) and `extra` appended. */
  const factsWith = (changes: Record<string, unknown>, extra: TaxFactRow[] = []): TaxFactRow[] => {
    const kept = base.facts
      .filter((fact) => !(fact.key in changes) || changes[fact.key] !== undefined)
      .map((fact) => (fact.key in changes ? { ...fact, value: changes[fact.key] } : fact));
    return [...kept, ...extra];
  };

  const evaluate = (
    facts: TaxFactRow[] = base.facts,
    decisions: AIDecisionRow[] = base.decisions,
  ): EvaluatedScenarioView =>
    inspectScenario(
      evaluateScenario({
        filing: { id: filingId, taxYear: base.taxYear },
        facts,
        decisions,
        authEmail: null,
      }),
      options.formId,
      options.linePrefix,
    );

  return { row, decision, decisionsWith, factsWith, evaluate };
}
