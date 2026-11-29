/*
 * Form 8925 on a whole return: who files, one copy per policyholder, the
 * spouse as the policyholder on a joint return, the cases the engine does not
 * print, and that the form changes no other line. The synthetic tenobia
 * scenario is the base.
 */

import { describe, expect, it } from "vitest";
import {
  makeEmployerOwnedLifeInsuranceFactKey,
  type EmployerOwnedLifeInsuranceFactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { form8925Spec } from "../../../../src/federal/8925/spec.js";
import type { FilingInfo } from "../../../../src/filingInfo.js";
import { evaluateScenario, pendingInputs } from "../../../../src/index.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { tenobiaScenario as base } from "../../../scenarios/synthetic/tenobia/index.js";

const isPolicyholder = (fact: TaxFactRow) => fact.key.startsWith("employer_owned_life_insurance.");
const otherFacts = base.facts.filter((fact) => !isPolicyholder(fact));
const template = base.facts.find(isPolicyholder)!;
const baseAnswers = template.value as EmployerOwnedLifeInsuranceFactValue;

const policyholder = (
  slug: string,
  value: Partial<EmployerOwnedLifeInsuranceFactValue> = {},
): TaxFactRow => ({
  ...template,
  id: `f-${slug}`,
  key: makeEmployerOwnedLifeInsuranceFactKey(slug),
  value: { ...baseAnswers, ...value },
});

const SPOUSE_PRACTICE: Partial<EmployerOwnedLifeInsuranceFactValue> = {
  owner: "spouse",
  typeOfBusiness: "Land surveying",
  employeesAtYearEnd: 6,
  employeesInsured: 2,
  insuranceInForce: 1000000,
  employeesWithoutValidConsent: 0,
};

const decision = (key: string, value: unknown): AIDecisionRow =>
  decisionRow({
    userId: base.userId,
    taxYear: base.taxYear,
    key,
    decision: value,
    rationale: "test",
  });

const withDecision = (key: string, value: unknown): AIDecisionRow[] => [
  ...base.decisions.filter((row) => row.decisionKey !== key),
  decision(key, value),
];

function evaluate(extra: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "form-8925-test", taxYear: base.taxYear },
    facts: [...otherFacts, ...extra],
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
  const info = result.filingInfo as FilingInfo;
  return { result, files, field, value, info };
}

const FORM = "form-8925";
const LINE_1 = "0.line.1_number_of_employees";
const LINE_4A_YES = "0.line.4a_valid_consent_yes";
const LINE_4A_NO = "0.line.4a_valid_consent_no";
const LINE_4B = "0.line.4b_employees_without_consent";
const POLICYHOLDER_NAME = "0.header.policyholder_name";
const POLICYHOLDER_NUMBER = "0.header.policyholder_identifying_number";
const UNSUPPORTED = { ok: false, unsupported: true };

describe("Form 8925 who files", () => {
  it("files for a policyholder fact, with no decision", () => {
    const run = evaluate([policyholder("taxpayer")]);
    expect(run.files(FORM)).toBe(true);
    expect(run.value(FORM, LINE_1)).toBe(14);
  });

  it("an explicit decision false still wins", () => {
    const run = evaluate(
      [policyholder("taxpayer")],
      withDecision("decisions.scope.must_file_8925", false),
    );
    expect(run.files(FORM)).toBe(false);
  });

  it("filed by decision with no fact: the lines wait and the form asks for the answers", () => {
    const run = evaluate([], withDecision("decisions.scope.must_file_8925", true));
    expect(run.files(FORM)).toBe(true);
    expect(run.value(FORM, LINE_1)).toBeUndefined();
    expect(run.field(FORM, LINE_1)).not.toMatchObject(UNSUPPORTED);
    expect(pendingInputs(run.result).pendingFacts).toContain(
      makeEmployerOwnedLifeInsuranceFactKey("taxpayer"),
    );
  });

  it("a spouse's contracts are not on a separate return", () => {
    const run = evaluate(
      [policyholder("spouse", SPOUSE_PRACTICE)],
      withDecision("decisions.scope.filing_status", "married_filing_separately"),
    );
    expect(run.files(FORM)).toBe(false);
  });
});

describe("No policyholder fact: nothing changes", () => {
  it("Form 8925 does not file, and the tax and the amount owed are the same as with it", () => {
    const without = evaluate([]);
    const withForm = evaluate([policyholder("taxpayer")]);
    expect(without.files(FORM)).toBe(false);
    for (const line of ["line.11a", "line.15", "line.24", "line.37"]) {
      expect(withForm.value("form-1040", line)).toBe(without.value("form-1040", line));
    }
    expect(without.value("form-1040", "line.24")).toBe(42978);
  });
});

describe("Form 8925 copies and the policyholder lines", () => {
  it("the spouse as the policyholder: the spouse's name and SSN, line 4a Yes, 4b blank", () => {
    const run = evaluate([policyholder("spouse", SPOUSE_PRACTICE)]);
    expect(run.value(FORM, POLICYHOLDER_NAME)).toBe("Corvin Quillmarsh");
    expect(run.value(FORM, POLICYHOLDER_NUMBER)).toBe("400008926");
    expect(run.value(FORM, "0.header.type_of_business")).toBe("Land surveying");
    expect([run.value(FORM, LINE_4A_YES), run.value(FORM, LINE_4A_NO)]).toEqual([true, undefined]);
    expect(run.value(FORM, LINE_4B)).toBeUndefined();
  });

  it("the taxpayer as the policyholder leaves the policyholder lines blank", () => {
    const run = evaluate([policyholder("taxpayer")]);
    expect(run.value(FORM, POLICYHOLDER_NAME)).toBeUndefined();
    expect(run.value(FORM, POLICYHOLDER_NUMBER)).toBeUndefined();
    expect(run.value(FORM, "0.header.identifying_number")).toBe("400008925");
  });

  it("two policyholders on a joint return print two copies, in fact order", () => {
    const run = evaluate([policyholder("taxpayer"), policyholder("spouse", SPOUSE_PRACTICE)]);
    expect(form8925Spec.copies?.count(run.info)).toBe(2);
    expect(run.info.form8925Copies?.map((copy) => copy.owner)).toEqual(["taxpayer", "spouse"]);
    const second = form8925Spec.copies?.select(run.info, 1);
    expect(second?.form8925CopyIndex).toBe(1);
  });

  it("two facts for one policyholder: lines 1 to 4b are unsupported, the header still prints", () => {
    const run = evaluate([policyholder("taxpayer"), policyholder("taxpayer-second")]);
    expect(run.field(FORM, LINE_1)).toMatchObject(UNSUPPORTED);
    expect(run.field(FORM, LINE_4B)).toMatchObject(UNSUPPORTED);
    expect(run.value(FORM, "0.header.type_of_business")).toBe("Civil engineering services");
  });

  it("answers that break the form make lines 1 to 4b unsupported", () => {
    const run = evaluate([policyholder("taxpayer", { employeesInsured: 15 })]);
    expect(run.field(FORM, LINE_1)).toMatchObject(UNSUPPORTED);
    expect(run.field(FORM, LINE_4A_NO)).toMatchObject(UNSUPPORTED);
  });
});
