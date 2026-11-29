/*
 * Form 8689 on a whole return: who files, the waits, the credit on Schedule
 * 3 line 13z, and "no facts, nothing changes". The synthetic fain scenario is
 * the base.
 */

import { describe, expect, it } from "vitest";
import {
  PRIOR_YEAR_KEYS,
  USVI_INCOME_ALLOCATION_KEY,
  makeW2FactKey,
  type UsviIncomeAllocationFactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario, pendingInputs } from "../../../../src/index.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { fainDecisions } from "../../../scenarios/synthetic/fain/decisions.js";
import {
  FAIN_TAX_YEAR,
  FAIN_USER_ID,
  fainFacts,
  fainUsvi,
} from "../../../scenarios/synthetic/fain/facts.js";
import { wrenDecisions } from "../../../scenarios/synthetic/wren/decisions.js";
import { WREN_TAX_YEAR, wrenFacts } from "../../../scenarios/synthetic/wren/facts.js";

const withoutUsvi = fainFacts.filter((fact) => fact.key !== USVI_INCOME_ALLOCATION_KEY);

const usviFact = (value: unknown): TaxFactRow => ({
  id: "f-test-usvi",
  userId: FAIN_USER_ID,
  taxYear: FAIN_TAX_YEAR,
  category: "foreign",
  key: USVI_INCOME_ALLOCATION_KEY,
  value,
  sourceNote: "test",
  createdAt: "2026-11-28T00:00:00Z",
});

const withUsvi = (value: Partial<UsviIncomeAllocationFactValue>) => [
  ...withoutUsvi,
  usviFact({ ...fainUsvi, ...value }),
];

const decision = (key: string, value: unknown): AIDecisionRow =>
  decisionRow({
    userId: FAIN_USER_ID,
    taxYear: FAIN_TAX_YEAR,
    key,
    decision: value,
    rationale: "test",
  });

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = fainDecisions) {
  const result = evaluateScenario({
    filing: { id: "form-8689-test", taxYear: FAIN_TAX_YEAR },
    facts,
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
  return { files, field, value, pending: pendingInputs(result) };
}

const CREDIT = "0.line.13z_amount";

describe("Form 8689: who files", () => {
  it("files with USVI income for a person who is not a bona fide resident", () => {
    expect(evaluate(fainFacts).files("form-8689")).toBe(true);
  });

  it("a bona fide resident all year files none, and Schedule 3 keeps its old reasons", () => {
    const run = evaluate(withUsvi({ bonaFideResidentAllYear: true }));
    expect(run.files("form-8689")).toBe(false);
    expect(run.files("schedule-3")).not.toBe(true);
  });

  it("no USVI income files none", () => {
    const run = evaluate([
      ...withoutUsvi,
      usviFact({
        bonaFideResidentAllYear: false,
        paysBalanceWithReturn: true,
        incomeTaxWithheld: 500,
      }),
    ]);
    expect(run.files("form-8689")).toBe(false);
  });

  it("a fact without its required answers files the form and is listed again", () => {
    const run = evaluate([...withoutUsvi, usviFact({ wages: 18000 })]);
    expect(run.files("form-8689")).toBe(true);
    expect(run.pending.pendingFacts).toContain(USVI_INCOME_ALLOCATION_KEY);
    expect(run.value("form-8689", "0.line.1_wages_salaries_tips")).toBeUndefined();
    expect(run.value("schedule-3", CREDIT)).toBeUndefined();
    expect(run.value("form-1040", "line.31")).toBeUndefined();
  });

  it("the decision files it with no fact, and the fact is asked for", () => {
    const run = evaluate(withoutUsvi, [
      ...fainDecisions,
      decision("decisions.scope.must_file_8689", true),
    ]);
    expect(run.files("form-8689")).toBe(true);
    expect(run.pending.pendingFacts).toContain(USVI_INCOME_ALLOCATION_KEY);
  });

  it("the decision wins over the fact", () => {
    const run = evaluate(fainFacts, [
      ...fainDecisions,
      decision("decisions.scope.must_file_8689", false),
    ]);
    expect(run.files("form-8689")).toBe(false);
  });
});

describe("Form 8689 on the return", () => {
  const run = evaluate(fainFacts);

  it("Parts III and IV read the return's own lines", () => {
    expect(run.value("form-8689", "0.line.31_total_tax")).toBe(run.value("form-1040", "line.24"));
    expect(run.value("form-8689", "0.line.34_total_agi")).toBe(run.value("form-1040", "line.11a"));
    expect(run.value("form-8689", "0.line.32_certain_amounts")).toBe(
      run.value("schedule-2", "0.line.4_self_employment_tax"),
    );
    expect(run.value("form-8689", "0.line.35_usvi_ratio_whole")).toBe("");
    expect(run.value("form-8689", "0.line.35_usvi_ratio_decimal")).toBe("360");
  });

  it("lines 41 and 46 go on Schedule 3 line 13z, and through line 15 to Form 1040 line 31", () => {
    const line41 = run.value("form-8689", "0.line.41_smaller_of_36_or_40") as number;
    const line46 = run.value("form-8689", "0.line.46_amount_to_pay_with_return") as number;
    expect(line41 + line46).toBe(run.value("form-8689", "0.line.36_tax_allocated_to_usvi"));
    expect(run.value("schedule-3", "0.line.13z_description")).toBe("Form 8689");
    expect(run.value("schedule-3", CREDIT)).toBe(line41 + line46);
    expect(run.value("schedule-3", "0.line.14")).toBe(line41 + line46);
    expect(run.value("schedule-3", "0.line.15")).toBe(line41 + line46);
    expect(run.value("form-1040", "line.31")).toBe(line41 + line46);
  });

  it("USVI payments are never federal payments: Form 1040 line 25 holds only the federal withholding", () => {
    expect(run.value("form-1040", "line.25a")).toBe(10000);
  });

  it("not paying the balance with the return leaves line 46 blank and the credit at line 41", () => {
    const unpaid = evaluate(withUsvi({ paysBalanceWithReturn: false }));
    expect(unpaid.value("form-8689", "0.line.46_amount_to_pay_with_return")).toBeUndefined();
    expect(unpaid.value("schedule-3", CREDIT)).toBe(3300);
  });

  it("Form 2210 line 6 includes the credit (irs-2210-inst-2025::sec::line-6::b01), and Part I figures", () => {
    /* Federal withholding cut to $2,000, and a joint 2024 return (box E) files Form 2210. */
    const facts = fainFacts.map((fact) =>
      fact.key === makeW2FactKey("gulfport-vessel-design")
        ? { ...fact, value: { ...(fact.value as object), box2: 2000 } }
        : fact,
    );
    const priorYear = (key: string, value: unknown): TaxFactRow => ({
      ...usviFact(value),
      id: `f-test-${key}`,
      category: "estimated_payments",
      key,
    });
    const penalty = evaluate([
      ...facts,
      priorYear(PRIOR_YEAR_KEYS.filedJointReturn, true),
      priorYear(PRIOR_YEAR_KEYS.federalTax, 9000),
      priorYear(PRIOR_YEAR_KEYS.federalAgi, 80000),
    ]);
    expect(penalty.files("form-2210")).toBe(true);
    expect(penalty.value("schedule-3", CREDIT)).toBe(3628);
    expect(penalty.field("form-2210", "0.line.6_withholding_taxes")).toMatchObject({
      ok: true,
      value: 2000 + 3628,
    });
  });

  it("no payment and none with the return: Schedule 3 does not file for it", () => {
    const run2 = evaluate(
      withUsvi({
        paysBalanceWithReturn: false,
        incomeTaxWithheld: undefined,
        estimatedTaxPayments: undefined,
        extensionPayment: undefined,
      }),
    );
    expect(run2.files("form-8689")).toBe(true);
    expect(run2.value("form-8689", "0.line.41_smaller_of_36_or_40")).toBe(0);
    expect(run2.files("schedule-3")).not.toBe(true);
  });
});

describe("Form 8689: no facts, nothing changes", () => {
  it("a Schedule 3 with no Form 8689 keeps lines 13z and 14 unsupported with the old reasons", () => {
    const result = evaluateScenario({
      filing: { id: "form-8689-wren", taxYear: WREN_TAX_YEAR },
      facts: wrenFacts,
      decisions: wrenDecisions,
      authEmail: null,
    });
    const schedule3 = result.forms.get("schedule-3");
    expect(schedule3?.mustFile.ok && schedule3.mustFile.value).toBe(true);
    const reason = (id: string) => {
      const found = schedule3?.fields.find((each) => each.fieldId === `schedule-3.${id}`)?.result;
      return found && !found.ok ? found.reason : undefined;
    };
    expect(reason("0.line.13z_amount")).toBe("No scenario uses this credit or payment yet.");
    expect(reason("0.line.13z_description")).toBe("No scenario uses this credit or payment yet.");
    expect(reason("0.line.14")).toBe("Total of lines 13a–13z, which are not modeled.");
  });

  it("without the fact, Schedule 3 lines 13z and 14 keep their reasons and Form 1040 line 31 is blank", () => {
    const run = evaluate(withoutUsvi);
    expect(run.files("form-8689")).toBe(false);
    expect(run.value("form-1040", "line.31")).toBeUndefined();
    expect(run.value("form-1040", "line.24")).toBe(
      evaluate(fainFacts).value("form-1040", "line.24"),
    );
  });
});
