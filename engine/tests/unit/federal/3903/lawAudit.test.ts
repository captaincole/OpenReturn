/*
 * Law-audit findings of Form 3903 (docs/law-audit/fixes/3903.md): moving
 * reimbursements with no certified move (F1), and the moving deduction on
 * Form 2555 line 44 (F2). The synthetic tamsin scenario is the base: W-2 box
 * 12 code P $3,150, one certified move.
 */

import { describe, expect, it } from "vitest";
import {
  makeArmedForcesMoveFactKey,
  makeForeignEarnedIncomeFactKey,
  type ArmedForcesMoveFactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario, pendingInputs } from "../../../../src/index.js";
import { bairScenario } from "../../../scenarios/synthetic/bair/index.js";
import { tamsinScenario as base } from "../../../scenarios/synthetic/tamsin/index.js";

const isMove = (fact: TaxFactRow) => fact.key.startsWith("armed_forces_move.");
const otherFacts = base.facts.filter((fact) => !isMove(fact));
const template = base.facts.find(isMove)!;
const baseMove = template.value as ArmedForcesMoveFactValue;

const move = (slug: string, value: Partial<ArmedForcesMoveFactValue> = {}): TaxFactRow => ({
  ...template,
  id: `f-${slug}`,
  key: makeArmedForcesMoveFactKey(slug),
  value: { ...baseMove, ...value },
});

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "form-3903-law-audit", taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const field = (formId: string, id: string) =>
    result.forms.get(formId)?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
  const value = (formId: string, id: string) => {
    const found = field(formId, id);
    return found?.ok ? found.value : undefined;
  };
  const pending = pendingInputs(result);
  return { result, field, value, pending: [...pending.pendingDecisions, ...pending.pendingFacts] };
}

describe("3903-F1: moving reimbursements with no certified move", () => {
  it("an uncertified move: its $3,000 of reimbursements are wages on line 1h, not $0", () => {
    const run = evaluate([
      ...otherFacts,
      move("pcs", { certifiesRequirements: false, governmentReimbursements: 3000 }),
    ]);
    expect(run.value("form-1040", "line.1h_amount")).toBe(3000);
    expect(run.value("form-1040", "line.1z")).toBe(58400 + 3000);
  });

  it("an uncertified move with no stated amount takes the code P total", () => {
    const run = evaluate([...otherFacts, move("pcs", { certifiesRequirements: false })]);
    expect(run.value("form-1040", "line.1h_amount")).toBe(3150);
  });

  it("code P with no move fact: the form asks for the move, and line 1h is not $0", () => {
    const run = evaluate(otherFacts);
    expect(run.pending).toContain(makeArmedForcesMoveFactKey("move"));
    expect(run.value("form-1040", "line.1h_amount")).toBeUndefined();
    expect(run.field("form-1040", "line.1h_amount")).toMatchObject({ ok: false });
  });
});

describe("3903-F2: the moving deduction on Form 2555 line 44", () => {
  const bairForeign = bairScenario.facts.find(
    (fact) => fact.key === makeForeignEarnedIncomeFactKey("taxpayer"),
  )!;
  const foreign = (value: object): TaxFactRow => ({
    ...bairForeign,
    value: { ...(bairForeign.value as object), ...value },
  });
  const decisions = [
    ...base.decisions,
    { ...base.decisions[0]!, decisionKey: "decisions.scope.must_file_2555", decision: true },
  ] as AIDecisionRow[];
  const LINE_44 = "2.line.44_deductions_allocable_excluded_income";

  it("a filer of Form 2555 is asked whether the move was to a new place of work abroad", () => {
    const run = evaluate([...otherFacts, move("pcs"), foreign({})], decisions);
    expect(run.pending).toContain(makeForeignEarnedIncomeFactKey("taxpayer"));
  });

  it("a move to work abroad: line 44 takes the deduction's excluded share, not $0", () => {
    const abroad = evaluate(
      [...otherFacts, move("pcs"), foreign({ movingExpensesRelated: true })],
      decisions,
    );
    const home = evaluate(
      [...otherFacts, move("pcs"), foreign({ movingExpensesRelated: false })],
      decisions,
    );
    const deduction = abroad.value("schedule-1", "1.line.14") as number;
    expect(deduction).toBeGreaterThan(0);
    expect(abroad.pending).not.toContain(makeForeignEarnedIncomeFactKey("taxpayer"));
    expect(abroad.value("form-2555", LINE_44) as number).toBeGreaterThan(
      home.value("form-2555", LINE_44) as number,
    );
  });
});
