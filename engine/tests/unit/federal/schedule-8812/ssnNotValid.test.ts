/*
 * The child tax credit and the credit for other dependents with an SSN that is
 * not valid for employment or was issued after the due date
 * (facts/kinds/workValidSsn.ts, facts-2). "If you didn't have an SSN that is
 * valid for employment and issued before the due date of your 2025 return
 * (including extensions), you can't claim the child tax credit ... To claim
 * the credit on a joint return, you or your spouse must have an SSN that is
 * valid for employment" (irs-1040-inst-2025::sec::definitions-and-special-rules::b14);
 * "If your qualifying child does not have a valid SSN, but has another type of
 * taxpayer identification number ..., you may be able to claim the ODC"
 * (irs-1040s8-inst-2025::sec::taxpayer-identification-number::b01); section
 * 24(h)(4)(C) treats such a child as an other dependent.
 */

import { describe, expect, it } from "vitest";
import {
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
const FORM = "schedule-8812";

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
  fact("identity", "identity.dob", "05/01/1985"),
  fact("identity", "identity.home_address_line1", "100 Main St"),
  fact("identity", "identity.home_address_city", "Austin"),
  fact("identity", "identity.home_address_state", "TX"),
  fact("identity", "identity.home_address_zip", "78701"),
];

const spouse: TaxFactRow[] = [
  fact("identity", SPOUSE_KEYS.firstName, "Jordan"),
  fact("identity", SPOUSE_KEYS.lastName, "Rivera"),
  fact("identity", SPOUSE_KEYS.ssn, "400-00-0002"),
  fact("identity", SPOUSE_KEYS.dob, "06/01/1986"),
  fact("identity", SPOUSE_KEYS.occupation, "Teacher"),
];

const child = (slug: string, overrides: Partial<DependentFactValue> = {}): TaxFactRow =>
  fact("dependents", makeDependentFactKey(slug), {
    firstName: slug,
    lastName: "Rivera",
    ssn: "400-00-0011",
    relationship: "Daughter",
    dob: "03/15/2016",
    monthsLivedWithYou: 12,
    livedInUs: true,
    usCitizenOrResident: true,
    fullTimeStudent: false,
    permanentlyDisabled: false,
    ...overrides,
  } satisfies DependentFactValue);

const wages = fact("wages", makeW2FactKey("acme"), {
  employerName: "Acme Corp",
  box1: 90_000,
  box2: 9_000,
  box3: 90_000,
  box5: 90_000,
});

const notValid = (person: keyof typeof FILER_SSN_NOT_VALID_KEYS) =>
  fact("identity", FILER_SSN_NOT_VALID_KEYS[person], true);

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

/* Schedule 8812 lines 4, 6 and 8: children for the child tax credit, other dependents, the credit. */
function credits(facts: TaxFactRow[], status = "single") {
  const result = evaluateScenario({
    filing: { id: "ctc-ssn-not-valid", taxYear: 2025 },
    facts,
    decisions: decisions(status),
    authEmail: null,
  });
  const value = (id: string) => {
    const found = result.forms
      .get(FORM)
      ?.fields.find((each) => each.fieldId === `${FORM}.${id}`)?.result;
    return found?.ok ? found.value : undefined;
  };
  return {
    children: value("0.line.4_qualifying_children_under_17"),
    others: value("0.line.6_other_dependents"),
    total: value("0.line.8_total_credit_before_limit"),
  };
}

const twoChildren = [wages, child("Mia"), child("Leo", { ssn: "400-00-0012" })];
const joint = [...identity, ...spouse, ...twoChildren];

describe("the child tax credit and an SSN not valid for employment", () => {
  it("with no answer, every SSN counts: two children, $4,400", () => {
    expect(credits([...identity, ...twoChildren])).toEqual({
      children: 2,
      others: 0,
      total: 4_400,
    });
  });

  it("the taxpayer's SSN not valid: each child earns the credit for other dependents, $1,000", () => {
    expect(credits([...identity, ...twoChildren, notValid("taxpayer")])).toEqual({
      children: 0,
      others: 2,
      total: 1_000,
    });
  });

  it("on a joint return one valid SSN is enough; both not valid gives the other credit", () => {
    const married = "married_filing_jointly";
    expect(credits([...joint, notValid("taxpayer")], married).total).toBe(4_400);
    expect(credits([...joint, notValid("spouse")], married).total).toBe(4_400);
    expect(credits([...joint, notValid("taxpayer"), notValid("spouse")], married)).toEqual({
      children: 0,
      others: 2,
      total: 1_000,
    });
  });

  it("one child of two with an SSN not valid: $2,200 for one, $500 for the other", () => {
    const facts = [
      ...identity,
      wages,
      child("Mia"),
      child("Leo", { ssn: "400-00-0012", ssnNotValidForEmployment: true }),
    ];
    expect(credits(facts)).toEqual({ children: 1, others: 1, total: 2_700 });
  });
});
