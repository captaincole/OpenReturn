/*
 * Law audit schedule-2-F1: a tax that a document shows (W-2 box 12 codes A, B,
 * M, N, K and Z, Form 1099-MISC box 15, Form 1099-NEC box 3) files Schedule 2
 * on its own, so it reaches Form 1040 lines 23 and 24. The base is alex: one
 * W-2 and nothing else that files Schedule 2.
 */

import { describe, expect, it } from "vitest";
import {
  ADDITIONAL_TAX_KEYS,
  makeNonemployeeCompensationFactKey,
  makeW2FactKey,
  type W2FactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario } from "../../../../src/index.js";
import { alexScenario as base } from "../../../scenarios/alex/index.js";

const W2_KEY = makeW2FactKey("brightside-logistics");
const w2Row = base.facts.find((fact) => fact.key === W2_KEY)!;
const w2 = w2Row.value as W2FactValue;

const withCodes = (box12: W2FactValue["box12"]): TaxFactRow[] =>
  base.facts.map((fact) => (fact.key === W2_KEY ? { ...fact, value: { ...w2, box12 } } : fact));
const row = (category: string, key: string, value: unknown): TaxFactRow => ({
  ...w2Row,
  id: `f-${key}`,
  category,
  key,
  value,
});

function evaluate(facts: TaxFactRow[]) {
  const result = evaluateScenario({
    filing: { id: "schedule-2-alone", taxYear: base.taxYear },
    facts,
    decisions: base.decisions,
    authEmail: null,
  });
  const form = (formId: string) => result.forms.get(formId);
  const value = (formId: string, id: string) => {
    const found = form(formId)?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
    return found?.ok ? found.value : undefined;
  };
  const files = (formId: string) => {
    const mustFile = form(formId)?.mustFile;
    return mustFile?.ok ? mustFile.value : undefined;
  };
  return { files, value };
}

const plain = evaluate(base.facts);
const line23 = (run: ReturnType<typeof evaluate>) => run.value("form-1040", "line.23");

describe("the base return files no Schedule 2", () => {
  it("alex has no other tax", () => {
    expect(plain.files("schedule-2")).toBe(false);
    expect(line23(plain)).toBeUndefined();
  });
});

describe("a document's tax alone files Schedule 2", () => {
  it("codes A ($300) and B ($70): line 13 is $370, and Form 1040 line 24 rises by $370", () => {
    const run = evaluate(
      withCodes([...(w2.box12 ?? []), { code: "A", amount: 300 }, { code: "B", amount: 70 }]),
    );
    expect(run.files("schedule-2")).toBe(true);
    expect(run.value("schedule-2", "0.line.13_uncollected_ss_medicare_rrta_tax_w2")).toBe(370);
    expect(line23(run)).toBe(370);
    expect(run.value("form-1040", "line.24")).toBe(
      (plain.value("form-1040", "line.24") as number) + 370,
    );
  });
  it("codes M and N count on line 13 too", () => {
    const run = evaluate(
      withCodes([
        { code: "M", amount: 40 },
        { code: "N", amount: 10 },
      ]),
    );
    expect(run.files("schedule-2")).toBe(true);
    expect(line23(run)).toBe(50);
  });
  it("code K ($10,000) is the tax on line 17k", () => {
    const run = evaluate(withCodes([{ code: "K", amount: 10_000 }]));
    expect(run.files("schedule-2")).toBe(true);
    expect(run.value("schedule-2", "1.line.17k_golden_parachute_payments")).toBe(10_000);
    expect(line23(run)).toBe(10_000);
  });
  it("Form 1099-NEC box 3 ($50,000): line 17k is 20%, $10,000", () => {
    const nec = row("self_employment", makeNonemployeeCompensationFactKey("orrin", "1"), {
      payerName: "Orrin Board Services",
      box3: 50_000,
    });
    const run = evaluate([...base.facts, nec]);
    expect(run.files("schedule-2")).toBe(true);
    expect(run.value("schedule-2", "1.line.17k_golden_parachute_payments")).toBe(10_000);
  });
  it("Form 1099-MISC box 15 ($5,000) with no interest: line 17h is 20%, $1,000", () => {
    const misc = row("other", "account.lakeview.misc", { payerName: "Lakeview", box15: 5_000 });
    const interest = row("other", ADDITIONAL_TAX_KEYS.section409AInterest, 0);
    const run = evaluate([...base.facts, misc, interest]);
    expect(run.files("schedule-2")).toBe(true);
    expect(
      run.value("schedule-2", "1.line.17h_income_nonqualified_deferred_compensation_409a"),
    ).toBe(1_000);
    expect(line23(run)).toBe(1_000);
  });
});
