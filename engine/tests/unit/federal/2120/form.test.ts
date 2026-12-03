/*
 * Form 2120 on a whole return: who files, one copy for each qualifying
 * relative, what waits, and what makes a copy a gap. The synthetic haman
 * scenario is the base.
 */

import { describe, expect, it } from "vitest";
import {
  makeDependentFactKey,
  makeMultipleSupportFactKey,
  type DependentFactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import type { Form2120FilingInfo } from "../../../../src/federal/2120/filingInfo.js";
import { evaluateScenario } from "../../../../src/index.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { hamanDecisions } from "../../../scenarios/synthetic/haman/decisions.js";
import {
  HAMAN_TAX_YEAR,
  HAMAN_USER_ID,
  ILSABET,
  ILSABET_SLUG,
  ILSABET_SUPPORT,
  hamanFacts,
} from "../../../scenarios/synthetic/haman/facts.js";

const DEPENDENT_KEY = makeDependentFactKey(ILSABET_SLUG);
const SUPPORT_KEY = makeMultipleSupportFactKey(ILSABET_SLUG);

const row = (category: string, key: string, value: unknown): TaxFactRow => ({
  id: `f-test-${key}`,
  userId: HAMAN_USER_ID,
  taxYear: HAMAN_TAX_YEAR,
  category,
  key,
  value,
  sourceNote: "test",
  createdAt: "2026-11-28T00:00:00Z",
});

/* The fact replaced in its place, or added at the end. */
const withFact = (facts: TaxFactRow[], key: string, value: unknown) =>
  facts.some((fact) => fact.key === key)
    ? facts.map((fact) => (fact.key === key ? row("dependents", key, value) : fact))
    : [...facts, row("dependents", key, value)];
const withDependent = (facts: TaxFactRow[], value: DependentFactValue) =>
  withFact(facts, DEPENDENT_KEY, value);
const without = (facts: TaxFactRow[], ...keys: string[]) =>
  facts.filter((fact) => !keys.includes(fact.key));

/* The base return with none of this form's facts: no agreement flag, no support fact. */
const noForm2120Facts = withDependent(without(hamanFacts, SUPPORT_KEY), {
  ...ILSABET,
  multipleSupportAgreement: undefined,
});

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = hamanDecisions) {
  const result = evaluateScenario({
    filing: { id: "form-2120-test", taxYear: HAMAN_TAX_YEAR },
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
  const values = (formId: string) =>
    result.forms.get(formId)?.fields.map((each) => [each.fieldId, JSON.stringify(each.result)]);
  const info = result.filingInfo as Form2120FilingInfo;
  return { files, field, values, info };
}

const gapOf = (run: ReturnType<typeof evaluate>) => run.info.form2120Copies?.[0]?.gap;

describe("Form 2120 who files", () => {
  it("files for a relative claimed under a multiple support agreement", () => {
    const run = evaluate(hamanFacts);
    expect(run.files("form-2120")).toBe(true);
    expect(run.info.form2120Copies?.map((copy) => copy.dependentKey)).toEqual([DEPENDENT_KEY]);
    expect(run.info.missingInputs?.["form-2120"]).toEqual([]);
  });

  it("does not file with none of its facts, and nothing else changes", () => {
    const base = evaluate(noForm2120Facts);
    const full = evaluate(hamanFacts);
    expect(base.files("form-2120")).toBe(false);
    for (const formId of ["form-1040", "schedule-8812"]) {
      expect(full.values(formId)).toEqual(base.values(formId));
    }
  });

  it("a support fact with no agreement flag files nothing", () => {
    const facts = withDependent(hamanFacts, { ...ILSABET, multipleSupportAgreement: undefined });
    expect(evaluate(facts).files("form-2120")).toBe(false);
  });

  it("the decision still wins", () => {
    const off = decisionRow({
      userId: HAMAN_USER_ID,
      taxYear: HAMAN_TAX_YEAR,
      key: "decisions.scope.must_file_2120",
      decision: false,
      rationale: "test",
    });
    expect(evaluate(hamanFacts, [...hamanDecisions, off]).files("form-2120")).toBe(false);
  });

  it("one copy for each relative: a second relative files a second copy", () => {
    const aunt: DependentFactValue = {
      ...ILSABET,
      firstName: "Wenna",
      ssn: "400-00-2129",
      relationship: "Aunt",
    };
    const facts = [
      ...hamanFacts,
      row("dependents", makeDependentFactKey("wenna-tallowmere"), aunt),
      row("dependents", makeMultipleSupportFactKey("wenna-tallowmere"), {
        totalSupport: 10000,
        supportYouPaid: 4000,
        otherEligiblePersons: [ILSABET_SUPPORT.otherEligiblePersons[0]!],
      }),
    ];
    const run = evaluate(facts);
    expect(run.info.form2120Copies?.map((copy) => copy.qualifyingRelativeName)).toEqual([
      "Ilsabet Tallowmere",
      "Wenna Tallowmere",
    ]);
  });

  it("a fifth sibling over 10% goes on a second copy for the same relative", () => {
    // Pell pays $2,640 of $24,000 (11%) and signs: five siblings are listed.
    const pell = {
      firstName: "Pell",
      lastName: "Tallowmere",
      supportPaid: 2640,
      ssn: "400-00-2126",
      address: { line1: "6 Mill Pond Road", city: "Helena", state: "MT", zip: "59601" },
      signedStatement: true,
    };
    const others = [...ILSABET_SUPPORT.otherEligiblePersons.slice(0, 4), pell];
    const run = evaluate(
      withFact(hamanFacts, SUPPORT_KEY, { ...ILSABET_SUPPORT, otherEligiblePersons: others }),
    );
    const copies = run.info.form2120Copies ?? [];
    expect(copies.map((copy) => copy.qualifyingRelativeName)).toEqual([
      "Ilsabet Tallowmere",
      "Ilsabet Tallowmere",
    ]);
    expect(copies.map((copy) => copy.rows?.map((entry) => entry.name))).toEqual([
      ["Brenna Tallowmere", "Osric Tallowmere", "Mirelle Danforth", "Corin Tallowmere"],
      ["Pell Tallowmere"],
    ]);
    expect(copies.every((copy) => copy.gap === undefined)).toBe(true);
    expect(run.info.missingInputs?.["form-2120"]).toEqual([]);
  });
});

describe("Form 2120 waits for an answer", () => {
  it("the support answer missing: the header shows, the rows wait", () => {
    const run = evaluate(without(hamanFacts, SUPPORT_KEY));
    expect(run.files("form-2120")).toBe(true);
    expect(run.info.missingInputs?.["form-2120"]).toEqual([SUPPORT_KEY]);
    expect(run.field("form-2120", "0.header.qualifying_relative_name")).toMatchObject({
      ok: true,
      value: "Ilsabet Tallowmere",
    });
    const row1 = run.field("form-2120", "0.line.eligible_person1_name");
    expect(row1?.ok).toBe(false);
    expect(row1 && !row1.ok && row1.unsupported).toBeFalsy();
  });

  it("a listed sibling's signed statement missing waits on the support answer", () => {
    const others = ILSABET_SUPPORT.otherEligiblePersons.map((person, index) =>
      index === 0 ? { ...person, signedStatement: undefined } : person,
    );
    const run = evaluate(
      withFact(hamanFacts, SUPPORT_KEY, { ...ILSABET_SUPPORT, otherEligiblePersons: others }),
    );
    expect(run.info.missingInputs?.["form-2120"]).toEqual([SUPPORT_KEY]);
  });

  it("the relative's gross income missing waits on the dependent answer", () => {
    const run = evaluate(withDependent(hamanFacts, { ...ILSABET, grossIncome: undefined }));
    expect(run.info.missingInputs?.["form-2120"]).toEqual([DEPENDENT_KEY]);
  });
});

describe("Form 2120 gaps", () => {
  it("a sibling who refused to sign: every field is a gap", () => {
    const others = ILSABET_SUPPORT.otherEligiblePersons.map((person, index) =>
      index === 1 ? { ...person, signedStatement: false } : person,
    );
    const run = evaluate(
      withFact(hamanFacts, SUPPORT_KEY, { ...ILSABET_SUPPORT, otherEligiblePersons: others }),
    );
    expect(gapOf(run)).toContain("Osric Tallowmere");
    expect(run.field("form-2120", "0.header.taxpayer_name")).toMatchObject({ ok: false });
  });

  it("the taxpayer paid over half: the usual test, a gap", () => {
    // $15,120 of $30,000 is over half; the siblings' $14,880 makes up the rest.
    const overHalf = { ...ILSABET_SUPPORT, totalSupport: 30000, supportYouPaid: 15120 };
    const run = evaluate(withFact(hamanFacts, SUPPORT_KEY, overHalf));
    expect(gapOf(run)).toContain("usual support test");
  });

  /*
   * A relative with gross income of $5,200 or more is no qualifying relative
   * (irs-1040-inst-2025::sec::is-your-qualifying-relative::b01), so the return
   * does not claim her (facts/kinds/dependentStatus.ts) and files no Form 2120.
   */
  it("gross income of $5,200: no dependent, so no Form 2120", () => {
    const run = evaluate(withDependent(hamanFacts, { ...ILSABET, grossIncome: 5200 }));
    expect(run.files("form-2120")).toBe(false);
  });

  it("a child claimed through a Form 8332 release is not under a multiple support agreement", () => {
    const child = { ...ILSABET, relationship: "Son", dob: "02/02/2012", monthsLivedWithYou: 3 };
    const run = evaluate(withDependent(hamanFacts, { ...child, form8332Release: true }));
    expect(gapOf(run)).toContain("Form 8332 release");
  });
});
