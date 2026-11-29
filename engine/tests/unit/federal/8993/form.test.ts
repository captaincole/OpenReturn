/*
 * Form 8993 on a whole return: only the explicit decision files it, a decision
 * with no section 250 fact waits for the fact, the header names the filer,
 * and nothing reaches Form 1040. The synthetic tamra scenario is the base.
 */

import { describe, expect, it } from "vitest";
import { SECTION_250_DEDUCTION_FACT_KEY } from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../src/index.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { tamraScenario as base } from "../../../scenarios/synthetic/tamra/index.js";

const MUST_FILE = "decisions.scope.must_file_8993";
const isSection250 = (fact: TaxFactRow) => fact.key === SECTION_250_DEDUCTION_FACT_KEY;
const withoutDecision = base.decisions.filter((row) => row.decisionKey !== MUST_FILE);

const decision = (key: string, value: unknown): AIDecisionRow =>
  decisionRow({
    userId: base.userId,
    taxYear: base.taxYear,
    key,
    decision: value,
    rationale: "test",
  });

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "form-8993-test", taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const form = (formId: string) => result.forms.get(formId);
  const files = (formId: string) => {
    const found = form(formId);
    return found?.mustFile.ok ? found.mustFile.value : undefined;
  };
  const value = (formId: string, id: string) => {
    const found = form(formId)?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
    return found?.ok ? found.value : undefined;
  };
  const fields1040 = () =>
    JSON.stringify(form("form-1040")?.fields.map((each) => [each.fieldId, each.result]));
  return { files, value, missing: form("form-8993")?.missingInputs, fields1040 };
}

describe("Form 8993 who files", () => {
  it("files by the explicit decision, with every part filled", () => {
    const run = evaluate(base.facts);
    expect(run.files("form-8993")).toBe(true);
    expect(run.value("form-8993", "0.part1.8_dii")).toBe(850_000);
    expect(run.value("form-8993", "0.part3.20_foreign_derived_ratio")).toBe("0.5583");
    expect(run.value("form-8993", "0.part3.28_fdii_deduction")).toBe(103_156);
    expect(run.value("form-8993", "0.part3.29_gilti_deduction")).toBe(97_459);
  });

  it("the fact alone files nothing: only the decision does", () => {
    expect(evaluate(base.facts, withoutDecision).files("form-8993")).toBe(false);
  });

  it("the decision set false turns it off", () => {
    const run = evaluate(base.facts, [...withoutDecision, decision(MUST_FILE, false)]);
    expect(run.files("form-8993")).toBe(false);
  });

  it("a decision with no section 250 fact waits for the fact, every line blank", () => {
    const run = evaluate(base.facts.filter((fact) => !isSection250(fact)));
    expect(run.files("form-8993")).toBe(true);
    expect(run.missing).toContain(SECTION_250_DEDUCTION_FACT_KEY);
    expect(run.value("form-8993", "0.part3.22_gilti_inclusion")).toBeUndefined();
    expect(run.value("form-8993", "0.part3.29_gilti_deduction")).toBeUndefined();
  });
});

describe("Form 8993 header", () => {
  it("names the filer and gives the SSN (the PDF prints it with dashes: expected.ts)", () => {
    const run = evaluate(base.facts);
    expect(run.value("form-8993", "0.header.name_of_person_filing")).toBe("Tamra Quillfeather");
    expect(run.value("form-8993", "0.header.identifying_number")).toBe("400008993");
  });
});

describe("Form 8993 reaches no other form", () => {
  it("Form 1040 is the same with and without the form", () => {
    const filed = evaluate(base.facts);
    const notFiled = evaluate(
      base.facts.filter((fact) => !isSection250(fact)),
      withoutDecision,
    );
    expect(notFiled.files("form-8993")).toBe(false);
    expect(filed.fields1040()).toBe(notFiled.fields1040());
  });
});
