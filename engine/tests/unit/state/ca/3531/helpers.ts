/* Shared helpers of the FTB 3531 tests: fact rows and a whole-return run. */

import {
  CA_COMPETES_KEYS,
  CA_CREDIT_LIMITATION_KEYS,
  CA_DISREGARDED_ENTITY_CREDIT_KEYS,
  isCaCompetesAgreementFactKey,
  isCaCompetesPassThroughFactKey,
  makeCaCompetesAgreementFactKey,
  makeCaCompetesPassThroughFactKey,
  type CaCompetesAgreementFactValue,
  type CaCompetesCarryoverRow,
  type CaCompetesPassThroughFactValue,
} from "../../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../../src/index.js";
import { decisionRow } from "../../../../helpers/fixtureBuilders.js";
import type { Scenario } from "../../../../types.js";

const row = (scenario: Scenario, category: string, key: string, value: unknown): TaxFactRow => ({
  id: `f-${key}`,
  userId: scenario.userId,
  taxYear: scenario.taxYear,
  category,
  key,
  value,
  sourceNote: "test",
  createdAt: "2026-11-28T00:00:00Z",
});

export const competesRows = (scenario: Scenario) => ({
  agreement: (slug: string, value: Partial<CaCompetesAgreementFactValue>) =>
    row(scenario, "state_local_tax", makeCaCompetesAgreementFactKey(slug), value),
  passThrough: (slug: string, value: Partial<CaCompetesPassThroughFactValue>) =>
    row(scenario, "state_local_tax", makeCaCompetesPassThroughFactKey(slug), value),
  carryovers: (rows: Array<Partial<CaCompetesCarryoverRow>>) =>
    row(scenario, "other", CA_COMPETES_KEYS.carryovers, rows),
  recapture: (value: unknown) =>
    row(scenario, "state_local_tax", CA_COMPETES_KEYS.recapture, value),
  limitationDenied: (value: boolean) =>
    row(scenario, "other", CA_CREDIT_LIMITATION_KEYS.deniedOnEarlierReturn, value),
  /* The tax on each disregarded LLC's income, one LLC for each amount. */
  llcTax: (...taxes: number[]) =>
    row(
      scenario,
      "state_local_tax",
      CA_DISREGARDED_ENTITY_CREDIT_KEYS.taxOnIncome,
      taxes.map((taxOnIncome, index) => ({ entityName: `LLC ${index + 1}`, taxOnIncome })),
    ),
});

const isCompetesKey = (key: string) =>
  (Object.values(CA_COMPETES_KEYS) as string[]).includes(key) ||
  isCaCompetesAgreementFactKey(key) ||
  isCaCompetesPassThroughFactKey(key);

export const withoutCompetes = (facts: TaxFactRow[]) =>
  facts.filter((fact) => !isCompetesKey(fact.key));

/* The facts with every row of the same key replaced. */
export const replacing = (facts: TaxFactRow[], ...replacements: TaxFactRow[]) => [
  ...facts.filter((fact) => !replacements.some((each) => each.key === fact.key)),
  ...replacements,
];

export const withDecision = (scenario: Scenario, key: string, value: unknown): AIDecisionRow[] => [
  ...scenario.decisions.filter((each) => each.decisionKey !== key),
  decisionRow({
    userId: scenario.userId,
    taxYear: scenario.taxYear,
    key,
    decision: value,
    rationale: "test",
  }),
];

export function evaluate(scenario: Scenario, facts: TaxFactRow[], decisions?: AIDecisionRow[]) {
  const result = evaluateScenario({
    filing: { id: "form-3531-test", taxYear: scenario.taxYear },
    facts,
    decisions: decisions ?? scenario.decisions,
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
  const line = (id: string) => value(`form-3531.0.line.${id}`);
  const missing = result.forms.get("form-3531")?.missingInputs ?? [];
  return { files, field, value, line, missing };
}

export const isGap = (result: unknown) =>
  (result as { unsupported?: boolean } | undefined)?.unsupported === true;
export const reasonOf = (result: unknown) =>
  (result as { reason?: string } | undefined)?.reason ?? "";
