/*
 * The earned income credit with an SSN that is not valid for employment or was
 * issued after the due date (facts/kinds/workValidSsn.ts, facts-2). Findings
 * schedule-eic-F31 and schedule-1-a-F4. "If you didn't have an SSN issued on or
 * before the due date of your 2025 return (including extensions), you can't
 * claim the EIC ... If a child didn't have an SSN issued on or before the due
 * date ..., you can't count that child as a qualifying child in figuring the
 * amount of the EIC" (irs-1040-inst-2025::sec::definitions-and-special-rules-2::b12).
 */

import { describe, expect, it } from "vitest";
import {
  EIC_KEYS,
  FILER_SSN_NOT_VALID_KEYS,
  makeDependentFactKey,
  makeW2FactKey,
  SPOUSE_KEYS,
  type DependentFactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../src/index.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { tcbUs002Scenario as base } from "../../../scenarios/tcb-us-002/index.js";

const template = base.facts[0]!;

const fact = (category: string, key: string, value: unknown): TaxFactRow => ({
  ...template,
  id: `f-${key}`,
  category,
  key,
  value,
});

const identity: TaxFactRow[] = [
  fact("identity", "identity.first_name", "Alex"),
  fact("identity", "identity.last_name", "Rivera"),
  fact("identity", "identity.ssn", "400-00-0001"),
  fact("identity", "identity.dob", "05/01/1990"),
  fact("identity", "identity.home_address_line1", "100 Main St"),
  fact("identity", "identity.home_address_city", "Austin"),
  fact("identity", "identity.home_address_state", "TX"),
  fact("identity", "identity.home_address_zip", "78701"),
];

const spouse: TaxFactRow[] = [
  fact("identity", SPOUSE_KEYS.firstName, "Jordan"),
  fact("identity", SPOUSE_KEYS.lastName, "Rivera"),
  fact("identity", SPOUSE_KEYS.ssn, "400-00-0002"),
  fact("identity", SPOUSE_KEYS.dob, "06/01/1991"),
  fact("identity", SPOUSE_KEYS.occupation, "Teacher"),
];

const eicAnswers: TaxFactRow[] = [
  fact("other", EIC_KEYS.nonresidentAlien, false),
  fact("other", EIC_KEYS.qualifyingChildOfAnother, false),
  fact("other", EIC_KEYS.mainHomeInUs, true),
  fact("other", EIC_KEYS.claimableAsDependent, false),
  fact("other", EIC_KEYS.deniedInEarlierYear, false),
  fact("other", EIC_KEYS.barredByIrs, false),
];

const child = (slug: string, overrides: Partial<DependentFactValue> = {}): TaxFactRow =>
  fact("dependents", makeDependentFactKey(slug), {
    firstName: slug,
    lastName: "Rivera",
    ssn: "400-00-0011",
    relationship: "Son",
    dob: "03/15/2018",
    monthsLivedWithYou: 12,
    livedInUs: true,
    usCitizenOrResident: true,
    fullTimeStudent: false,
    permanentlyDisabled: false,
    ...overrides,
  } satisfies DependentFactValue);

const wages = (box1: number): TaxFactRow =>
  fact("wages", makeW2FactKey("acme"), {
    employerName: "Acme Corp",
    box1,
    box2: 0,
    box3: box1,
    box5: box1,
  });

function decisions(status: string): AIDecisionRow[] {
  const rows: Array<[string, unknown]> = [
    ["decisions.scope.must_file_federal", true],
    ["decisions.scope.filing_status", status],
    ["decisions.scope.has_digital_assets", false],
    ["decisions.itemize_vs_standard", "standard"],
    ["decisions.scope.must_file_ca_540", false],
    ["decisions.scope.ca_residency", "non_resident"],
    ["decisions.refund.refund_full_overpayment_federal", true],
  ];
  return rows.map(([key, decision]) =>
    decisionRow({ userId: base.userId, taxYear: 2025, key, decision, rationale: "ssn-not-valid" }),
  );
}

function run(facts: TaxFactRow[], status = "single") {
  const result = evaluateScenario({
    filing: { id: "eic-ssn-not-valid", taxYear: 2025 },
    facts,
    decisions: decisions(status),
    authEmail: null,
  });
  const value = (formId: string, id: string) => {
    const found = result.forms
      .get(formId)
      ?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
    return found?.ok ? found.value : undefined;
  };
  return {
    line27a: value("form-1040", "line.27a"),
    line27c: value("form-1040", "line.27c_no_eic_claim"),
    eic: (id: string) => value("schedule-eic", id),
  };
}

const single = (...extra: TaxFactRow[]) => [...identity, ...eicAnswers, ...extra];

describe("the EIC and an SSN not valid for employment", () => {
  it("with no answer, the SSN counts: one child at $18,000 is $4,328", () => {
    expect(run(single(wages(18_000), child("Sam"))).line27a).toBe(4_328);
  });

  it("the taxpayer's SSN not valid: no credit, and line 27c is checked", () => {
    const outcome = run(
      single(
        wages(18_000),
        child("Sam"),
        fact("identity", FILER_SSN_NOT_VALID_KEYS.taxpayer, true),
      ),
    );
    expect(outcome.line27a).toBeUndefined();
    expect(outcome.line27c).toBe(true);
  });

  it("the spouse's SSN not valid on a joint return: no credit, and line 27c is checked", () => {
    const facts = [
      ...identity,
      ...spouse,
      ...eicAnswers,
      wages(18_000),
      child("Sam"),
      fact("identity", FILER_SSN_NOT_VALID_KEYS.spouse, true),
    ];
    const outcome = run(facts, "married_filing_jointly");
    expect(outcome.line27a).toBeUndefined();
    expect(outcome.line27c).toBe(true);
    const valid = run(facts.slice(0, -1), "married_filing_jointly");
    expect(valid.line27a).toBe(4_328);
  });

  it("one child of two with an SSN not valid: the one-child credit, $4,328, not $7,152", () => {
    const outcome = run(
      single(
        wages(18_000),
        child("Sam"),
        child("Ana", { ssn: "400-00-0012", ssnNotValidForEmployment: true }),
      ),
    );
    expect(outcome.line27a).toBe(4_328);
    expect(outcome.eic("0.line.1_name_child_1")).toBe("Sam Rivera");
    expect(outcome.eic("0.line.1_name_child_2")).toBeUndefined();
    const both = run(single(wages(18_000), child("Sam"), child("Ana", { ssn: "400-00-0012" })));
    expect(both.line27a).toBe(7_152);
  });

  it("the only child's SSN not valid: the self-only EIC, $649 at $9,000, with the SSN on line 2", () => {
    const outcome = run(single(wages(9_000), child("Sam", { ssnNotValidForEmployment: true })));
    expect(outcome.line27a).toBe(649);
    expect(outcome.eic("0.line.1_name_child_1")).toBe("Sam Rivera");
    // "If Child 1 has ... an SSN that is not considered a valid SSN ..., enter it on line 2."
    expect(outcome.eic("0.line.2_ssn_child_1")).toBe("400000011");
  });
});
