/*
 * FTB 3504 law audit findings (docs/law-audit/fixes/3504.md), using the
 * synthetic zarine scenario as the base.
 */

import { describe, expect, it } from "vitest";
import {
  CA_TRIBAL_MEMBER_CATEGORY,
  CA_TRIBAL_MEMBER_KEYS,
  RETURN_HEADER_KEYS,
  type CaTribalMemberFactValue,
  type PrincipalResidenceFactValue,
} from "../../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../../src/facts/rows.js";
import { evaluateScenario, pendingInputs } from "../../../../../src/index.js";
import { makeResolverInputs } from "../../../../../src/resolverInputs.js";
import { resolve3504Info } from "../../../../../src/state/ca/3504/resolveInfo.js";
import { SCHEDULE_CA_BINDINGS } from "../../../../../src/state/ca/schedule-ca/bindings.js";
import { decisionRow } from "../../../../helpers/fixtureBuilders.js";
import { zarineScenario as base } from "../../../../scenarios/synthetic/zarine/index.js";

const KEY = CA_TRIBAL_MEMBER_KEYS.taxpayer;
const template = base.facts.find((fact) => fact.key === KEY)!;
const baseValue = template.value as CaTribalMemberFactValue;
const otherFacts = base.facts.filter((fact) => fact.key !== KEY);

const member = (value: Partial<CaTribalMemberFactValue> = {}): TaxFactRow => ({
  ...template,
  value: { ...baseValue, ...value },
});

const factRow = (category: string, key: string, value: unknown): TaxFactRow => ({
  ...template,
  id: `f-${key}`,
  category,
  key,
  value,
});

const replaceFact = (facts: TaxFactRow[], key: string, value: unknown): TaxFactRow[] =>
  facts.map((fact) => (fact.key === key ? { ...fact, value } : fact));

const decision = (key: string, value: unknown): AIDecisionRow =>
  decisionRow({ userId: base.userId, taxYear: base.taxYear, key, decision: value, rationale: "t" });

function decisionsWith(overrides: Record<string, unknown>): AIDecisionRow[] {
  const filtered = base.decisions.filter((row) => !(row.decisionKey in overrides));
  return [...filtered, ...Object.entries(overrides).map(([key, value]) => decision(key, value))];
}

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = base.decisions) {
  const result = evaluateScenario({
    filing: { id: "form-3504-law-audit", taxYear: base.taxYear },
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
  return { files, field, value, pending: pendingInputs(result) };
}

const CA_1A = "0.line.1a_subtractions";
const CA_1Z = "0.line.1z_subtractions";
const CA_8Z = "1.line.b8z_subtractions";
const CA_10 = "2.line.b10_subtractions";
const CA_27 = "3.line.c27_subtractions";
const LINE_14 = "line.14_ca_adjustments_subtractions";
const UNSUPPORTED = { ok: false, unsupported: true };

describe("3504-F1: California Indian country residence required for exemption", () => {
  it("gives $0 exemption and prints no Line 4 rows when residences is explicitly []", () => {
    const facts = [...otherFacts, member({ residences: [] })];
    const run = evaluate(facts);
    expect(run.files("form-3504")).toBe(true);
    expect(run.value("form-3504", "0.line.4_row1_exempt_amount_col_d")).toBeUndefined();
    expect(run.value("form-3504", "0.line.4_row2_exempt_amount_col_d")).toBeUndefined();
    expect(run.value("form-3504", "0.line.4_row3_exempt_amount_col_d")).toBeUndefined();
    expect(run.field("schedule-ca", CA_1A)).toMatchObject(UNSUPPORTED);
    expect(run.value("form-540", LINE_14)).toBe(0);
    expect(run.pending.pendingFacts).toContain(KEY);
  });

  it("excludes an off-reservation spouse's rows on a joint return while preserving missingInputs", () => {
    const info = resolve3504Info(
      makeResolverInputs({
        facts: [
          { key: KEY, value: baseValue, category: CA_TRIBAL_MEMBER_CATEGORY },
          {
            key: CA_TRIBAL_MEMBER_KEYS.spouse,
            value: { ...baseValue, residences: [] },
            category: CA_TRIBAL_MEMBER_CATEGORY,
          },
        ],
        decisions: [
          { decisionKey: "decisions.scope.filing_status", decision: "married_filing_jointly" },
        ],
      }),
    );
    expect(info.missingInputs?.["form-3504"]).toEqual([CA_TRIBAL_MEMBER_KEYS.spouse]);
    expect(info.form3504Copies?.[1]?.rows).toEqual([]);
    expect(info.tribalExemptIncome).toEqual({
      kind: "figured",
      amounts: { line1a: 51400, military: 0, line8z: 16000, line8zFederal: 16000, other: 0 },
    });
  });

  it("waits on Schedule CA and prints no Line 4 rows when residences is omitted", () => {
    const run = evaluate([...otherFacts, member({ residences: undefined })]);
    expect(run.value("form-3504", "0.line.4_row1_exempt_amount_col_d")).toBeUndefined();
    expect(run.pending.pendingFacts).toContain(KEY);
    for (const line of [CA_1A, CA_1Z, CA_8Z, CA_10]) {
      expect(run.field("schedule-ca", line)?.ok).toBe(false);
      expect(run.field("schedule-ca", line)).not.toMatchObject(UNSUPPORTED);
    }
  });

  it("waits on Schedule CA when any residence row is incomplete", () => {
    const incomplete = [
      { reservation: "Cedar Hollow Rancheria", from: "2025-02-15" },
    ] as unknown as CaTribalMemberFactValue["residences"];
    const run = evaluate([...otherFacts, member({ residences: incomplete })]);
    expect(run.value("form-3504", "0.line.4_row1_exempt_amount_col_d")).toBeUndefined();
    expect(run.pending.pendingFacts).toContain(KEY);
    for (const line of [CA_1A, CA_1Z, CA_8Z, CA_10]) {
      expect(run.field("schedule-ca", line)?.ok).toBe(false);
      expect(run.field("schedule-ca", line)).not.toMatchObject(UNSUPPORTED);
    }
  });

  it("waits on Schedule CA when a second residence row is incomplete", () => {
    const mixed = [
      baseValue.residences[0]!,
      { reservation: "Cedar Hollow Upper Tract", from: "2025-09-01" },
    ] as unknown as CaTribalMemberFactValue["residences"];
    const run = evaluate([...otherFacts, member({ residences: mixed })]);
    expect(run.pending.pendingFacts).toContain(KEY);
    expect(run.field("schedule-ca", CA_1A)?.ok).toBe(false);
    expect(run.field("schedule-ca", CA_1A)).not.toMatchObject(UNSUPPORTED);
  });
});

describe("3504-F2: omitted eligibility flags wait instead of figuring exemptions", () => {
  it("waits and prints no Line 4 rows when federallyRecognizedCaliforniaTribe is omitted", () => {
    const run = evaluate([
      ...otherFacts,
      member({ federallyRecognizedCaliforniaTribe: undefined }),
    ]);
    expect(run.files("form-3504")).toBe(true);
    expect(run.pending.pendingFacts).toContain(KEY);
    expect(run.value("form-3504", "0.line.4_row1_exempt_amount_col_d")).toBeUndefined();
    for (const line of [CA_1A, CA_1Z, CA_8Z, CA_10, CA_27]) {
      expect(run.field("schedule-ca", line)?.ok).toBe(false);
      expect(run.field("schedule-ca", line)).not.toMatchObject(UNSUPPORTED);
    }
  });

  it("waits on Schedule CA instead of assuming $0 per capita when residesInOwnTribesIndianCountry is omitted", () => {
    const run = evaluate([...otherFacts, member({ residesInOwnTribesIndianCountry: undefined })]);
    expect(run.files("form-3504")).toBe(true);
    expect(run.pending.pendingFacts).toContain(KEY);
    expect(run.value("form-3504", "0.line.4_row3_exempt_amount_col_d")).toBeUndefined();
    for (const line of [CA_1A, CA_1Z, CA_8Z, CA_10]) {
      expect(run.field("schedule-ca", line)?.ok).toBe(false);
      expect(run.field("schedule-ca", line)).not.toMatchObject(UNSUPPORTED);
    }
  });

  it("returns undefined from Schedule CA line 10 column B while tribalExemptIncome waits, even with other subtractions", () => {
    const line10 = SCHEDULE_CA_BINDINGS[CA_10] as (f: never, i: never) => unknown;
    const form = { "0.line.b7_subtractions": 1200 } as never;
    const info = {
      mustFile: { "form-3504": { decisionKey: "k", value: true } },
      tribalExemptIncome: { kind: "waits" },
    } as never;
    expect(line10(form, info)).toBeUndefined();
  });
});

describe("3504-F3: physical address uses principalResidence and rejects PO boxes", () => {
  const principal: PrincipalResidenceFactValue = {
    street: "42 Oak Ridge Rd",
    apt: "Unit B",
    city: "Upper Lake",
    state: "CA",
    zip: "95485",
  };

  it("prints principalResidence on physical_* while keeping mailing_* on identity.address.*", () => {
    const facts = [
      ...replaceFact(base.facts, "identity.address.street", "PO Box 42"),
      factRow("identity", RETURN_HEADER_KEYS.principalResidence, principal),
    ];
    const run = evaluate(
      facts,
      decisionsWith({ "decisions.scope.mailing_same_as_principal_residence": false }),
    );
    expect(run.value("form-3504", "0.header.mailing_address")).toBe("PO Box 42");
    expect(run.value("form-3504", "0.header.physical_address")).toBe("42 Oak Ridge Rd Unit B");
    expect(run.value("form-3504", "0.header.physical_city")).toBe("Upper Lake");
    expect(run.value("form-3504", "0.header.physical_state")).toBe("CA");
    expect(run.value("form-3504", "0.header.physical_zip")).toBe("95485");
    expect(run.pending.pendingFacts).not.toContain(RETURN_HEADER_KEYS.principalResidence);
  });

  it("leaves physical_* blank and asks for principalResidence when mailing differs and principalResidence is absent", () => {
    const run = evaluate(
      base.facts,
      decisionsWith({ "decisions.scope.mailing_same_as_principal_residence": false }),
    );
    expect(run.value("form-3504", "0.header.mailing_address")).toBe("7 Sweetgrass Lane");
    expect(run.value("form-3504", "0.header.physical_address")).toBeUndefined();
    expect(run.value("form-3504", "0.header.physical_city")).toBeUndefined();
    expect(run.value("form-3504", "0.header.physical_state")).toBeUndefined();
    expect(run.value("form-3504", "0.header.physical_zip")).toBeUndefined();
    expect(run.pending.pendingFacts).toContain(RETURN_HEADER_KEYS.principalResidence);
  });

  it("returns unsupported on physical_address when mailing is the physical address and is a PO box", () => {
    for (const poBox of ["PO Box 123", "P.O. Box 456", "Post Office Box 789", "P. O. Box 12"]) {
      const run = evaluate(replaceFact(base.facts, "identity.address.street", poBox));
      expect(run.value("form-3504", "0.header.mailing_address")).toBe(poBox);
      expect(run.field("form-3504", "0.header.physical_address")).toMatchObject(UNSUPPORTED);
    }
  });

  it("returns unsupported on physical_address when principalResidence is a PO box", () => {
    const facts = [
      ...base.facts,
      factRow("identity", RETURN_HEADER_KEYS.principalResidence, {
        ...principal,
        street: "P.O. Box 99",
        apt: undefined,
      }),
    ];
    const run = evaluate(
      facts,
      decisionsWith({ "decisions.scope.mailing_same_as_principal_residence": false }),
    );
    expect(run.field("form-3504", "0.header.physical_address")).toMatchObject(UNSUPPORTED);
  });

  it("allows street names containing 'Post', 'Box', or 'Poplar'", () => {
    for (const street of ["100 Post Oak Rd", "200 Boxwood Ln", "300 Poplar Ave"]) {
      const run = evaluate(replaceFact(base.facts, "identity.address.street", street));
      expect(run.value("form-3504", "0.header.physical_address")).toBe(street);
    }
  });
});
