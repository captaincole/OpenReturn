/*
 * The law-audit tests' harness: the synthetic carlinya scenario with every HSA
 * fact replaced, as in form.test.ts.
 */

import {
  HSA_FAMILY_LIMIT_SHARE_KEY,
  SPOUSE_KEYS,
  hsaKeysFor,
  makeHsaDistributionFactKey,
  makeW2FactKey,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import type { Form5329FilingInfo } from "../../../../src/federal/5329/filingInfo.js";
import type { Form8889FilingInfo } from "../../../../src/federal/8889/filingInfo.js";
import { form8889Lines } from "../../../../src/federal/8889/results.js";
import { evaluateScenario, pendingInputs } from "../../../../src/index.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { carlinyaScenario as base } from "../../../scenarios/synthetic/carlinya/index.js";

export { base };
export const FORM = "form-8889";
export const taxpayer = hsaKeysFor("taxpayer");
export const spouse = hsaKeysFor("spouse");
const template = base.facts.find((fact) => fact.category === "hsa")!;
export const TAXPAYER_W2 = makeW2FactKey("inland-basin-water");
export const SPOUSE_W2 = makeW2FactKey("palouse-freight");
export const SA_KEY = makeHsaDistributionFactKey("evergreen-hsa", "code-1");

export const answer = (key: string, value: unknown, category = "hsa"): TaxFactRow => ({
  ...template,
  id: `f-${key}`,
  category,
  key,
  value,
});

export const SINGLE = decisionRow({
  userId: base.userId,
  taxYear: base.taxYear,
  key: "decisions.scope.filing_status",
  decision: "single",
  rationale: "test",
});

/* Carlinya's return with every HSA fact replaced by `facts`. */
export function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = []) {
  const replaced = new Set(facts.map((fact) => fact.key));
  const kept = base.facts.filter(
    (fact) =>
      !replaced.has(fact.key) && fact.category !== "hsa" && fact.key !== HSA_FAMILY_LIMIT_SHARE_KEY,
  );
  const replacedDecisions = new Set(decisions.map((row) => row.decisionKey));
  const result = evaluateScenario({
    filing: { id: "form-8889-law-audit", taxYear: base.taxYear },
    facts: [...kept, ...facts],
    decisions: [
      ...base.decisions.filter((row) => !replacedDecisions.has(row.decisionKey)),
      ...decisions,
    ],
    authEmail: null,
  });
  const info = result.filingInfo as Form8889FilingInfo & Form5329FilingInfo;
  const value = (formId: string, id: string) => {
    const found = result.forms
      .get(formId)
      ?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
    return found?.ok ? found.value : undefined;
  };
  const files = (formId: string) => {
    const form = result.forms.get(formId);
    return form?.mustFile.ok ? form.mustFile.value : undefined;
  };
  const copies = (info.hsaHolders ?? []).map((holder) => form8889Lines(info, holder));
  const missing = () => info.missingInputs?.[FORM] ?? [];
  const pending = () => pendingInputs(result).pendingFacts;
  return { value, files, copies, missing, pending, info };
}

export const w2WithCodeW = (key: string, amount: number): TaxFactRow => {
  const row = base.facts.find((fact) => fact.key === key)!;
  return { ...row, value: { ...(row.value as W2FactValue), box12: [{ code: "W", amount }] } };
};

/* Both W-2s with no box 12, so line 9 is blank. */
export const noCodeW = [w2WithCodeW(TAXPAYER_W2, 0), w2WithCodeW(SPOUSE_W2, 0)].map((row) => ({
  ...row,
  value: { ...(row.value as W2FactValue), box12: [] },
}));

export const born1985 = [
  answer("identity.dob", "04/04/1985", "identity"),
  answer(SPOUSE_KEYS.dob, "05/05/1985", "identity"),
];
