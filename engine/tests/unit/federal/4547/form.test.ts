/*
 * Form 4547 on a whole return: who files, the copies, Part I's elector, and
 * that the form changes no other line. The synthetic taim scenario is the base.
 */

import { describe, expect, it } from "vitest";
import {
  makeDependentFactKey,
  makeTrumpAccountElectionFactKey,
  type TrumpAccountElectionFactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import type { Form4547FilingInfo } from "../../../../src/federal/4547/filingInfo.js";
import { evaluateScenario } from "../../../../src/index.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { taimDecisions } from "../../../scenarios/synthetic/taim/decisions.js";
import {
  CORIN_ELECTION,
  CORIN_SLUG,
  NELL,
  NELL_ELECTION,
  NELL_SLUG,
  TAIM_TAX_YEAR,
  TAIM_USER_ID,
  taimFacts,
} from "../../../scenarios/synthetic/taim/facts.js";

const NELL_KEY = makeTrumpAccountElectionFactKey(NELL_SLUG);
const CORIN_KEY = makeTrumpAccountElectionFactKey(CORIN_SLUG);

const row = (category: string, key: string, value: unknown): TaxFactRow => ({
  id: `f-test-${key}`,
  userId: TAIM_USER_ID,
  taxYear: TAIM_TAX_YEAR,
  category,
  key,
  value,
  sourceNote: "test",
  createdAt: "2026-11-28T00:00:00Z",
});

const withFact = (facts: TaxFactRow[], category: string, key: string, value: unknown) =>
  facts.some((fact) => fact.key === key)
    ? facts.map((fact) => (fact.key === key ? row(category, key, value) : fact))
    : [...facts, row(category, key, value)];
const withElection = (facts: TaxFactRow[], key: string, value: TrumpAccountElectionFactValue) =>
  withFact(facts, "dependents", key, value);
const without = (facts: TaxFactRow[], ...keys: string[]) =>
  facts.filter((fact) => !keys.includes(fact.key));

const decision = (key: string, value: unknown): AIDecisionRow =>
  decisionRow({
    userId: TAIM_USER_ID,
    taxYear: TAIM_TAX_YEAR,
    key,
    decision: value,
    rationale: "test",
  });

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = taimDecisions) {
  const result = evaluateScenario({
    filing: { id: "form-4547-test", taxYear: TAIM_TAX_YEAR },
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
  const values = (formId: string) =>
    (result.forms.get(formId)?.fields ?? []).map((each) => [each.fieldId, each.result]);
  return { files, field, value, values, info: result.filingInfo as Form4547FilingInfo };
}

const noElections = without(taimFacts, NELL_KEY, CORIN_KEY);

describe("Form 4547 who files", () => {
  it("files with the election facts: one copy with both children", () => {
    const run = evaluate(taimFacts);
    expect(run.files("form-4547")).toBe(true);
    expect(
      run.info.form4547Copies?.map((copy) => copy.children.map((each) => each.factKey)),
    ).toEqual([[NELL_KEY, CORIN_KEY]]);
    expect(run.info.missingInputs?.["form-4547"]).toEqual([]);
  });

  it("no election facts: no form, and Form 1040 and Schedule 8812 do not change", () => {
    const withForm = evaluate(taimFacts);
    const plain = evaluate(noElections);
    expect(plain.files("form-4547")).toBe(false);
    for (const formId of ["form-1040", "schedule-8812"]) {
      expect(plain.values(formId)).toEqual(withForm.values(formId));
    }
  });

  it("a child for whom no election can be made leaves the form", () => {
    const facts = withElection(noElections, NELL_KEY, {
      ...NELL_ELECTION,
      openAccount: false,
      pilotContribution: false,
    });
    expect(evaluate(facts).files("form-4547")).toBe(false);
  });

  it("an election fact missing an answer files the form and waits for it; neither box defaults to yes", () => {
    const facts = withElection(noElections, NELL_KEY, { livesWithYou: true });
    const run = evaluate(facts);
    expect(run.files("form-4547")).toBe(true);
    expect(run.info.missingInputs?.["form-4547"]).toEqual([NELL_KEY]);
    expect(run.value("form-4547", "0.line.1a_child_first_name_col_a")).toBe("Nell");
    expect(run.value("form-4547", "0.line.6_authorized_to_open_account_col_a")).toBeUndefined();
    expect(run.value("form-4547", "0.line.7_pilot_program_contribution_col_a")).toBeUndefined();
  });

  it("an election recorded before the child's details files the form and waits for them", () => {
    const facts = withElection(noElections, CORIN_KEY, {
      openAccount: true,
      authorizedToOpen: true,
      pilotContribution: false,
      livesWithYou: true,
    });
    const run = evaluate(facts);
    expect(run.files("form-4547")).toBe(true);
    expect(run.info.missingInputs?.["form-4547"]).toEqual([CORIN_KEY]);
    expect(run.value("form-4547", "0.line.6_authorized_to_open_account_col_a")).toBeUndefined();
  });

  it("Part I waits for the county", () => {
    const run = evaluate(without(taimFacts, "identity.address.county"));
    expect(run.info.missingInputs?.["form-4547"]).toEqual(["identity.address.county"]);
  });

  it("the decision still wins", () => {
    const decisions = [...taimDecisions, decision("decisions.scope.must_file_4547", false)];
    expect(evaluate(taimFacts, decisions).files("form-4547")).toBe(false);
  });
});

describe("copies and electors", () => {
  it("a third child is the first child of a second copy", () => {
    const third = makeTrumpAccountElectionFactKey("bryn-brenwick");
    const facts = withElection(taimFacts, third, {
      ...CORIN_ELECTION,
      child: { ...CORIN_ELECTION.child!, firstName: "Bryn", ssn: "400-00-4550" },
    });
    const copies = evaluate(facts).info.form4547Copies ?? [];
    expect(copies.map((copy) => copy.children.length)).toEqual([2, 1]);
    expect(copies[1]?.children[0]?.firstName).toBe("Bryn");
  });

  it("the spouse as elector on a joint return names the spouse in Part I", () => {
    const facts = withElection(without(taimFacts, CORIN_KEY), NELL_KEY, {
      ...NELL_ELECTION,
      elector: "spouse",
    });
    const run = evaluate(facts);
    expect(run.value("form-4547", "0.header.parent_first_name")).toBe("Ilse");
    expect(run.value("form-4547", "0.header.parent_date_of_birth")).toBe("10/02/1990");
    expect(run.value("form-4547", "0.header.parent_home_address")).toBe(
      "4120 Cottonwood Ridge Road",
    );
  });

  it("the spouse as elector on a return that is not joint is a gap", () => {
    const facts = withElection(without(taimFacts, CORIN_KEY), NELL_KEY, {
      ...NELL_ELECTION,
      elector: "spouse",
    });
    const single = taimDecisions.map((each) =>
      each.decisionKey === "decisions.scope.filing_status"
        ? decision("decisions.scope.filing_status", "married_filing_separately")
        : each,
    );
    expect(
      evaluate(facts, single).field("form-4547", "0.line.1a_child_first_name_col_a"),
    ).toMatchObject({ ok: false, unsupported: true });
  });
});

describe("Part II reads the dependent fact", () => {
  it("a child born in 2024 gets the account and no pilot contribution", () => {
    const facts = withFact(taimFacts, "dependents", makeDependentFactKey(NELL_SLUG), {
      ...NELL,
      dob: "11/30/2024",
    });
    const run = evaluate(facts);
    expect(run.value("form-4547", "0.line.6_authorized_to_open_account_col_a")).toBeUndefined();
    expect(run.value("form-4547", "0.line.7_pilot_program_contribution_col_a")).toBe(false);
    expect(run.info.missingInputs?.["form-4547"]).toEqual([NELL_KEY]);
  });

  it("the Part I foreign address boxes are blank for a U.S. address and a gap without a state", () => {
    const blank = evaluate(taimFacts).field("form-4547", "0.header.parent_foreign_country");
    expect(blank).toMatchObject({ ok: false });
    expect(blank).not.toMatchObject({ unsupported: true });
    const run = evaluate(without(taimFacts, "identity.address.state"));
    expect(run.field("form-4547", "0.header.parent_foreign_country")).toMatchObject({
      ok: false,
      unsupported: true,
    });
  });
});
