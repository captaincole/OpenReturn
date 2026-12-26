/* A 2025 filer with one W-2 and the answers a Form 1040 and a Form 540 need, for tests of last year's return. */

import { makeW2FactKey, type AIDecisionRow, type TaxFactRow } from "../../src/facts/index.js";
import type { AnyFormField } from "../../src/types.js";

const USER_ID = "prior-year-test-user";
export const FILING = { id: "filing-2025", taxYear: 2025 };
const CREATED_AT = "2026-12-11T00:00:00Z";

export function makeFact(
  category: string,
  key: string,
  value: unknown,
  sourceNote = "test",
): TaxFactRow {
  return {
    id: `f-${key}`,
    userId: USER_ID,
    taxYear: 2025,
    category,
    key,
    value,
    sourceNote,
    createdAt: CREATED_AT,
  };
}

export function makeDecision(decisionKey: string, decision: unknown): AIDecisionRow {
  return {
    id: `d-${decisionKey}`,
    userId: USER_ID,
    taxYear: 2025,
    decisionKey,
    decision,
    rationale: "test",
    supportingFactKeys: [],
    confidence: "high",
    dissentingConsiderations: null,
    authorityCitations: null,
    sourceNote: "test",
    createdAt: CREATED_AT,
    verdict: null,
    verdictReason: null,
    verdictAt: null,
  };
}

export function base2025Facts(): TaxFactRow[] {
  return [
    makeFact("identity", "identity.name.first", "Xavier"),
    makeFact("identity", "identity.name.last", "Becerra"),
    makeFact("identity", "identity.ssn", "400-00-0301"),
    makeFact("identity", "identity.dob", "01/26/1958"),
    makeFact("identity", "identity.occupation", "Attorney"),
    makeFact("identity", "identity.phone", "9165550100"),
    makeFact("identity", "identity.address.street", "300 Capitol Mall"),
    makeFact("identity", "identity.address.city", "Sacramento"),
    makeFact("identity", "identity.address.state", "CA"),
    makeFact("identity", "identity.address.zip", "95814"),
    makeFact("identity", "identity.address.county", "Sacramento"),
    makeFact("identity", "identity.spouse.name.first", "Carolyn"),
    makeFact("identity", "identity.spouse.name.last", "Reyes"),
    makeFact("identity", "identity.spouse.ssn", "400-00-0302"),
    makeFact("identity", "identity.spouse.dob", "01/01/1959"),
    makeFact("identity", "identity.spouse.occupation", "Physician"),
    makeFact("health_coverage", "health_coverage.full_year_mec", true),
    makeFact("use_tax", "use_tax.owed_amount", 0),
    makeFact("wages", makeW2FactKey("employer"), {
      owner: "taxpayer",
      employerName: "Employer",
      employerEin: "99-0000301",
      box1: 200_000,
      box2: 35_000,
      box3: 176_100,
      box4: 10_918,
      box5: 200_000,
      box6: 2_900,
      box17: 15_000,
    }),
  ];
}

export function base2025Decisions(): AIDecisionRow[] {
  return [
    makeDecision("decisions.scope.filing_status", "married_filing_jointly"),
    makeDecision("decisions.scope.must_file_federal", true),
    makeDecision("decisions.scope.must_file_ca_540", true),
    makeDecision("decisions.scope.ca_residency", "full_year"),
    makeDecision("decisions.scope.mailing_same_as_principal_residence", true),
    makeDecision("decisions.scope.use_tax_zero_reason", "no_use_tax_owed"),
    makeDecision("decisions.itemize_vs_standard", "standard"),
    makeDecision("decisions.refund.refund_full_overpayment_federal", true),
    makeDecision("decisions.refund.refund_full_overpayment_ca", true),
  ];
}

export function fieldValue(fields: readonly AnyFormField[], fieldId: string): unknown {
  const field = fields.find((candidate) => candidate.fieldId === fieldId);
  return field?.result.ok ? field.result.value : undefined;
}
