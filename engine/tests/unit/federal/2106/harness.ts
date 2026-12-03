/* The whole-return harness of the Form 2106 tests: the aviendha (federal) and rhuarc (California) scenarios as bases. */

import {
  makeEmployeeBusinessExpensesFactKey,
  type EmployeeBusinessExpensesFactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../src/index.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { aviendhaScenario } from "../../../scenarios/synthetic/aviendha/index.js";
import { rhuarcScenario } from "../../../scenarios/synthetic/rhuarc/index.js";
import type { Scenario } from "../../../types.js";

const isExpenses = (fact: TaxFactRow) => fact.key.startsWith("employee_business_expenses.");
export const UNSUPPORTED = { ok: false, unsupported: true };

export function harness(base: Scenario) {
  const otherFacts = base.facts.filter((fact) => !isExpenses(fact));
  const template = base.facts.find(isExpenses)!;
  const expenses = (slug: string, value: Partial<EmployeeBusinessExpensesFactValue> = {}) => ({
    ...template,
    id: `f-${slug}`,
    key: makeEmployeeBusinessExpensesFactKey(slug),
    value: { ...(template.value as EmployeeBusinessExpensesFactValue), ...value },
  });
  const decision = (key: string, value: unknown): AIDecisionRow =>
    decisionRow({
      userId: base.userId,
      taxYear: base.taxYear,
      key,
      decision: value,
      rationale: "test",
    });
  function evaluate(
    extra: TaxFactRow[],
    decisions: AIDecisionRow[] = base.decisions,
    facts: TaxFactRow[] = otherFacts,
  ) {
    const result = evaluateScenario({
      filing: { id: "form-2106-test", taxYear: base.taxYear },
      facts: [...facts, ...extra],
      decisions,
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
    const missing = (formId: string) => result.forms.get(formId)?.missingInputs ?? [];
    return { files, field, value, missing };
  }
  return { otherFacts, expenses, decision, evaluate };
}

export const federal = harness(aviendhaScenario);
export const california = harness(rhuarcScenario);
export const LINE_10 = "0.line.10_total_employee_business_expenses";
export const SCHEDULE_1_LINE_12 = "1.line.12";
export const SCHEDULE_A_LINE_16 = "0.line.16_other_itemized_deductions_amount";
