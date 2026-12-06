/*
 * Law-audit finding 8888-F2 (docs/law-audit/fixes/8888.md): Form 8888 must not
 * be silently dropped when Form 1040 line 35a is unsupported (e.g. Form 2210
 * penalty gap) or waiting on a partial-refund answer while Form 8888 has an
 * input of its own to ask, and an explicit decisions.scope.must_file_8888 = true
 * is never overridden. The synthetic moiraine scenario is the base (refund $3,385).
 */

import { describe, expect, it } from "vitest";
import {
  ESTIMATED_TAX_KEYS,
  FEDERAL_RETURN_KEYS,
  isW2FactKey,
  makeRefundDepositFactKey,
  type RefundDepositAccountFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario, pendingInputs } from "../../../../src/index.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { moiraineScenario as base } from "../../../scenarios/synthetic/moiraine/index.js";

const FORM = "form-8888";
const LINE_1A = "0.line.1a_first_account_amount";
const LINE_2A = "0.line.2a_second_account_amount";
const LINE_5 = "0.line.5_total_allocation_refund";
const BOX_35A = "line.35a_form_8888_attached";
const REFUND_ALL_KEY = "decisions.refund.refund_full_overpayment_federal";

const isAccount = (fact: TaxFactRow) => fact.key.startsWith("refund_deposit.");
const otherFacts = base.facts.filter((fact) => !isAccount(fact));
const accountTemplate = base.facts.find(isAccount)!;
const w2Fact = base.facts.find((fact) => isW2FactKey(fact.key))!;

const account = (position: number, value: Partial<RefundDepositAccountFactValue> = {}): TaxFactRow => ({
  ...accountTemplate,
  id: `f-account-${position}`,
  key: makeRefundDepositFactKey(position),
  value: {
    routingNumber: "250250025",
    accountNumber: `1000${position}`,
    accountType: "checking",
    ...value,
  },
});

const extraFact = (key: string, value: unknown): TaxFactRow => ({
  ...accountTemplate,
  id: `f-${key}`,
  category: "other",
  key,
  value,
});

const decision = (key: string, value: unknown): AIDecisionRow =>
  decisionRow({
    userId: base.userId,
    taxYear: base.taxYear,
    key,
    decision: value,
    rationale: "test",
  });

const withDecision = (key: string, value: unknown, rows: AIDecisionRow[] = base.decisions) => [
  ...rows.filter((each) => each.decisionKey !== key),
  decision(key, value),
];

function evaluate(
  extra: TaxFactRow[],
  decisions: AIDecisionRow[] = base.decisions,
  baseList: TaxFactRow[] = otherFacts,
) {
  const result = evaluateScenario({
    filing: { id: "form-8888-law-audit", taxYear: base.taxYear },
    facts: [...baseList, ...extra],
    decisions,
    authEmail: null,
  });
  const form = result.forms.get(FORM);
  const field = (formId: string, id: string) =>
    result.forms.get(formId)?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
  const value = (formId: string, id: string) => {
    const found = field(formId, id);
    return found?.ok ? found.value : undefined;
  };
  return {
    files: form?.mustFile.ok ? form.mustFile.value : undefined,
    missing: form?.missingInputs ?? [],
    field,
    value,
    pending: pendingInputs(result).pendingFacts,
  };
}

/* Form 2210 gap: an unreadable overpayment date makes Form 1040 line 35a unsupported. */
const form2210GapFacts = [
  extraFact(ESTIMATED_TAX_KEYS.priorYearOverpaymentPaidOn, "not-a-date"),
];
const form2210GapDecisions = withDecision("decisions.scope.must_file_2210", true);

/* Partial refund election with no line 36 amount stated yet: line 35a waits. */
const partialRefundDecisions = withDecision(REFUND_ALL_KEY, false);

/* Zero W-2 withholding: taxpayer owes tax (no overpayment on Form 1040 line 34). */
const noOverpaymentBase = otherFacts.map((fact) =>
  fact.key === w2Fact.key
    ? { ...fact, value: { ...(fact.value as W2FactValue), box2: 0 } }
    : fact,
);

describe("8888-F2: Form 1040 line 35a gap keeps Form 8888 on the return", () => {
  it("unsupported line 35a (Form 2210 gap): Form 8888 stays filed behind the gap", () => {
    const run = evaluate(
      [account(1, { amount: 1000 }), account(2), ...form2210GapFacts],
      form2210GapDecisions,
    );
    expect(run.field("form-1040", "line.35a")).toMatchObject({ ok: false, unsupported: true });
    expect(run.files).toBe(true);
    const behind = { ok: false, behindGap: { fieldId: "form-1040.line.35a" } };
    expect(run.field(FORM, LINE_1A)).toMatchObject(behind);
    expect(run.field(FORM, LINE_2A)).toMatchObject(behind);
    expect(run.field(FORM, LINE_5)).toMatchObject(behind);
    expect(run.field("form-1040", BOX_35A)).toMatchObject(behind);
  });

  it("unsupported line 35a with an invalid account: missingInputs are not suppressed", () => {
    const run = evaluate(
      [
        account(1, { amount: 1000 }),
        account(2, { routingNumber: "991234567" }),
        ...form2210GapFacts,
      ],
      form2210GapDecisions,
    );
    expect(run.files).toBe(true);
    expect(run.missing).toContain(makeRefundDepositFactKey(2));
    expect(run.pending).toContain(makeRefundDepositFactKey(2));
  });
});

describe("8888-F2: partial refund and waiting line 35a", () => {
  it("partial refund splits the refunded portion on Form 8888", () => {
    const run = evaluate(
      [
        account(1, { amount: 1000 }),
        account(2),
        extraFact(FEDERAL_RETURN_KEYS.appliedTo2026EstimatedTax, 1000),
      ],
      partialRefundDecisions,
    );
    expect(run.value("form-1040", "line.36")).toBe(1000);
    expect(run.value("form-1040", "line.35a")).toBe(2385);
    expect(run.files).toBe(true);
    expect([run.value(FORM, LINE_1A), run.value(FORM, LINE_2A)]).toEqual([1000, 1385]);
    expect(run.value(FORM, LINE_5)).toBe(2385);
    expect(run.value("form-1040", BOX_35A)).toBe(true);
  });

  it("waiting partial refund with an invalid account keeps Form 8888 and asks for the account", () => {
    const run = evaluate(
      [account(1, { amount: 1000 }), account(2, { routingNumber: "991234567" })],
      partialRefundDecisions,
    );
    expect(run.field("form-1040", "line.35a")?.ok).toBe(false);
    expect(run.files).toBe(true);
    expect(run.missing).toContain(makeRefundDepositFactKey(2));
    expect(run.pending).toEqual(
      expect.arrayContaining([
        FEDERAL_RETURN_KEYS.appliedTo2026EstimatedTax,
        makeRefundDepositFactKey(2),
      ]),
    );
  });

  it("all overpayment applied to 2026 estimated tax: no refund, Form 8888 does not file or ask", () => {
    const run = evaluate(
      [
        account(1, { amount: 1000 }),
        account(2, { routingNumber: "991234567" }),
        extraFact(FEDERAL_RETURN_KEYS.appliedTo2026EstimatedTax, 5000),
      ],
      partialRefundDecisions,
    );
    expect(run.value("form-1040", "line.36")).toBe(3385);
    expect(run.value("form-1040", "line.35a")).toBeUndefined();
    expect(run.files).toBe(false);
    expect(run.pending).not.toContain(makeRefundDepositFactKey(2));
  });

  it("tax owed (no overpayment): Form 8888 does not file or ask", () => {
    const run = evaluate(
      [account(1, { amount: 1000 }), account(2, { routingNumber: "991234567" })],
      base.decisions,
      noOverpaymentBase,
    );
    expect(run.value("form-1040", "line.34")).toBeUndefined();
    expect(run.files).toBe(false);
    expect(run.pending).not.toContain(makeRefundDepositFactKey(2));
  });

  it("explicit decisions.scope.must_file_8888 = true is never overridden", () => {
    const onPartial = withDecision("decisions.scope.must_file_8888", true, partialRefundDecisions);
    const onGap = withDecision("decisions.scope.must_file_8888", true, form2210GapDecisions);
    const onNoOverpayment = withDecision("decisions.scope.must_file_8888", true);
    expect(evaluate([account(1, { amount: 1000 }), account(2)], onPartial).files).toBe(true);
    expect(
      evaluate([account(1, { amount: 1000 }), account(2), ...form2210GapFacts], onGap).files,
    ).toBe(true);
    expect(
      evaluate([account(1, { amount: 1000 }), account(2)], onNoOverpayment, noOverpaymentBase)
        .files,
    ).toBe(true);
  });
});
