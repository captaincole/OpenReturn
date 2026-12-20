import { evaluateScenario, type AnyFormField, type EvaluatedForm } from "@openreturn/engine";
import { loadScenario } from "@openreturn/engine/scenarios";
import { describe, expect, it } from "vitest";
import { buildCaseStateForScenario } from "../../src/mastra/tools/core/caseState";
import {
  CALIFORNIA_PAYMENT_LINES,
  FEDERAL_PAYMENT_LINES,
  refundOrOwed,
} from "../../src/mastra/tools/core/refundOrOwed";

const alex = await loadScenario("alex");

/* Alex with a different value for one decision, and extra facts. */
function alexWith(decisionKey: string, decision: unknown, extraFacts: typeof alex.facts = []) {
  const decisions = alex.decisions.map((row) =>
    row.decisionKey === decisionKey ? { ...row, decision } : row,
  );
  return evaluateScenario({
    filing: { id: "alex", taxYear: 2025 },
    facts: [...alex.facts, ...extraFacts],
    decisions,
    authEmail: "alex@example.com",
  });
}

const factAt = (key: string, value: unknown) => ({
  ...alex.facts[0]!,
  id: `test-${key}`,
  key,
  value,
  sourceNote: "verbal, test",
});

/* Alex overpays $585 federal; $200 of it goes to 2026 estimated tax. */
const appliedForward = () =>
  alexWith("decisions.refund.refund_full_overpayment_federal", false, [
    factAt("federal_return.applied_to_2026_estimated_tax", 200),
  ]);

/* Alex applies the whole $585 federal overpayment to 2026 estimated tax. */
const allAppliedForward = () =>
  alexWith("decisions.refund.refund_full_overpayment_federal", false, [
    factAt("federal_return.applied_to_2026_estimated_tax", 585),
  ]);

type Result = AnyFormField["result"];
const blank = (fieldId: string): Result => ({
  ok: false,
  reason: `${fieldId}: binding returned undefined (blocked).`,
});
const amount = (value: number): Result => ({
  ok: true,
  value,
  rationale: "test",
  supportingFactKeys: [],
});
const gap = (reason: string): Result => ({ ok: false, reason, unsupported: true });

/* A form with only the named lines; every other line is missing. */
function formWith(formId: string, lines: Record<string, Result>): EvaluatedForm<AnyFormField> {
  return {
    formId,
    fields: Object.entries(lines).map(([fieldId, result]) => ({ fieldId, result })),
  } as unknown as EvaluatedForm<AnyFormField>;
}

describe("federal refund or owed", () => {
  it("is the refund on line 35a, with the part applied to 2026 apart", () => {
    const form = appliedForward().forms.get("form-1040")!;
    expect(refundOrOwed(form, FEDERAL_PAYMENT_LINES)).toEqual({
      kind: "refund",
      amount: 385,
      appliedToNextYear: 200,
      reason: null,
    });
  });

  it("is balanced at $0 when the whole overpayment goes to 2026", () => {
    const form = allAppliedForward().forms.get("form-1040")!;
    expect(refundOrOwed(form, FEDERAL_PAYMENT_LINES)).toEqual({
      kind: "balanced",
      amount: 0,
      appliedToNextYear: 585,
      reason: null,
    });
  });

  it("is balanced when line 36 and the line 38 penalty use the whole overpayment", () => {
    const form = formWith("form-1040", {
      "form-1040.line.24": amount(9000),
      "form-1040.line.33": amount(9585),
      "form-1040.line.34": amount(585),
      "form-1040.line.35a": blank("form-1040.line.35a"),
      "form-1040.line.36": amount(500),
      "form-1040.line.37": blank("form-1040.line.37"),
      "form-1040.line.38": amount(85),
    });
    expect(refundOrOwed(form, FEDERAL_PAYMENT_LINES)).toEqual({
      kind: "balanced",
      amount: 0,
      appliedToNextYear: 500,
      reason: null,
    });
  });

  it("is unresolved when line 35a is blank and line 36 does not use the overpayment", () => {
    const form = formWith("form-1040", {
      "form-1040.line.34": amount(585),
      "form-1040.line.35a": blank("form-1040.line.35a"),
      "form-1040.line.36": blank("form-1040.line.36"),
      "form-1040.line.37": blank("form-1040.line.37"),
    });
    expect(refundOrOwed(form, FEDERAL_PAYMENT_LINES)).toMatchObject({
      kind: "unresolved",
      reason: "form-1040.line.35a is blank.",
    });
  });

  it("is unresolved, never balanced, when line 37 is a gap", () => {
    const form = formWith("form-1040", {
      "form-1040.line.24": amount(9000),
      "form-1040.line.33": amount(9000),
      "form-1040.line.34": blank("form-1040.line.34"),
      "form-1040.line.35a": blank("form-1040.line.35a"),
      "form-1040.line.37": gap("Form 2210 penalty is not supported."),
    });
    expect(refundOrOwed(form, FEDERAL_PAYMENT_LINES)).toEqual({
      kind: "unresolved",
      amount: null,
      appliedToNextYear: 0,
      reason: "form-1040.line.37: Form 2210 penalty is not supported.",
    });
  });

  it("is unresolved with the root's reason when lines 34 and 37 are blank behind a gap", () => {
    const behind: Result = {
      ok: false,
      reason: "blank behind a gap",
      behindGap: { fieldId: "form-1040.line.31", reason: "Schedule 3 is not on the return." },
    };
    const form = formWith("form-1040", {
      "form-1040.line.24": amount(9000),
      "form-1040.line.33": behind,
      "form-1040.line.34": behind,
      "form-1040.line.35a": behind,
      "form-1040.line.37": behind,
    });
    expect(refundOrOwed(form, FEDERAL_PAYMENT_LINES)).toMatchObject({
      kind: "unresolved",
      amount: null,
      reason: "form-1040.line.31: Schedule 3 is not on the return.",
    });
  });

  it("is unresolved when the tax and the payments are blank", () => {
    const form = formWith("form-1040", {
      "form-1040.line.24": blank("form-1040.line.24"),
      "form-1040.line.33": blank("form-1040.line.33"),
      "form-1040.line.34": blank("form-1040.line.34"),
      "form-1040.line.35a": blank("form-1040.line.35a"),
      "form-1040.line.37": blank("form-1040.line.37"),
    });
    expect(refundOrOwed(form, FEDERAL_PAYMENT_LINES).kind).toBe("unresolved");
  });

  it("is balanced at $0 when the payments equal the tax", () => {
    const form = formWith("form-1040", {
      "form-1040.line.24": amount(9420),
      "form-1040.line.33": amount(9420),
      "form-1040.line.34": blank("form-1040.line.34"),
      "form-1040.line.35a": blank("form-1040.line.35a"),
      "form-1040.line.37": blank("form-1040.line.37"),
    });
    expect(refundOrOwed(form, FEDERAL_PAYMENT_LINES)).toEqual({
      kind: "balanced",
      amount: 0,
      appliedToNextYear: 0,
      reason: null,
    });
  });
});

describe("California refund or owed", () => {
  it("is the $3 Alex owes on line 114", () => {
    const form = alexWith("decisions.refund.refund_full_overpayment_ca", true).forms.get(
      "form-540",
    )!;
    expect(refundOrOwed(form, CALIFORNIA_PAYMENT_LINES)).toMatchObject({
      kind: "owed",
      amount: 3,
    });
  });

  it("is the amount due on line 114 when the charges exceed the overpayment", () => {
    const form = formWith("form-540", {
      "form-540.line.64_total_tax": amount(1000),
      "form-540.line.95_payments_after_isr_penalty": amount(1100),
      "form-540.line.97_overpaid_tax": amount(100),
      "form-540.line.111_amount_you_owe": blank("form-540.line.111_amount_you_owe"),
      "form-540.line.114_total_amount_due": amount(30),
      "form-540.line.115_refund_or_no_amount_due": amount(0),
    });
    expect(refundOrOwed(form, CALIFORNIA_PAYMENT_LINES)).toMatchObject({
      kind: "owed",
      amount: 30,
    });
  });

  it("is the refund on line 115, with line 98 apart", () => {
    const form = formWith("form-540", {
      "form-540.line.97_overpaid_tax": amount(3000),
      "form-540.line.98_applied_to_2026_estimated_tax": amount(1000),
      "form-540.line.114_total_amount_due": blank("form-540.line.114_total_amount_due"),
      "form-540.line.115_refund_or_no_amount_due": amount(2000),
    });
    expect(refundOrOwed(form, CALIFORNIA_PAYMENT_LINES)).toEqual({
      kind: "refund",
      amount: 2000,
      appliedToNextYear: 1000,
      reason: null,
    });
  });

  it("is unresolved when line 115 is a gap", () => {
    const form = formWith("form-540", {
      "form-540.line.114_total_amount_due": blank("form-540.line.114_total_amount_due"),
      "form-540.line.115_refund_or_no_amount_due": gap("FTB 5805 is not supported."),
    });
    expect(refundOrOwed(form, CALIFORNIA_PAYMENT_LINES)).toMatchObject({
      kind: "unresolved",
      amount: null,
      reason: "form-540.line.115_refund_or_no_amount_due: FTB 5805 is not supported.",
    });
  });

  it("is balanced at $0 when line 115 is $0 and nothing is due", () => {
    const form = formWith("form-540", {
      "form-540.line.97_overpaid_tax": amount(0),
      "form-540.line.114_total_amount_due": blank("form-540.line.114_total_amount_due"),
      "form-540.line.115_refund_or_no_amount_due": amount(0),
    });
    expect(refundOrOwed(form, CALIFORNIA_PAYMENT_LINES)).toMatchObject({
      kind: "balanced",
      amount: 0,
    });
  });
});

describe("case-state money with part of the overpayment applied to 2026", () => {
  it("states the refund on line 35a and the applied amount on line 36", () => {
    expect(buildCaseStateForScenario(appliedForward()).money).toMatchObject({
      federalRefund: 385,
      federalAppliedToNextYear: 200,
      federalOwed: null,
      federalWithholding: 9420,
      stateOwed: 3,
    });
  });
});
