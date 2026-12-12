/*
 * The whole-return helper of the Form 8990 law-audit tests: the synthetic
 * colinda scenario's facts with some answers changed, evaluated as the product
 * does, and a reader of each form's lines.
 */

import {
  BUSINESS_INTEREST_LIMIT_KEY,
  type BusinessInterestLimitFactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../src/index.js";
import { BUSINESS_KEY } from "../../../scenarios/synthetic/colinda/facts.js";
import { colindaScenario as base } from "../../../scenarios/synthetic/colinda/index.js";
import { delanaScenario } from "../../../scenarios/synthetic/delana/index.js";

export { BUSINESS_KEY };
export const baseFacts = base.facts;

const answersRow = base.facts.find((fact) => fact.key === BUSINESS_INTEREST_LIMIT_KEY)!;
export const baseAnswers = answersRow.value as BusinessInterestLimitFactValue;

/* The answers fact with these answers in place of the scenario's (a field set to undefined drops it). */
export const withAnswers = (answers: Partial<BusinessInterestLimitFactValue>): TaxFactRow => ({
  ...answersRow,
  value: { ...baseAnswers, ...answers },
});

/* A fact of the same user and year. */
export const factRow = (category: string, key: string, value: unknown): TaxFactRow => ({
  ...answersRow,
  id: `f-${key}`,
  category,
  key,
  value,
});

/* Every fact but the answers and the K-1s. */
export const businessOnly = base.facts.filter(
  (fact) => fact.key !== BUSINESS_INTEREST_LIMIT_KEY && fact.category !== "k1",
);

/* Every fact but the answers. */
export const withoutAnswers = base.facts.filter((fact) => fact.key !== BUSINESS_INTEREST_LIMIT_KEY);

/* The business's fact with these fields changed. */
export const businessWith = (fields: Record<string, unknown>) => (fact: TaxFactRow) =>
  fact.key === BUSINESS_KEY ? { ...fact, value: { ...(fact.value as object), ...fields } } : fact;

/* Delana's return: every interest allowed, so Section II prints as filed. */
export const delana = {
  facts: delanaScenario.facts,
  decisions: delanaScenario.decisions,
  withAnswers: (answers: Partial<BusinessInterestLimitFactValue>): TaxFactRow[] =>
    delanaScenario.facts.map((fact) =>
      fact.key === BUSINESS_INTEREST_LIMIT_KEY
        ? { ...fact, value: { ...(fact.value as object), ...answers } }
        : fact,
    ),
};

export function evaluate(
  facts: TaxFactRow[],
  scenario: { decisions: typeof base.decisions } = base,
) {
  const result = evaluateScenario({
    filing: { id: "form-8990-law-audit", taxYear: base.taxYear },
    facts,
    decisions: scenario.decisions,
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
  const gap = (formId: string, id: string) => {
    const found = field(formId, id) as { ok: boolean; reason?: string } | undefined;
    return found?.ok === false ? (found.reason ?? "") : undefined;
  };
  const missing = (formId: string) => (result.filingInfo.missingInputs ?? {})[formId] ?? [];
  return { files, field, value, gap, missing, result };
}

export const LINE = {
  1: "0.line.1_current_year_business_interest",
  6: "0.line.6_tentative_taxable_income",
  13: "0.line.13_other_additions",
  3: "0.line.3_partner_excess_interest_expense",
  4: "0.line.4_floor_plan_financing_interest",
  5: "0.line.5_total_business_interest_expense",
  7: "0.line.7_nonbusiness_loss_deduction",
  12: "0.line.12_passthrough_loss_deduction_items",
  16: "0.line.16_total_additions",
  17: "0.line.17_nonbusiness_income_gain",
  18: "0.line.18_interest_income_not_passthrough",
  19: "0.line.19_passthrough_income_gain_items",
  20: "0.line.20_other_reductions",
  21: "0.line.21_total_reductions",
  22: "0.line.22_adjusted_taxable_income",
  23: "1.line.23_current_business_interest_income",
  24: "1.line.24_passthrough_excess_interest_income",
  25: "1.line.25_total_business_interest_income",
  26: "1.line.26_ati_times_applicable_percentage",
  27: "1.line.27_business_interest_income",
  30: "1.line.30_allowed_interest_expense_deduction",
  31: "1.line.31_disallowed_business_interest_expense",
} as const;
