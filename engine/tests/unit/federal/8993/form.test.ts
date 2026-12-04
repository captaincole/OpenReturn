/*
 * Form 8993 on a whole return: only the explicit decision files it, a decision
 * with no section 250 fact waits for the fact, the header names the filer,
 * and lines 24 and 29 give the section 962 tax on Form 1040 line 16
 * (federal/section962Tax.ts). The synthetic tamra scenario is the base.
 */

import { describe, expect, it } from "vitest";
import {
  SECTION_250_DEDUCTION_FACT_KEY,
  type Section250DeductionFactValue,
} from "../../../../src/facts/index.js";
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
  const fields1040 = (): Record<string, string> =>
    Object.fromEntries(
      (form("form-1040")?.fields ?? []).map((each) => [each.fieldId, JSON.stringify(each.result)]),
    );
  return { files, value, missing: form("form-8993")?.missingInputs, fields1040 };
}

describe("Form 8993 who files", () => {
  it("files by the explicit decision: the GILTI deduction, Parts I and II blank", () => {
    const run = evaluate(base.facts);
    expect(run.files("form-8993")).toBe(true);
    expect(run.value("form-8993", "0.part1.8_dii")).toBeUndefined();
    expect(run.value("form-8993", "0.part3.20_foreign_derived_ratio")).toBeUndefined();
    expect(run.value("form-8993", "0.part3.28_fdii_deduction")).toBe(0);
    expect(run.value("form-8993", "0.part3.29_gilti_deduction")).toBe(150_000);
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

/*
 * Decision 8993-3: a 962 electing individual takes only the GILTI part of the
 * deduction (cfr-26-2025::sec::s1.962-1::b-1-i-B). A stated DEI and FDDEI
 * (line 8 $850,000, line 19 $670,000) once made line 28 $103,156 and cut line
 * 29 to $97,459 through the limitation.
 */
describe("Form 8993 on an individual's return (8993-3)", () => {
  const withCorporateParts = (fact: TaxFactRow): TaxFactRow => ({
    ...fact,
    value: {
      ...(fact.value as Section250DeductionFactValue),
      deductionEligibleIncome: {
        grossIncome: 1_200_000,
        qualifiedBusinessAssetInvestment: 3_500_000,
      },
      foreignDerivedIncome: { grossReceipts: { generalProperty: 670_000 } },
    },
  });
  const facts = base.facts.map((fact) => (isSection250(fact) ? withCorporateParts(fact) : fact));
  const result = (id: string) =>
    evaluateScenario({
      filing: { id: "form-8993-test", taxYear: base.taxYear },
      facts,
      decisions: base.decisions,
      authEmail: null,
    })
      .forms.get("form-8993")
      ?.fields.find((each) => each.fieldId === `form-8993.${id}`)?.result;

  it("a stated Part I or II is unsupported, with the reason", () => {
    for (const id of ["0.part1.1_gross_income", "0.part1.8_dii", "0.part2.9a_col_a"]) {
      const found = result(id);
      expect(found?.ok).toBe(false);
      expect(found?.ok === false && found.reason).toContain("section 962 electing individual");
    }
  });

  it("FDII is 0 and does not reduce the GILTI deduction", () => {
    const run = evaluate(facts);
    expect(run.value("form-8993", "0.part3.21_fdii")).toBe(0);
    expect(run.value("form-8993", "0.part3.23_total_fdii_and_gilti")).toBe(250_000);
    expect(run.value("form-8993", "0.part3.27_gilti_reduction")).toBe(0);
    expect(run.value("form-8993", "0.part3.28_fdii_deduction")).toBe(0);
    expect(run.value("form-8993", "0.part3.29_gilti_deduction")).toBe(150_000);
  });
});

describe("Form 8993 header", () => {
  it("names the filer and gives the SSN (the PDF prints it with dashes: expected.ts)", () => {
    const run = evaluate(base.facts);
    expect(run.value("form-8993", "0.header.name_of_person_filing")).toBe("Tamra Quillfeather");
    expect(run.value("form-8993", "0.header.identifying_number")).toBe("400008993");
  });
});

/* Form 1040 line 16, its box 3 and the lines that read it: a gap or blank with the election (federal/section962.ts). */
/* The lines the section 962 tax changes: line 16 with its box 3, the lines that add it, and a refund that becomes an amount owed. */
const SECTION_962_FIELDS = [
  "form-1040.line.16_from_other_form",
  "form-1040.line.16_other_form_number",
  "form-1040.line.16",
  "form-1040.line.18",
  "form-1040.line.22",
  "form-1040.line.24",
  "form-1040.line.34",
  "form-1040.line.35a",
  "form-1040.line.37",
];

describe("Form 8993 and the section 962 tax on Form 1040 line 16", () => {
  it("tamra: 21% of line 24 less line 29, (420,000 − 150,000) × 21% = 56,700, is added to line 16", () => {
    const filed = evaluate(base.facts);
    const notFiled = evaluate(
      base.facts.filter((fact) => !isSection250(fact)),
      withoutDecision,
    );
    expect(notFiled.files("form-8993")).toBe(false);
    const before = notFiled.fields1040();
    const after = filed.fields1040();
    const changed = Object.keys(after).filter((key) => after[key] !== before[key]);
    expect(changed).toEqual(SECTION_962_FIELDS);
    const valueOf = (fields: Record<string, string>, id: string) =>
      JSON.parse(fields[`form-1040.${id}`]!).value;
    expect(valueOf(before, "line.16")).toBe(33467);
    expect(valueOf(after, "line.16")).toBe(33467 + 56700);
    expect(valueOf(after, "line.16_other_form_number")).toBe("962 56,700");
    expect(valueOf(before, "line.34")).toBe(533);
    expect(valueOf(after, "line.37")).toBe(90167 - 34000);
  });
});
