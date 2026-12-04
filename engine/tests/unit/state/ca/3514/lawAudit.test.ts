/*
 * The law audit's FTB 3514 findings (docs/law-audit/forms/3514.md): Worksheet
 * 1 with Form 8814 (F1) and Form 4797 (F2), a partner's self-employment
 * earnings (F3), a child born and died in 2025 with no number (F5), and two
 * notes: each filer's SSN is asked, and a statutory employee's W-2 box 1 in
 * the zero-earned-income YCTC bound (its W-2 is a business, so the form files
 * all the same).
 */

import { describe, expect, it } from "vitest";
import {
  makeDependentFactKey,
  makePartnershipK1FactKey,
  type DependentFactValue,
} from "../../../../../src/facts/index.js";
import type { Form8814Totals } from "../../../../../src/federal/8814/filingInfo.js";
import { makeResolverInputs } from "../../../../../src/resolverInputs.js";
import { headerAndPartIBindings } from "../../../../../src/state/ca/3514/bindings.js";
import type { Form3514FilingInfo } from "../../../../../src/state/ca/3514/filingInfo.js";
import {
  businessIncome,
  investmentIncome,
  type Lines,
} from "../../../../../src/state/ca/3514/lines.js";
import { resolve3514Info } from "../../../../../src/state/ca/3514/resolveInfo.js";

const lines = (values: Record<string, number>) => values as unknown as Lines;
const files = (formId: string) => ({
  [formId]: { decisionKey: `decisions.scope.${formId}`, value: true, derivation: undefined },
});

type Fact = { key: string; category: string; value: unknown };
const fact = (key: string, category: string, value: unknown): Fact => ({ key, category, value });
const decision = (decisionKey: string, value: unknown) => ({ decisionKey, decision: value });
const DECISIONS = [
  decision("decisions.scope.filing_status", "single"),
  decision("decisions.scope.must_file_ca_540", true),
  decision("decisions.scope.ca_residency", "full_year"),
];
const IDENTITY = [
  fact("identity.dob", "identity", "04/04/1990"),
  fact("identity.ssn", "identity", "400-00-1234"),
];
const CHILD: DependentFactValue = {
  firstName: "Kai",
  lastName: "Doe",
  ssn: "400-00-5678",
  relationship: "Son",
  dob: "03/03/2018",
  monthsLivedWithYou: 12,
  livedInUs: true,
  usCitizenOrResident: true,
  fullTimeStudent: false,
  permanentlyDisabled: false,
};
const child = (value: Partial<DependentFactValue> = {}) =>
  fact(makeDependentFactKey("kai"), "dependents", { ...CHILD, ...value });
const resolve = (facts: Fact[]) =>
  resolve3514Info(makeResolverInputs({ facts: [...IDENTITY, ...facts], decisions: DECISIONS }));

describe("3514-F1: Worksheet 1 lines 2 and 4 take Form 8814", () => {
  it("$4,000 of own interest and $1,500 on Form 8814 line 12 give $5,500", () => {
    const totals = { kind: "figured", line1b: 0, line12: 1500 } as Form8814Totals;
    const info: Form3514FilingInfo = { form8814Totals: totals };
    expect(investmentIncome(lines({ "form-1040.line.2b": 4000 }), info)).toBe(5500);
  });

  it("adds line 1b, waits while a Form 8814 waits", () => {
    const totals = { kind: "figured", line1b: 300, line12: 0 } as Form8814Totals;
    expect(investmentIncome(lines({}), { form8814Totals: totals })).toBe(300);
    expect(investmentIncome(lines({}), { form8814Totals: { kind: "waits" } })).toBeUndefined();
  });
});

describe("3514-F2: Worksheet 1 line 6 takes the Form 4797 gain off line 7a", () => {
  it("a $6,000 Form 4797 gain on line 7a leaves line 7 at 0", () => {
    const info = {
      mustFile: files("form-4797"),
      form4797: { scheduleDGain: 6000 },
    } as unknown as Form3514FilingInfo;
    expect(investmentIncome(lines({ "form-1040.line.7a": 6000 }), info)).toBe(0);
    expect(investmentIncome(lines({ "form-1040.line.7a": 8000 }), info)).toBe(2000);
  });
});

describe("3514-F3: a partner's Schedule K-1 box 14 code A", () => {
  const k1 = fact(makePartnershipK1FactKey("oak"), "k1", {
    form: "1065",
    entityName: "Oak Partners",
    entityEin: "00-0000002",
    boxes: [{ box: "14", code: "A", amount: 7000 }],
  });

  it("line 18 adds the K-1's earnings, less the deductible part of SE tax", () => {
    const info: Form3514FilingInfo = {
      caEitcPartnerEarnings: 7000,
      mustFile: files("schedule-se"),
    };
    expect(businessIncome(lines({ "schedule-1.1.line.15": 495 }), info)).toBe(6505);
  });

  it("a partner with no other earned income and one child gets the form", () => {
    const info = resolve([k1, child()]);
    expect(info.caEitcPartnerEarnings).toBe(7000);
    expect(info.mustFile?.["form-3514"]?.value).toBe(true);
  });
});

describe("3514-F5: a child born and died in 2025 with no SSN or ITIN", () => {
  it("counts in the columns", () => {
    const died = child({ ssn: undefined, dob: "02/01/2025", dateOfDeath: "03/15/2025" });
    const info = resolve([fact("employer.acme", "wages", W2), died]);
    expect(info.caEitcChildren).toHaveLength(1);
  });

  it("a child with no number who did not die in 2025 still does not count", () => {
    const info = resolve([fact("employer.acme", "wages", W2), child({ ssn: undefined })]);
    expect(info.caEitcChildren).toHaveLength(0);
  });
});

const W2 = {
  employerName: "Acme",
  box1: 7000,
  box3: 7000,
  box5: 7000,
  box15: "CA",
  box16: 7000,
};

describe("notes: the filers' SSNs, and a statutory employee's W-2", () => {
  it("asks for the filer's SSN that Step 1 b waits for", () => {
    const facts = [fact("employer.acme", "wages", W2), child()];
    const noSsn = resolve3514Info(
      makeResolverInputs({ facts: [IDENTITY[0]!, ...facts], decisions: DECISIONS }),
    );
    expect(noSsn.missingInputs?.["form-3514"]).toContain("identity.ssn");
    expect(resolve(facts).missingInputs?.["form-3514"]).not.toContain("identity.ssn");
  });

  it("a statutory employee with $40,000 in box 1 and a young child gets the form: the W-2 is a business", () => {
    const statutory = {
      ...W2,
      box1: 40000,
      box15: "NV",
      box16: 0,
      box13: { statutoryEmployee: true },
    };
    const young = child({ dob: "03/03/2022" });
    const info = resolve([fact("employer.acme", "wages", statutory), young]);
    expect(info.mustFile?.["form-3514"]?.value).toBe(true);
  });
});

describe("the header on a joint California return of partners (as 3803-F5 and 3804-cr-F3)", () => {
  it("names both partners", () => {
    const info = {
      filingStatus: "single",
      californiaFilingStatus: "married_filing_jointly",
      taxpayerFirstName: "Ana",
      taxpayerLastName: "Doe",
      spouseFirstName: "Rae",
      spouseLastName: "Lin",
    } as unknown as Form3514FilingInfo;
    const name = headerAndPartIBindings["0.header.names_on_return"]!;
    expect(name({} as Parameters<typeof name>[0], info)).toBe("Ana Doe & Rae Lin");
  });
});
