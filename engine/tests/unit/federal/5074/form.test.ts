/*
 * Form 5074 on a whole return: who files, the AGI test, the gaps, and "no
 * facts, nothing changes". The synthetic bera scenario is the base.
 */

import { describe, expect, it } from "vitest";
import {
  GUAM_CNMI_ALLOCATION_KEY,
  makeTraditionalIraFactKey,
  makeW2FactKey,
  type GuamCnmiAllocationFactValue,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { AIDecisionRow, TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../src/index.js";
import { decisionRow } from "../../../helpers/fixtureBuilders.js";
import { beraDecisions } from "../../../scenarios/synthetic/bera/decisions.js";
import {
  BERA_TAX_YEAR,
  BERA_USER_ID,
  beraAllocation,
  beraFacts,
} from "../../../scenarios/synthetic/bera/facts.js";

const FORM = "form-5074";
const withoutAllocation = beraFacts.filter((fact) => fact.key !== GUAM_CNMI_ALLOCATION_KEY);
const UNSUPPORTED = { ok: false, unsupported: true };

const allocation = (value: unknown): TaxFactRow => ({
  id: "f-test-allocation",
  userId: BERA_USER_ID,
  taxYear: BERA_TAX_YEAR,
  category: "foreign",
  key: GUAM_CNMI_ALLOCATION_KEY,
  value,
  sourceNote: "test",
  createdAt: "2026-11-28T00:00:00Z",
});

const withAllocation = (value: Partial<GuamCnmiAllocationFactValue>) => [
  ...withoutAllocation,
  allocation({ ...beraAllocation, ...value }),
];

const decision = (key: string, value: unknown): AIDecisionRow =>
  decisionRow({
    userId: BERA_USER_ID,
    taxYear: BERA_TAX_YEAR,
    key,
    decision: value,
    rationale: "test",
  });

function evaluate(facts: TaxFactRow[], decisions: AIDecisionRow[] = beraDecisions) {
  const result = evaluateScenario({
    filing: { id: "form-5074-test", taxYear: BERA_TAX_YEAR },
    facts,
    decisions,
    authEmail: null,
  });
  const files = (formId: string) => {
    const form = result.forms.get(formId);
    return form?.mustFile.ok ? form.mustFile.value : undefined;
  };
  const field = (id: string) =>
    result.forms.get(FORM)?.fields.find((each) => each.fieldId === `${FORM}.${id}`)?.result;
  const value = (id: string) => {
    const found = field(id);
    return found?.ok ? found.value : undefined;
  };
  const missing = () => result.forms.get(FORM)?.missingInputs;
  const valuesOutside = () => {
    const out = new Map<string, unknown>();
    for (const [formId, form] of result.forms) {
      if (formId === FORM) continue;
      out.set(`${formId}.mustFile`, form.mustFile.ok && form.mustFile.value);
      for (const each of form.fields)
        out.set(each.fieldId, each.result.ok ? each.result.value : null);
    }
    return out;
  };
  return { files, field, value, missing, valuesOutside };
}

/* A smaller Spokane W-2, so the AGI is below $50,000. */
function lowerWages(box1: number): TaxFactRow[] {
  const key = makeW2FactKey("inland-waters-lab");
  return beraFacts.map((fact) =>
    fact.key === key
      ? { ...fact, value: { ...(fact.value as W2FactValue), box1, box3: box1, box5: box1 } }
      : fact,
  );
}

describe("Form 5074 who files", () => {
  it("files for a U.S. citizen with $5,000 or more from Guam or CNMI sources and AGI of $50,000 or more", () => {
    const run = evaluate(beraFacts);
    expect(run.files(FORM)).toBe(true);
    expect(run.missing()).toEqual([]);
  });

  it("does not file for a bona fide resident of Guam or the CNMI", () => {
    expect(evaluate(withAllocation({ bonaFideResidentAllYear: true })).files(FORM)).toBe(false);
  });

  it("does not file for a person who is not a U.S. citizen or resident alien", () => {
    expect(evaluate(withAllocation({ usCitizenOrResident: false })).files(FORM)).toBe(false);
  });

  it("the $5,000 test is made for each territory on its own (DECISION 5074-1)", () => {
    const run = evaluate(withAllocation({ guam: { wages: 4999 }, cnmi: { interest: 4999 } }));
    expect(run.files(FORM)).toBe(false);
    expect(evaluate(withAllocation({ guam: { wages: 5000 }, cnmi: undefined })).files(FORM)).toBe(
      true,
    );
  });

  it("leaves the return with AGI below $50,000", () => {
    const run = evaluate(lowerWages(6000));
    expect(run.files(FORM)).toBe(false);
  });

  it("an explicit decision files it whatever the AGI, and false keeps it off", () => {
    const filed = evaluate(lowerWages(6000), [
      ...beraDecisions,
      decision("decisions.scope.must_file_5074", true),
    ]);
    expect(filed.files(FORM)).toBe(true);
    expect(filed.value("0.line.1_wages_col_a")).toBe(16000);
    const off = evaluate(beraFacts, [
      ...beraDecisions,
      decision("decisions.scope.must_file_5074", false),
    ]);
    expect(off.files(FORM)).toBe(false);
  });

  it("a decision with no fact lists the fact", () => {
    const run = evaluate(withoutAllocation, [
      ...beraDecisions,
      decision("decisions.scope.must_file_5074", true),
    ]);
    expect(run.files(FORM)).toBe(true);
    expect(run.missing()).toEqual([GUAM_CNMI_ALLOCATION_KEY]);
    expect(run.value("0.line.1_wages_col_a")).toBeUndefined();
  });

  it("a fact without the residence answers files the form and is listed again", () => {
    const run = evaluate([...withoutAllocation, allocation({ guam: { wages: 16000 } })]);
    expect(run.files(FORM)).toBe(true);
    expect(run.missing()).toEqual([GUAM_CNMI_ALLOCATION_KEY]);
  });

  it("waits when residency holds, neither territory meets $5,000, and a net-income entry omits grossIncome", () => {
    for (const entry of [
      { business: { amount: 2000 }, selfEmploymentIncome: 2000 },
      { capitalGain: { amount: 1500 } },
      { otherGains: { amount: -500 } },
      { rentalAndPassThrough: { amount: 1000 } },
      { farm: { amount: -1000 }, selfEmploymentIncome: -1000 },
    ]) {
      const run = evaluate(withAllocation({ guam: entry, cnmi: undefined }));
      expect(run.files(FORM)).toBe(true);
      expect(run.missing()).toEqual([GUAM_CNMI_ALLOCATION_KEY]);
      expect(run.value("0.line.6_business_income_col_a")).toBeUndefined();
      expect(run.value("0.line.7_capital_gain_col_a")).toBeUndefined();
      expect(run.value("0.line.8_other_gains_col_a")).toBeUndefined();
      expect(run.value("0.line.11_rental_royalties_col_a")).toBeUndefined();
      expect(run.value("0.line.12_farm_income_col_a")).toBeUndefined();
    }
  });

  it("an explicit must_file_5074 decision overrides waiting for omitted grossIncome", () => {
    const facts = withAllocation({
      guam: { business: { amount: 2000 }, selfEmploymentIncome: 2000 },
      cnmi: undefined,
    });
    const filed = evaluate(facts, [
      ...beraDecisions,
      decision("decisions.scope.must_file_5074", true),
    ]);
    expect(filed.files(FORM)).toBe(true);
    expect(filed.missing()).toEqual([]);
    expect(filed.value("0.line.6_business_income_col_a")).toBe(2000);

    const off = evaluate(facts, [
      ...beraDecisions,
      decision("decisions.scope.must_file_5074", false),
    ]);
    expect(off.files(FORM)).toBe(false);
    expect(off.missing()).toEqual([]);
  });

  it("does not wait for omitted grossIncome when residency excludes filing or the other territory meets $5,000", () => {
    const bonaFide = evaluate(
      withAllocation({
        bonaFideResidentAllYear: true,
        guam: { business: { amount: 2000 }, selfEmploymentIncome: 2000 },
        cnmi: undefined,
      }),
    );
    expect(bonaFide.files(FORM)).toBe(false);
    expect(bonaFide.missing()).toEqual([]);

    const otherMeets = evaluate(
      withAllocation({
        guam: { wages: 5000 },
        cnmi: { capitalGain: { amount: 1000 } },
      }),
    );
    expect(otherMeets.files(FORM)).toBe(true);
    expect(otherMeets.missing()).toEqual([]);
    expect(otherMeets.value("0.line.1_wages_col_a")).toBe(5000);
    expect(otherMeets.value("0.line.7_capital_gain_col_b")).toBe(1000);

    const underThreshold = evaluate(
      withAllocation({
        guam: { business: { amount: 2000, grossIncome: 4999 }, selfEmploymentIncome: 2000 },
        cnmi: undefined,
      }),
    );
    expect(underThreshold.files(FORM)).toBe(false);
    expect(underThreshold.missing()).toEqual([]);
  });
});

describe("Form 5074 no facts, nothing changes", () => {
  it("every other form's value is the same with and without the fact", () => {
    const base = evaluate(beraFacts).valuesOutside();
    const without = evaluate(withoutAllocation);
    expect(without.files(FORM)).toBe(false);
    expect(without.valuesOutside()).toEqual(base);
  });
});

describe("Form 5074 waits and gaps", () => {
  it("a CNMI business with no self-employment income waits on lines 21 to 23, 29 and 30", () => {
    const cnmi = { ...beraAllocation.cnmi, selfEmploymentIncome: undefined };
    const run = evaluate(withAllocation({ cnmi }));
    expect(run.missing()).toEqual([GUAM_CNMI_ALLOCATION_KEY]);
    expect(run.value("0.line.21_se_tax_deduction_col_b")).toBeUndefined();
    expect(run.value("0.line.29_total_adjustments_col_b")).toBeUndefined();
    expect(run.value("0.line.30_adjusted_gross_income_col_b")).toBeUndefined();
    expect(run.value("0.line.16_total_income_col_b")).toBe(11360);
  });

  it("territory wages more than Form 1040 line 1z are a gap, and line 16 with them", () => {
    const guam = { ...beraAllocation.guam, wages: 40000 };
    const run = evaluate(withAllocation({ guam }));
    expect(run.field("0.line.1_wages_col_a")).toMatchObject(UNSUPPORTED);
    expect(run.field("0.line.16_total_income_col_a")).toMatchObject(UNSUPPORTED);
    expect(run.field("0.line.30_adjusted_gross_income_col_a")).toMatchObject(UNSUPPORTED);
  });

  it("self-employment income more than Schedule SE line 3 is a gap on lines 21 to 23", () => {
    const cnmi = { ...beraAllocation.cnmi, selfEmploymentIncome: 27000 };
    const run = evaluate(withAllocation({ cnmi }));
    expect(run.field("0.line.21_se_tax_deduction_col_b")).toMatchObject(UNSUPPORTED);
    expect(run.field("0.line.29_total_adjustments_col_b")).toMatchObject(UNSUPPORTED);
  });

  it("two interest amounts that round up stand against Form 1040 line 2b", () => {
    // 640.50 + 210.50 = 851 on line 2b; the columns round to 641 and 211.
    const cents = new Map([
      ["bank-of-hagatna", 640.5],
      ["saipan-savings", 210.5],
    ]);
    const facts = withAllocation({
      guam: { ...beraAllocation.guam, interest: 640.5 },
      cnmi: { ...beraAllocation.cnmi, interest: 210.5 },
    }).map((fact) => {
      const payer = [...cents.keys()].find((slug) => fact.key.endsWith(slug));
      if (payer === undefined) return fact;
      return { ...fact, value: { ...(fact.value as object), box1: cents.get(payer) } };
    });
    const run = evaluate(facts);
    expect(run.value("0.line.2_taxable_interest_col_a")).toBe(641);
    expect(run.value("0.line.2_taxable_interest_col_b")).toBe(211);
    expect(run.value("0.line.16_total_income_col_a")).toBe(23721);
    expect(run.value("0.line.30_adjusted_gross_income_col_b")).toBe(7963);
  });

  it("a stated adjustment with no amount on its Schedule 1 line is a gap", () => {
    const guam = { ...beraAllocation.guam, educatorExpenses: 300 };
    const run = evaluate(withAllocation({ guam }));
    expect(run.field("0.line.17_educator_expenses_col_a")).toMatchObject(UNSUPPORTED);
  });

  it("taxable refunds on line 4 more than Schedule 1 line 1 are a gap", () => {
    const guam = { ...beraAllocation.guam, taxableRefunds: 500 };
    const run = evaluate(withAllocation({ guam }));
    expect(run.field("0.line.4_taxable_refunds_col_a")).toMatchObject(UNSUPPORTED);
    expect(run.field("0.line.16_total_income_col_a")).toMatchObject(UNSUPPORTED);
    expect(run.field("0.line.30_adjusted_gross_income_col_a")).toMatchObject(UNSUPPORTED);
  });

  it("spouse-only traditional IRA contributions on a joint return make line 25 a gap", () => {
    const taxpayerIraKey = makeTraditionalIraFactKey("taxpayer");
    const spouseIraFact: TaxFactRow = {
      id: "f-spouse-ira",
      userId: BERA_USER_ID,
      taxYear: BERA_TAX_YEAR,
      category: "retirement",
      key: makeTraditionalIraFactKey("spouse"),
      value: { contributions: 7000 },
      sourceNote: "test",
      createdAt: "2026-11-28T00:00:00Z",
    };
    const facts = [...beraFacts.filter((fact) => fact.key !== taxpayerIraKey), spouseIraFact];
    const jointDecisions = beraDecisions.map((row) =>
      row.decisionKey === "decisions.scope.filing_status"
        ? { ...row, decision: "married_filing_jointly" }
        : row,
    );
    const run = evaluate(facts, jointDecisions);
    expect(run.field("0.line.25_ira_deduction_col_a")).toMatchObject(UNSUPPORTED);
    expect(run.field("0.line.29_total_adjustments_col_a")).toMatchObject(UNSUPPORTED);
    expect(run.field("0.line.30_adjusted_gross_income_col_a")).toMatchObject(UNSUPPORTED);

    // On a single return, a spouse IRA fact does not apply and line 25 stays blank.
    const singleRun = evaluate(facts, beraDecisions);
    expect(singleRun.value("0.line.25_ira_deduction_col_a")).toBeUndefined();
  });
});
