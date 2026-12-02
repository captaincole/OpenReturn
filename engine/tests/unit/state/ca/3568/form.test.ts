/*
 * FTB 3568 on a whole return: who files, one copy per dependent with no SSN
 * or ITIN, what it asks, Form 540 line 10 ("no id", the count, a dependent
 * the form cannot identify), and "no facts, nothing changes". The synthetic
 * colavaere scenario is the base.
 */

import { describe, expect, it } from "vitest";
import {
  makeCaNoIdDependentFactKey,
  makeDependentFactKey,
  type CaNoIdDependentFactValue,
  type DependentFactValue,
} from "../../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../../src/index.js";
import { form3568Bindings } from "../../../../../src/state/ca/3568/bindings.js";
import type { Form3568FilingInfo } from "../../../../../src/state/ca/3568/filingInfo.js";
import { formatDependentId } from "../../../../../src/state/ca/540/exemptions.js";
import { decisionRow } from "../../../../helpers/fixtureBuilders.js";
import { colavaereScenario as base } from "../../../../scenarios/synthetic/colavaere/index.js";
import { ottilieScenario } from "../../../../scenarios/synthetic/ottilie/index.js";

const JOAQUIN = makeDependentFactKey("joaquin-ibarra");
const ROSA = makeDependentFactKey("rosa-ibarra");
const JOAQUIN_ANSWERS = makeCaNoIdDependentFactKey("joaquin-ibarra");
const ROSA_ANSWERS = makeCaNoIdDependentFactKey("rosa-ibarra");

const valueOf = (facts: TaxFactRow[], key: string) =>
  facts.find((fact) => fact.key === key)?.value as Record<string, unknown>;

/* The base facts with some facts changed or added; null removes a key. */
function withFacts(changes: Record<string, unknown>, facts = base.facts): TaxFactRow[] {
  const kept = facts.filter((fact) => !(fact.key in changes));
  const added = Object.entries(changes)
    .filter(([, value]) => value !== null)
    .map(([key, value]) => ({
      id: `f-${key}`,
      userId: base.userId,
      taxYear: base.taxYear,
      category: "dependents",
      key,
      value,
      sourceNote: "test",
      createdAt: "2026-11-28T00:00:00Z",
    }));
  return [...kept, ...added];
}

const answers = (key: string, change: Partial<CaNoIdDependentFactValue>) => ({
  ...(valueOf(base.facts, key) as unknown as CaNoIdDependentFactValue),
  ...change,
});

const withDecision = (key: string, value: unknown): AIDecisionRow[] => [
  ...base.decisions.filter((each) => each.decisionKey !== key),
  decisionRow({ userId: base.userId, taxYear: base.taxYear, key, decision: value, rationale: "t" }),
];

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "form-3568-test", taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const files = (formId: string) => {
    const form = result.forms.get(formId);
    return form?.mustFile.ok ? form.mustFile.value : undefined;
  };
  const value = (formId: string, id: string) => {
    const found = result.forms
      .get(formId)
      ?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
    return found?.ok ? found.value : undefined;
  };
  const info = result.filingInfo as unknown as Form3568FilingInfo;
  /* A field of copy `index`, as the PDF's later copies evaluate it. */
  const copy = (index: number, id: string) =>
    form3568Bindings()[id as keyof ReturnType<typeof form3568Bindings>]!(
      {} as never,
      {
        ...info,
        form3568CopyIndex: index,
      } as never,
    );
  return {
    files,
    form: (id: string) => value("form-3568", `0.${id}`),
    form540: (id: string) => value("form-540", id),
    missing: result.forms.get("form-3568")?.missingInputs ?? [],
    info,
    copy,
  };
}

describe("FTB 3568 who files (ca-3568-inst-2025::sec::dependent-exemption-credit-with-no-id::b01)", () => {
  it("files one copy for each dependent with no SSN or ITIN, and asks nothing", () => {
    const run = evaluate(base.facts);
    expect(run.files("form-3568")).toBe(true);
    expect(run.missing).toEqual([]);
    expect(run.info.form3568Dependents?.map((each) => each.dependentFactKey)).toEqual([
      JOAQUIN,
      ROSA,
    ]);
  });

  it("does not file when each dependent has an SSN or an ITIN (ottilie)", () => {
    const run = evaluateScenario({
      filing: { id: "ottilie", taxYear: ottilieScenario.taxYear },
      facts: ottilieScenario.facts,
      decisions: ottilieScenario.decisions,
      authEmail: null,
    });
    const form = run.forms.get("form-3568");
    expect(form?.mustFile.ok && form.mustFile.value).toBe(false);
  });

  it("does not file for a dependent with an ITIN", () => {
    const facts = withFacts({
      [JOAQUIN]: { ...valueOf(base.facts, JOAQUIN), tin: "900-70-1234" },
      [ROSA]: { ...valueOf(base.facts, ROSA), tin: "900-70-1235" },
    });
    const run = evaluate(facts);
    expect(run.files("form-3568")).toBe(false);
    expect(run.form540("dependents.dep1_ssn")).toBe("900701234");
    expect(run.form540("line.10_dependent_exemption_count")).toBe(2);
  });

  it("does not file without a California return", () => {
    const run = evaluate(base.facts, withDecision("decisions.scope.must_file_ca_540", false));
    expect(run.files("form-3568")).toBe(false);
  });

  it("files with Form 540NR too", () => {
    const decisions = withDecision("decisions.scope.must_file_ca_540", false);
    const run = evaluate(base.facts, [
      ...decisions,
      decisionRow({
        userId: base.userId,
        taxYear: base.taxYear,
        key: "decisions.scope.must_file_540nr",
        decision: true,
        rationale: "t",
      }),
    ]);
    expect(run.files("form-3568")).toBe(true);
  });

  it("the explicit decision wins", () => {
    const run = evaluate(base.facts, withDecision("decisions.scope.must_file_3568", false));
    expect(run.files("form-3568")).toBe(false);
  });
});

describe("FTB 3568 asks for what it needs", () => {
  it("files and asks for each dependent's answers while none are recorded", () => {
    const run = evaluate(withFacts({ [JOAQUIN_ANSWERS]: null, [ROSA_ANSWERS]: null }));
    expect(run.files("form-3568")).toBe(true);
    expect(run.missing).toEqual([JOAQUIN_ANSWERS, ROSA_ANSWERS]);
    expect(run.form("line.2a_resident_mexico_or_canada")).toBeUndefined();
    // The credit stays claimed while the form waits: the count does not move.
    expect(run.form540("line.10_dependent_exemption_count")).toBe(2);
    expect(run.form540("dependents.dep1_ssn")).toBeUndefined();
  });

  it("asks again when an answer a filed form needs is missing", () => {
    const facts = withFacts({ [ROSA_ANSWERS]: answers(ROSA_ANSWERS, { documents: [] }) });
    expect(evaluate(facts).missing).toEqual([ROSA_ANSWERS]);
  });

  it("asks while line 2b is not answered", () => {
    const facts = withFacts({
      [ROSA_ANSWERS]: answers(ROSA_ANSWERS, { eligibleForItinOrSsn: undefined }),
    });
    const run = evaluate(facts);
    expect(run.missing).toEqual([ROSA_ANSWERS]);
    expect(run.form540("dependents.dep2_ssn")).toBeUndefined();
  });

  it("asks for the dependent's date of birth for line 3", () => {
    const dependent = { ...valueOf(base.facts, JOAQUIN) } as unknown as DependentFactValue;
    delete dependent.dob;
    const run = evaluate(withFacts({ [JOAQUIN]: dependent }));
    expect(run.missing).toContain(JOAQUIN);
  });
});

describe("FTB 3568 signature date (ca-3568-inst-2025::sec::company::b01)", () => {
  it("is blank by rule on every copy, not a gap: the taxpayer dates it when signing", () => {
    const result = evaluateScenario({
      filing: { id: "form-3568-test", taxYear: base.taxYear },
      facts: base.facts,
      decisions: base.decisions,
      authEmail: null,
    });
    const fields = result.forms.get("form-3568")?.fields ?? [];
    const dateSigned = fields.find((each) => each.fieldId === "form-3568.0.signing.date_signed");
    expect(dateSigned?.result.ok).toBe(false);
    expect(dateSigned?.result).not.toHaveProperty("unsupported", true);
    // No field of the form is a gap.
    const gaps = fields.filter((each) => !each.result.ok && "unsupported" in each.result);
    expect(gaps.map((each) => each.fieldId)).toEqual([]);
    expect(evaluate(base.facts).copy(1, "0.signing.date_signed")).toBeUndefined();
  });
});

describe("FTB 3568 lines, copy by copy", () => {
  it("copy 1 prints Joaquin, with a blank line 4", () => {
    const run = evaluate(base.facts);
    expect(run.form("line.3_dependent_first_name")).toBe("Joaquin");
    expect(run.form("line.3_dependent_suffix")).toBe("JR");
    expect(run.form("line.4_birth_last_name")).toBeUndefined();
    expect(run.form("line.7_id_document_passport")).toBe(true);
    expect(run.form("line.7_id_document_birth_certificate")).toBe(false);
    expect(run.form("line.7_id_document_issued_by")).toBe("Mexico");
    expect(run.form("line.7_school_or_company_name")).toBe("Harbor Craft Imports");
  });

  it("copy 2 prints Rosa: her name at birth, no U.S. address, the birth certificate first", () => {
    const run = evaluate(base.facts);
    expect(run.copy(1, "0.line.1_dependent_relationship")).toBe("Mother");
    expect(run.copy(1, "0.line.3_dependent_sex")).toBe("female");
    expect(run.copy(1, "0.line.4_birth_first_name")).toBe("Rosa");
    expect(run.copy(1, "0.line.4_birth_middle_name")).toBe("Elena");
    expect(run.copy(1, "0.line.4_birth_last_name")).toBe("Quintero Lopez");
    expect(run.copy(1, "0.line.4_birth_suffix")).toBeUndefined();
    expect(run.copy(1, "0.line.5_us_mailing_street")).toBeUndefined();
    expect(run.copy(1, "0.line.7_id_document_birth_certificate")).toBe(true);
    expect(run.copy(1, "0.line.7_id_document_other")).toBe(true);
    expect(run.copy(1, "0.line.7_id_document_passport")).toBe(false);
    expect(run.copy(1, "0.line.7_id_document_issued_by")).toBe(
      "Registro Civil, Baja California, Mexico",
    );
    expect(run.copy(1, "0.line.7_id_document_number")).toBeUndefined();
    expect(run.copy(1, "0.line.7_id_document_expiration_date")).toBeUndefined();
    expect(run.copy(1, "0.line.7_school_or_company_name")).toBeUndefined();
    expect(run.copy(1, "0.header.taxpayer_name")).toBe("Colavaere Ibarra");
  });

  it("a Canadian resident: dual citizenship, a province, USCIS documents", () => {
    const facts = withFacts({
      [ROSA_ANSWERS]: answers(ROSA_ANSWERS, {
        countryOfBirth: "Canada",
        birthCity: "Windsor",
        birthProvince: "Ontario",
        birthState: undefined,
        citizenship: ["Canada", "Mexico"],
        foreignTaxIdNumber: "046 454 286",
        foreignAddress: { street: "88 Ouellette Ave", city: "Windsor", country: "Canada" },
        documents: [{ type: "uscis", issuedBy: "USCIS", number: "A012345678" }],
      }),
    });
    const run = evaluate(facts);
    expect(run.copy(1, "0.line.3_dependent_birth_province")).toBe("Ontario");
    expect(run.copy(1, "0.line.6_foreign_country_name")).toBe("Canada");
    expect(run.copy(1, "0.line.7_countries_of_citizenship")).toBe("Canada, Mexico");
    expect(run.copy(1, "0.line.7_foreign_tax_id_number")).toBe("046 454 286");
    expect(run.copy(1, "0.line.7_id_document_uscis")).toBe(true);
    expect(run.missing).toEqual([]);
  });

  it("a copy with no dependent is blank (the decision files the form alone)", () => {
    const facts = withFacts({ [JOAQUIN]: null, [ROSA]: null, [JOAQUIN_ANSWERS]: null });
    const run = evaluate(facts, withDecision("decisions.scope.must_file_3568", true));
    expect(run.files("form-3568")).toBe(true);
    expect(run.form("header.taxable_year")).toBeUndefined();
    expect(run.form("line.3_dependent_first_name")).toBeUndefined();
  });
});

describe("Form 540 line 10 with FTB 3568 (ca-540-inst-2025::sec::line-10-dependent-exemptions::b02)", () => {
  it('writes "no id" for each dependent the form identifies, and claims both credits', () => {
    const run = evaluate(base.facts);
    expect(run.form540("dependents.dep1_ssn")).toBe("no id");
    expect(run.form540("dependents.dep2_ssn")).toBe("no id");
    expect(run.form540("line.10_dependent_exemption_count")).toBe(2);
    expect(run.form540("line.10_dependent_exemption_amount")).toBe(950);
  });

  it("leaves off a dependent the form cannot identify (2b Yes), and the others move up", () => {
    const facts = withFacts({
      [JOAQUIN_ANSWERS]: answers(JOAQUIN_ANSWERS, { eligibleForItinOrSsn: true }),
    });
    const run = evaluate(facts);
    expect(run.info.form3568Dependents?.map((each) => each.dependentFactKey)).toEqual([ROSA]);
    expect(run.form("line.3_dependent_first_name")).toBe("Rosa");
    expect(run.form540("dependents.dep1_first_name")).toBe("Rosa");
    expect(run.form540("dependents.dep1_ssn")).toBe("no id");
    expect(run.form540("dependents.dep2_first_name")).toBeUndefined();
    expect(run.form540("line.10_dependent_exemption_count")).toBe(1);
    expect(run.form540("line.10_dependent_exemption_amount")).toBe(475);
    expect(run.missing).toEqual([]);
  });

  it("with neither dependent identified (2a No), no form files and line 10 is blank", () => {
    const facts = withFacts({
      [JOAQUIN_ANSWERS]: answers(JOAQUIN_ANSWERS, { residentOfMexicoOrCanada: false }),
      [ROSA_ANSWERS]: answers(ROSA_ANSWERS, { residentOfMexicoOrCanada: false }),
    });
    const run = evaluate(facts);
    expect(run.files("form-3568")).toBe(false);
    expect(run.form540("line.10_dependent_exemption_count")).toBeUndefined();
    expect(run.form540("line.11_total_exemption_amount")).toBe(153);
  });

  it("never counts a dependent twice: the count is the rows listed", () => {
    const run = evaluate(base.facts);
    const rows = ["dep1", "dep2", "dep3"].filter(
      (row) => run.form540(`dependents.${row}_first_name`) !== undefined,
    );
    expect(run.form540("line.10_dependent_exemption_count")).toBe(rows.length);
  });

  it('writes "Died" for a child born and died in 2025, who needs no FTB 3568 (::b04)', () => {
    const baby: DependentFactValue = {
      firstName: "Lucia",
      lastName: "Ibarra",
      relationship: "Daughter",
      dob: "02/03/2025",
      dateOfDeath: "02/20/2025",
      monthsLivedWithYou: 1,
      livedInUs: true,
      usCitizenOrResident: true,
      fullTimeStudent: false,
      permanentlyDisabled: false,
    };
    const run = evaluate(withFacts({ [makeDependentFactKey("lucia-ibarra")]: baby }));
    expect(run.info.form3568Dependents?.map((each) => each.dependentFactKey)).toEqual([
      JOAQUIN,
      ROSA,
    ]);
    expect(run.form540("dependents.dep3_first_name")).toBe("Lucia");
    expect(run.form540("dependents.dep3_ssn")).toBe("Died");
    expect(run.form540("line.10_dependent_exemption_count")).toBe(3);
  });

  it("prints an SSN dashed, and 'no id' and 'Died' as written", () => {
    expect(formatDependentId("400000611")).toBe("400-00-0611");
    expect(formatDependentId("no id")).toBe("no id");
    expect(formatDependentId("Died")).toBe("Died");
  });
});

describe("no FTB 3568 facts, nothing changes", () => {
  it("without the two dependents, the form does not file and line 10 is blank", () => {
    const facts = withFacts({
      [JOAQUIN]: null,
      [ROSA]: null,
      [JOAQUIN_ANSWERS]: null,
      [ROSA_ANSWERS]: null,
    });
    const run = evaluate(facts);
    expect(run.files("form-3568")).toBe(false);
    expect(run.form540("line.10_dependent_exemption_count")).toBeUndefined();
    expect(run.form540("line.11_total_exemption_amount")).toBe(153);
    expect(run.info.form3568IneligibleDependentKeys).toEqual([]);
  });
});
