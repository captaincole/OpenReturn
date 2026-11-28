/*
 * FTB 3596 on a whole return: who files, what it asks, the lines the return
 * settles (line 8's N/A, lines 9b and 9c with no child) and "no facts,
 * nothing changes". The synthetic faolain scenario is the base: a paid
 * preparer claims the California EITC for a head of household with a
 * daughter and a braiding business.
 */

import { describe, expect, it } from "vitest";
import {
  CA_EITC_DUE_DILIGENCE_KEYS,
  type CaEitcDueDiligenceFactValue,
  type CaEitcPreparerFactValue,
} from "../../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../../src/index.js";
import { decisionRow } from "../../../../helpers/fixtureBuilders.js";
import { faolainScenario as base } from "../../../../scenarios/synthetic/faolain/index.js";

const { preparer: PREPARER_KEY, answers: ANSWERS_KEY } = CA_EITC_DUE_DILIGENCE_KEYS;
const STATED = (key: string) => base.facts.find((fact) => fact.key === key)?.value;
const PREPARER = STATED(PREPARER_KEY) as CaEitcPreparerFactValue;
const ANSWERS = STATED(ANSWERS_KEY) as CaEitcDueDiligenceFactValue;

const row = (key: string, value: unknown): TaxFactRow => ({
  id: `f-${key}`,
  userId: base.userId,
  taxYear: base.taxYear,
  category: "other",
  key,
  value,
  sourceNote: "test",
  createdAt: "2026-11-28T00:00:00Z",
});

const decision = (key: string, value: unknown): AIDecisionRow =>
  decisionRow({ userId: base.userId, taxYear: base.taxYear, key, decision: value, rationale: "t" });

const withDecision = (key: string, value: unknown) => [
  ...base.decisions.filter((each) => each.decisionKey !== key),
  decision(key, value),
];

/* The base facts with some replaced; null leaves a key unstated. */
function withFacts(changes: Record<string, unknown>, facts = base.facts): TaxFactRow[] {
  const kept = facts.filter((fact) => !(fact.key in changes));
  const added = Object.entries(changes)
    .filter(([, value]) => value !== null)
    .map(([key, value]) => row(key, value));
  return [...kept, ...added];
}

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "form-3596-test", taxYear: base.taxYear },
    facts,
    decisions,
    authEmail: null,
  });
  const files = (formId: string) => {
    const form = result.forms.get(formId);
    return form?.mustFile.ok ? form.mustFile.value : undefined;
  };
  const value = (id: string) => {
    const found = result.forms.get("form-3596")?.fields.find((each) => each.fieldId === id);
    return found?.result.ok ? found.result.value : undefined;
  };
  const line = (id: string) => value(`form-3596.${id}`);
  const missing = result.forms.get("form-3596")?.missingInputs ?? [];
  const valuesOf = (skip: string) =>
    [...result.forms]
      .filter(([formId]) => formId !== skip)
      .map(([formId, form]) => [
        formId,
        form.mustFile.ok && form.mustFile.value,
        form.fields.map((field) => [field.fieldId, JSON.stringify(field.result)]),
      ]);
  return { files, line, missing, valuesOf };
}

describe("FTB 3596 who files (ca-3596-inst-2025::sec::purpose::b01)", () => {
  it("files for a paid preparer's return that claims the California EITC", () => {
    const { files, missing, line } = evaluate(base.facts);
    expect(files("form-3596")).toBe(true);
    expect(missing).toEqual([]);
    expect(line("0.header.taxpayer_name")).toBe("Faolain Dorvane");
    expect(line("0.header.taxpayer_ssn")).toBe("400000596");
  });

  it("files no FTB 3596 for a self-prepared return, and nothing else changes", () => {
    const self = evaluate(withFacts({ [PREPARER_KEY]: null, [ANSWERS_KEY]: null }));
    expect(self.files("form-3596")).toBe(false);
    expect(self.valuesOf("form-3596")).toEqual(evaluate(base.facts).valuesOf("form-3596"));
  });

  it("files no FTB 3596 when the return claims no EITC (FTB 3514 line 20 not above 0)", () => {
    const wages = { box1: 60000, box3: 60000, box5: 60000, box16: 60000 };
    const facts = base.facts.map((fact) =>
      fact.key.startsWith("employer.")
        ? { ...fact, value: { ...(fact.value as object), ...wages } }
        : fact,
    );
    const { files, missing } = evaluate(facts);
    expect(files("form-3596")).toBe(false);
    expect(missing).toEqual([]);
  });

  it("files no FTB 3596 without a California return", () => {
    const { files } = evaluate(base.facts, withDecision("decisions.scope.must_file_ca_540", false));
    expect(files("form-3596")).toBe(false);
  });

  it("follows the explicit decision", () => {
    const decided = evaluate(base.facts, withDecision("decisions.scope.must_file_3596", false));
    expect(decided.files("form-3596")).toBe(false);
  });
});

describe("FTB 3596 asks for the preparer's answers, never defaults them", () => {
  it("asks for line 1 while the preparer is not stated, and leaves it blank", () => {
    const { files, missing, line } = evaluate(withFacts({ [PREPARER_KEY]: null }));
    expect(files("form-3596")).toBe(true);
    expect(missing).toEqual([PREPARER_KEY]);
    expect(line("0.line.1a_preparer_name")).toBeUndefined();
    expect(line("0.line.2_completed_ftb_3514")).toBe("yes");
  });

  it("asks for the answers while they are not stated, and leaves every question blank", () => {
    const { missing, line } = evaluate(withFacts({ [ANSWERS_KEY]: null }));
    expect(missing).toEqual([ANSWERS_KEY]);
    expect(line("0.line.2_completed_ftb_3514")).toBeUndefined();
    expect(line("0.line.8_asked_self_employment_questions")).toBeUndefined();
    expect(line("1.line.10_certify_answers_true")).toBeUndefined();
  });

  it("asks again when one answer the return needs is missing", () => {
    const partial: Partial<CaEitcDueDiligenceFactValue> = { ...ANSWERS };
    delete partial.explainedTiebreakerRules;
    const { missing, line } = evaluate(withFacts({ [ANSWERS_KEY]: partial }));
    expect(missing).toEqual([ANSWERS_KEY]);
    expect(line("1.line.9c_explained_tiebreaker_rules")).toBeUndefined();
  });

  it("asks for the state of a CPA, but not of a CTEC registrant", () => {
    const cpa = { ...PREPARER, licenseType: "cpa", licenseState: undefined };
    expect(evaluate(withFacts({ [PREPARER_KEY]: cpa })).missing).toEqual([PREPARER_KEY]);
    const ctec = { ...PREPARER, licenseType: "ctec" };
    const stated = evaluate(withFacts({ [PREPARER_KEY]: ctec }));
    expect(stated.missing).toEqual([]);
    expect(stated.line("0.line.1c_preparer_license_type")).toBe("ctec");
    expect(stated.line("0.line.1c_preparer_license_state")).toBeUndefined();
    expect(stated.line("0.line.1c_preparer_license_type_other")).toBeUndefined();
  });
});

describe("FTB 3596 lines the return settles", () => {
  it("line 8 is N/A with no self-employment income (::line-8::b01)", () => {
    const business = base.facts.find((fact) => fact.key.startsWith("business."))?.key ?? "";
    const { files, line, missing } = evaluate(withFacts({ [business]: null }));
    expect(files("form-3596")).toBe(true);
    expect(missing).toEqual([]);
    expect(line("0.line.8_asked_self_employment_questions")).toBe("not_applicable");
  });

  it("lines 9b and 9c are skipped with no qualifying child (::line-9a::b01)", () => {
    const child = base.facts.find((fact) => fact.key.startsWith("dependent."))?.key ?? "";
    const { askedChildResidency: _, explainedTiebreakerRules: __, ...answers } = ANSWERS;
    const facts = withFacts({ [child]: null, [ANSWERS_KEY]: answers });
    const { files, line, missing } = evaluate(
      facts,
      withDecision("decisions.scope.filing_status", "single"),
    );
    expect(files("form-3596")).toBe(true);
    expect(missing).toEqual([]);
    expect(line("1.line.9a_eligible_for_children_claimed")).toBe("yes");
    expect(line("1.line.9b_asked_child_residency")).toBeUndefined();
    expect(line("1.line.9c_explained_tiebreaker_rules")).toBeUndefined();
  });

  it("line 9c takes N/A from the preparer (::line-9c::b01)", () => {
    const answers = { ...ANSWERS, explainedTiebreakerRules: "not_applicable" };
    const { line } = evaluate(withFacts({ [ANSWERS_KEY]: answers }));
    expect(line("1.line.9c_explained_tiebreaker_rules")).toBe("not_applicable");
  });

  it("lines 5a and 5b are blank when line 5 is No (face-part-i::b02)", () => {
    const answers = { ...ANSWERS, informationAppearedIncorrect: false };
    const { line, missing } = evaluate(withFacts({ [ANSWERS_KEY]: answers }));
    expect(missing).toEqual([]);
    expect(line("0.line.5_information_appeared_incorrect")).toBe("no");
    expect(line("0.line.5a_made_reasonable_inquiries")).toBeUndefined();
    expect(line("0.line.5b_documented_inquiries")).toBeUndefined();
  });
});
