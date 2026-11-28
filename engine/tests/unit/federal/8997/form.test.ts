/*
 * Form 8997 on a whole return: who files, the answer Part IV waits for, the
 * Schedule D question and the Schedule D lines that wait for the Form 8949
 * code Z and Y rows, and "no facts, nothing changes". The synthetic larelle
 * scenario is the base.
 */

import { describe, expect, it } from "vitest";
import {
  makeQofInvestmentFactKey,
  qofYearEndGainKeyOf,
  type QofInvestmentFactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../src/index.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { larelleScenario as base } from "../../../scenarios/synthetic/larelle/index.js";

const isQof = (fact: TaxFactRow) => fact.key.startsWith("qof_investment.");
const otherFacts = base.facts.filter((fact) => !isQof(fact));
const template = base.facts.find(isQof)!;

const qof = (slug: string, value: Partial<QofInvestmentFactValue> = {}): TaxFactRow => ({
  ...template,
  id: `f-${slug}`,
  key: makeQofInvestmentFactKey(slug),
  value: {
    qofEin: "00-0000001",
    dateAcquired: "2021-03-01",
    description: "100 shares",
    deferredGain: { longTerm: 10000 },
    heldAtYearEnd: true,
    ...value,
  },
});

const decision = (key: string, value: unknown): AIDecisionRow =>
  decisionRow({
    userId: base.userId,
    taxYear: base.taxYear,
    key,
    decision: value,
    rationale: "test",
  });

const MUST_FILE = "decisions.scope.must_file_8997";

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "form-8997-test", taxYear: base.taxYear },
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
  const missing = (formId: string) => result.forms.get(formId)?.missingInputs ?? [];
  return { files, field, value, missing };
}

const UNSUPPORTED = { ok: false, unsupported: true };
const YES = "0.header.qof_disposal_yes";
const NO = "0.header.qof_disposal_no";

describe("Form 8997 who files", () => {
  it("files for an investment fact", () => {
    const run = evaluate([...otherFacts, qof("one")]);
    expect(run.files("form-8997")).toBe(true);
    expect(run.value("form-8997", "0.part1.row1_long_term_deferred_gain")).toBe(10000);
    expect(run.value("form-8997", "0.part2.foreign_eligible_taxpayer_no")).toBe(true);
    // The SSN is stored bare; the widget's formatter prints the dashes.
    expect(run.value("form-8997", "0.header.tin")).toBe("400008997");
  });

  it("does not file with no fact and no decision", () => {
    const run = evaluate(otherFacts);
    expect(run.files("form-8997")).toBe(false);
  });

  it("the explicit decision wins over a fact", () => {
    const run = evaluate(
      [...otherFacts, qof("one")],
      [...base.decisions, decision(MUST_FILE, false)],
    );
    expect(run.files("form-8997")).toBe(false);
    expect(run.value("form-8997", "0.part2.foreign_eligible_taxpayer_no")).toBeUndefined();
  });

  it("files by decision with no fact: every row is a gap", () => {
    const run = evaluate(otherFacts, [...base.decisions, decision(MUST_FILE, true)]);
    expect(run.files("form-8997")).toBe(true);
    expect(run.field("form-8997", "0.part1.2_total_deferred_gain_col_f")).toMatchObject(
      UNSUPPORTED,
    );
  });
});

describe("Form 8997 Part IV waits for the year-end amount", () => {
  it("lists the answer when an event changed a held investment", () => {
    const yearEndKey = qofYearEndGainKeyOf(makeQofInvestmentFactKey("salt-flat"));
    const run = evaluate(base.facts.filter((fact) => fact.key !== yearEndKey));
    expect(run.missing("form-8997")).toEqual([yearEndKey]);
    expect(run.value("form-8997", "1.part4.row1_long_term_deferred_gain")).toBeUndefined();
    expect(run.value("form-8997", "1.part4.2_total_deferred_gain_col_f")).toBeUndefined();
  });

  it("asks for nothing in the scenario as recorded", () => {
    expect(evaluate(base.facts).missing("form-8997")).toEqual([]);
  });
});

describe("Schedule D and Form 8949 with Form 8997", () => {
  it("lines 3 and 10 are a named gap for the code Z and Y rows", () => {
    const run = evaluate(base.facts);
    const line10 = run.field("schedule-d", "0.line.10_gain_loss");
    expect(line10).toMatchObject(UNSUPPORTED);
    expect((line10 as { reason: string }).reason).toContain("$23,750 of long-term gain deferred");
    expect((line10 as { reason: string }).reason).toContain(
      "$23,750 of long-term deferred gain now included",
    );
    expect(run.field("schedule-d", "0.line.3_gain_loss")).toMatchObject(UNSUPPORTED);
    expect(run.value("schedule-d", "0.line.8b_gain_loss")).toBe(50000);
  });

  it("only a long-term deferral holds line 10 and not line 3", () => {
    const run = evaluate([...otherFacts, qof("new", { dateAcquired: "2025-04-01" })]);
    expect(run.field("schedule-d", "0.line.10_gain_loss")).toMatchObject(UNSUPPORTED);
    expect(run.field("schedule-d", "0.line.3_gain_loss")?.ok).toBe(false);
    expect(run.field("schedule-d", "0.line.3_gain_loss")).not.toMatchObject(UNSUPPORTED);
  });

  it("a holding with no deferral or inclusion this year leaves both lines as they were", () => {
    const run = evaluate([...otherFacts, qof("old")]);
    expect(run.field("schedule-d", "0.line.10_gain_loss")).not.toMatchObject(UNSUPPORTED);
    expect(run.value("schedule-d", NO)).toBe(true);
  });

  it("the QOF question: Yes for a disposition, No for none", () => {
    const run = evaluate(base.facts);
    expect([run.value("schedule-d", YES), run.value("schedule-d", NO)]).toEqual([true, undefined]);
  });

  it("a fact the form cannot print holds every line of the form and both Schedule D lines", () => {
    const run = evaluate([...otherFacts, qof("bad", { dateAcquired: "2026-02-01" })]);
    expect(run.field("form-8997", "0.part1.row1_qof_ein")).toMatchObject(UNSUPPORTED);
    expect(run.field("schedule-d", "0.line.3_gain_loss")).toMatchObject(UNSUPPORTED);
    expect(run.field("schedule-d", YES)).toMatchObject(UNSUPPORTED);
  });
});

describe("no Form 8997 facts, nothing changes", () => {
  it("the QOF question stays a gap and lines 3 and 10 are not held", () => {
    const run = evaluate(otherFacts);
    expect(run.field("schedule-d", YES)).toMatchObject(UNSUPPORTED);
    expect(run.field("schedule-d", NO)).toMatchObject(UNSUPPORTED);
    expect(run.value("schedule-d", "0.line.8b_gain_loss")).toBe(50000);
    expect(run.field("schedule-d", "0.line.10_gain_loss")).not.toMatchObject(UNSUPPORTED);
  });

  it("the decision that the form does not file answers No", () => {
    const run = evaluate(otherFacts, [...base.decisions, decision(MUST_FILE, false)]);
    expect([run.value("schedule-d", YES), run.value("schedule-d", NO)]).toEqual([undefined, true]);
  });
});
