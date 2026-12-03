/*
 * Law-audit findings of Form 8863 (docs/law-audit/fixes/8863.md): a filer
 * claimed as a dependent (F2), Puerto Rico income in the MAGI (F3), and a
 * student with no Form 1098-T (F4). The synthetic perrin scenario is the base;
 * the single filer is Perrin alone, the student on his own return.
 */

import { describe, expect, it } from "vitest";
import {
  makeEducationCreditStudentFactKey,
  PUERTO_RICO_RESIDENCE_KEY,
  STUDENT_LOAN_KEYS,
  type EducationCreditStudentFactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario, pendingInputs } from "../../../../src/index.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { perrinScenario as base } from "../../../scenarios/synthetic/perrin/index.js";

const FORM = "form-8863";
const PERRIN_KEY = makeEducationCreditStudentFactKey("perrin");
const MARISOL_KEY = makeEducationCreditStudentFactKey("marisol");
const LINE_3 = "0.line.3_modified_agi";
const LINE_8 = "0.line.8_refundable_american_opportunity_credit";
const LINE_19 = "0.line.19_nonrefundable_education_credits";
const factAt = (key: string) => base.facts.find((fact) => fact.key === key)!;
const perrinValue = factAt(PERRIN_KEY).value as EducationCreditStudentFactValue;

const extraFact = (category: string, key: string, value: unknown): TaxFactRow => ({
  ...factAt(PERRIN_KEY),
  id: `f-${key}`,
  category,
  key,
  value,
});

const replace = (facts: TaxFactRow[], key: string, value: unknown): TaxFactRow[] =>
  facts.map((fact) => (fact.key === key ? { ...fact, value } : fact));

const withDecision = (key: string, value: unknown): AIDecisionRow[] => [
  ...base.decisions.filter((each) => each.decisionKey !== key),
  decisionRow({
    userId: base.userId,
    taxYear: base.taxYear,
    key,
    decision: value,
    rationale: "test",
  }),
];

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "form-8863-law-audit", taxYear: base.taxYear },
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
  const files = (formId: string) => {
    const form = result.forms.get(formId);
    return form?.mustFile.ok ? form.mustFile.value : undefined;
  };
  const pending = pendingInputs(result);
  return { files, field, value, pending: [...pending.pendingDecisions, ...pending.pendingFacts] };
}

/* Perrin alone, single, 34 at the end of 2025: AGI 58,000. */
const singleFacts = (extra: TaxFactRow[] = []) => [
  ...base.facts
    .filter((fact) => !fact.key.startsWith("identity.spouse."))
    .filter((fact) => fact.key !== "employer.tularosa-basin")
    .filter((fact) => fact.key !== MARISOL_KEY && !fact.key.endsWith(".1098t.marisol"))
    .map((fact) => (fact.key === "identity.dob" ? { ...fact, value: "03/14/1991" } : fact)),
  ...extra,
];
const single = (extra: TaxFactRow[] = []) =>
  evaluate(singleFacts(extra), withDecision("decisions.scope.filing_status", "single"));
const notClaimed = extraFact("education", STUDENT_LOAN_KEYS.claimedAsDependent, false);

describe("8863-F2: a filer claimed as a dependent takes no education credit", () => {
  it("a single student filer is asked, and the credit waits for the answer", () => {
    const run = single();
    expect(run.pending).toContain(STUDENT_LOAN_KEYS.claimedAsDependent);
    expect(run.value(FORM, LINE_19)).toBeUndefined();
  });

  it("claimed by a parent: the form does not file and the credit is $0, not $2,500", () => {
    const run = single([extraFact("education", STUDENT_LOAN_KEYS.claimedAsDependent, true)]);
    expect(run.files(FORM)).toBe(false);
    expect(run.value("form-1040", "line.29")).toBeUndefined();
    expect(run.pending).not.toContain(STUDENT_LOAN_KEYS.claimedAsDependent);
  });

  it("claimed, with the explicit decision to file: the lines are gaps, never a credit", () => {
    const run = evaluate(
      singleFacts([extraFact("education", STUDENT_LOAN_KEYS.claimedAsDependent, true)]),
      withDecision("decisions.scope.filing_status", "single").concat(
        withDecision("decisions.scope.must_file_8863", true).filter(
          (each) => each.decisionKey === "decisions.scope.must_file_8863",
        ),
      ),
    );
    expect(run.field(FORM, LINE_19)).toMatchObject({ ok: false, unsupported: true });
    expect(run.field(FORM, LINE_8)).toMatchObject({ ok: false, unsupported: true });
  });

  it("not claimed: line 8 is $1,000, line 19 $1,500 (single, AGI $58,000)", () => {
    const run = single([notClaimed]);
    expect([run.value(FORM, LINE_8), run.value(FORM, LINE_19)]).toEqual([1000, 1500]);
  });

  it("a joint return is not asked", () => {
    expect(evaluate(base.facts).pending).toEqual([]);
  });
});

const puertoRico = (excludedIncome: number | undefined) =>
  extraFact("foreign", PUERTO_RICO_RESIDENCE_KEY, {
    ...(excludedIncome === undefined ? {} : { excludedIncome }),
    excludedGrossIncome: 30000,
    socialSecurityTaxWithheld: 0,
    medicareTaxWithheld: 0,
  });

describe("8863-F3: lines 3 and 14 add the income excluded from Puerto Rico", () => {
  it("AGI $58,000 and $30,000 excluded: line 3 is $88,000, so line 7 is $500, not $2,500", () => {
    const run = single([notClaimed, puertoRico(30000)]);
    expect(run.value(FORM, LINE_3)).toBe(88000);
    expect(run.value(FORM, "0.line.4_limit_minus_agi")).toBe(2000);
    expect(run.value(FORM, "0.line.7_tentative_american_opportunity_credit")).toBe(500);
  });

  it("the excluded amount missing: line 3 waits and the form asks for the fact", () => {
    const run = single([notClaimed, puertoRico(undefined)]);
    expect(run.value(FORM, LINE_3)).toBeUndefined();
    expect(run.pending).toContain(PUERTO_RICO_RESIDENCE_KEY);
  });
});

/* Perrin's student fact with one school that sent no Form 1098-T for 2025. */
const noForm = (exception?: string) => ({
  ...perrinValue,
  institutions: [
    {
      name: "Mesa Online Institute",
      address: "PO Box 12, Tucson, AZ 85701",
      ein: "00-0008869",
      received2025Form1098T: false,
      received2024Form1098TBox7: false,
    },
  ],
  ...(exception === undefined ? {} : { form1098TException: exception }),
});
const singleWith = (value: unknown) =>
  evaluate(
    replace(
      singleFacts([notClaimed]).filter((fact) => !fact.key.endsWith(".1098t.perrin")),
      PERRIN_KEY,
      value,
    ),
    withDecision("decisions.scope.filing_status", "single"),
  );

describe("8863-F4: a student with no Form 1098-T needs an exception", () => {
  it("No on line 22(2) for every school and no exception: no credit, not $2,500", () => {
    const run = singleWith(noForm("neither"));
    expect(run.value(FORM, "1.line.30_aoc_tentative_credit_student")).toBe(0);
    expect(run.value(FORM, "0.line.1_total_part3_line_30")).toBe(0);
    expect(run.value(FORM, LINE_8) ?? 0).toBe(0);
    expect(run.value(FORM, LINE_19) ?? 0).toBe(0);
  });

  it("the answer missing: the student fact is asked again and the totals wait", () => {
    const run = singleWith(noForm());
    expect(run.pending).toContain(PERRIN_KEY);
    expect(run.value(FORM, "0.line.1_total_part3_line_30")).toBeUndefined();
    expect(run.value(FORM, LINE_19)).toBeUndefined();
  });

  it("the school need not furnish one, or it was asked for after January 31, 2026: the credit stands", () => {
    for (const exception of ["not_required", "requested"]) {
      const run = singleWith(noForm(exception));
      expect(run.value(FORM, "1.line.30_aoc_tentative_credit_student")).toBe(2500);
      expect([run.value(FORM, LINE_8), run.value(FORM, LINE_19)]).toEqual([1000, 1500]);
    }
  });
});
