/*
 * A gap stays a gap from the payments to the refund (Form 540NR lines 88 to
 * 125): a line that takes a gap never reads it as $0. "Add line 81 through
 * line 87. These are your total payments" (line 88), "If line 88 is more than
 * line 91, subtract line 91 from line 88" (line 92), then lines 101 to 125.
 * The synthetic malind scenario (a part-year resident) is the base.
 */

import { describe, expect, it } from "vitest";
import type { AIDecisionRow, TaxFactRow } from "../../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../../src/index.js";
import { decisionRow } from "../../../../helpers/fixtureBuilders.js";
import { malindScenario as base } from "../../../../scenarios/synthetic/malind/index.js";

/* The base return with facts replaced by key (undefined drops one) and decisions added or replaced. */
function evaluate(facts: Record<string, unknown> = {}, decisions: Record<string, unknown> = {}) {
  const template = base.facts[0]!;
  const kept = base.facts.filter((fact) => !(fact.key in facts));
  const added: TaxFactRow[] = Object.entries(facts)
    .filter(([, value]) => value !== undefined)
    .map(([key, value]) => ({
      ...template,
      id: `f-${key}`,
      key,
      category: base.facts.find((fact) => fact.key === key)?.category ?? "other",
      value,
    }));
  const decided: AIDecisionRow[] = [
    ...base.decisions.filter((row) => !(row.decisionKey in decisions)),
    ...Object.entries(decisions).map(([key, value]) =>
      decisionRow({
        userId: base.userId,
        taxYear: base.taxYear,
        key,
        decision: value,
        rationale: "test",
      }),
    ),
  ];
  const result = evaluateScenario({
    filing: { id: "form-540nr-refund-gaps-test", taxYear: base.taxYear },
    facts: [...kept, ...added],
    decisions: decided,
    authEmail: null,
  });
  const field = (id: string) =>
    result.forms.get("form-540nr")?.fields.find((each) => each.fieldId === `form-540nr.${id}`)
      ?.result as { ok: boolean; value?: unknown; unsupported?: boolean; reason?: string };
  return { field };
}

const REFUND_LINES = [
  "2.line.92_payments_after_isr_penalty",
  "2.line.101_overpaid_tax",
  "2.line.103_overpaid_tax_available",
  "3.line.104_tax_due",
  "4.line.121_amount_you_owe",
  "4.line.124_total_amount_due",
  "4.line.125_refund_or_no_amount_due",
];

describe("FTB 3514 needed: lines 85 to 88 are its gap, and so is every line after them", () => {
  const run = evaluate({}, { "decisions.scope.must_file_3514": true });
  it("line 88 names FTB 3514", () => {
    expect(run.field("2.line.88_total_payments")).toMatchObject({
      unsupported: true,
      reason: expect.stringContaining("FTB 3514"),
    });
  });
  it.each(REFUND_LINES)("%s names FTB 3514, not $0", (line) => {
    expect(run.field(line)).toMatchObject({
      unsupported: true,
      reason: expect.stringContaining("FTB 3514"),
    });
  });
});

describe("no form needed: the refund lines keep their amounts", () => {
  it("line 88 adds lines 81 to 87, and line 125 is the refund", () => {
    const run = evaluate();
    expect(run.field("2.line.88_total_payments")).toMatchObject({ ok: true, value: 705 });
    expect(run.field("2.line.92_payments_after_isr_penalty")).toMatchObject({
      ok: true,
      value: 705,
    });
    expect(run.field("4.line.125_refund_or_no_amount_due")).toMatchObject({
      ok: true,
      value: 474,
    });
  });
});
