/*
 * Schedule SE on a whole return: line A (Form 4361), church employee income
 * (lines 5a and 5b), the farm and nonfarm optional methods (Part II, line 4b),
 * who must file, the answers it waits for, and Schedule 1 line 15 and Schedule
 * 2 line 4. The synthetic caraline scenario is the base.
 */

import { describe, expect, it } from "vitest";
import {
  SELF_EMPLOYMENT_TAX_KEYS as KEYS,
  makeBusinessFactKey,
  makeFarmFactKey,
  makeW2FactKey,
  type BusinessFactValue,
  type FarmFactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario, pendingInputs } from "../../../../src/index.js";
import { caralineScenario as base } from "../../../scenarios/synthetic/caraline/index.js";

const identity = base.facts.filter((fact) => fact.category === "identity");
const template = base.facts[0];

const row = (category: string, key: string, value: unknown): TaxFactRow => ({
  ...template,
  id: `f-${key}`,
  category,
  key,
  value,
});

const answer = (key: string, value: unknown) => row("self_employment", key, value);

const job = row("wages", makeW2FactKey("prairie-hardware"), {
  owner: "taxpayer",
  employerName: "Prairie Hardware Co",
  employerEin: "00-0000301",
  box1: 30000,
  box2: 2000,
  box3: 30000,
  box5: 30000,
});

const business = (slug: string, receipts: number, supplies: number): TaxFactRow =>
  row("self_employment", makeBusinessFactKey(slug), {
    owner: "taxpayer",
    activity: slug,
    code: "811490",
    name: slug,
    accountingMethod: "cash",
    materiallyParticipated: true,
    startedThisYear: false,
    paymentsRequire1099: false,
    sellsGoods: false,
    grossReceipts: receipts,
    expenses: { supplies },
    specifiedService: false,
    w2WagesPaid: 0,
    qualifiedPropertyUbia: 0,
  } satisfies BusinessFactValue);

const farm = (productSales: number, supplies: number): TaxFactRow =>
  row("self_employment", makeFarmFactKey("hill-apiary"), {
    owner: "taxpayer",
    activity: "Honey",
    code: "112900",
    accountingMethod: "cash",
    materiallyParticipated: true,
    paymentsRequire1099: false,
    productSales,
    expenses: { supplies },
    newDepreciableProperty: false,
    w2WagesPaid: 0,
    qualifiedPropertyUbia: 0,
  } satisfies FarmFactValue);

function evaluate(facts: TaxFactRow[]) {
  const result = evaluateScenario({
    filing: { id: "schedule-se-test", taxYear: base.taxYear },
    facts: [...identity, ...facts],
    decisions: base.decisions,
    authEmail: null,
  });
  const form = result.forms.get("schedule-se");
  const fields = new Map(form?.fields.map((field) => [field.fieldId, field.result]) ?? []);
  const line = (id: string) => {
    const result = fields.get(`schedule-se.${id}`);
    return result?.ok ? result.value : undefined;
  };
  const other = (formId: string, id: string) => {
    const field = result.forms.get(formId)?.fields.find((each) => each.fieldId === id);
    return field?.result.ok ? field.result.value : undefined;
  };
  const files = form?.mustFile.ok ? form.mustFile.value : undefined;
  return { line, other, files, pending: pendingInputs(result).pendingFacts };
}

describe("caraline: Form 4361 and the nonfarm optional method", () => {
  const result = evaluate(base.facts.filter((fact) => fact.category !== "identity"));
  it("checks line A, skips line 2 and fills Part II", () => {
    expect(result.line("0.line.a_form_4361_exempt")).toBe(true);
    expect(result.line("0.line.2")).toBeUndefined();
    expect(result.line("0.line.3")).toBe(0);
    expect(result.line("0.line.4b")).toBe(6000);
    expect(result.line("1.line.16")).toBe(7240);
    expect(result.line("1.line.17")).toBe(6000);
    expect(result.line("0.line.12")).toBe(918);
    expect(result.other("schedule-2", "schedule-2.0.line.4_self_employment_tax")).toBe(918);
    expect(result.other("schedule-1", "schedule-1.1.line.15")).toBe(459);
  });
});

describe("church employee income", () => {
  it("only church employee income: lines 1 to 4b skipped, line 4c -0-", () => {
    const result = evaluate([job, answer(KEYS.churchEmployeeIncome, 5000)]);
    expect(result.files).toBe(true);
    expect(result.line("0.line.3")).toBeUndefined();
    expect(result.line("0.line.4c")).toBe(0);
    expect(result.line("0.line.5a")).toBe(5000);
    expect(result.line("0.line.5b")).toBe(4618);
    expect(result.line("0.line.6")).toBe(4618);
    // 4,618 × 12.4% = 572.63 → 573; × 2.9% = 133.92 → 134.
    expect(result.line("0.line.12")).toBe(707);
    expect(result.other("schedule-2", "schedule-2.0.line.4_self_employment_tax")).toBe(707);
  });
  it("under $108.28 and nothing else: no Schedule SE", () => {
    expect(evaluate([job, answer(KEYS.churchEmployeeIncome, 100)]).files).toBe(false);
  });
  it("with a business under $400: line 4c is -0- and Part I continues", () => {
    const result = evaluate([
      job,
      business("tuning", 500, 200),
      answer(KEYS.churchEmployeeIncome, 2000),
    ]);
    expect(result.line("0.line.4a")).toBe(277);
    expect(result.line("0.line.4c")).toBe(0);
    expect(result.line("0.line.6")).toBe(1847);
  });
});

describe("the farm optional method", () => {
  it("Pub. 225: $540 gross, $460 net: $360 under the method, no SE tax", () => {
    const result = evaluate([job, farm(540, 80), answer(KEYS.farmOptionalMethod, true)]);
    expect(result.files).toBe(false);
  });
  it("skips lines 1a and 1b and adds line 15 to line 4b, with church income", () => {
    const result = evaluate([
      job,
      farm(4500, 4000),
      answer(KEYS.farmOptionalMethod, true),
      answer(KEYS.churchEmployeeIncome, 8400),
    ]);
    expect(result.line("0.line.1a")).toBeUndefined();
    expect(result.line("1.line.15")).toBe(3000);
    expect(result.line("1.line.16")).toBeUndefined();
    expect(result.line("0.line.4b")).toBe(3000);
    expect(result.line("0.line.4c")).toBe(3000);
    expect(result.line("0.line.6")).toBe(10757);
  });
});

describe("answers and tests", () => {
  it("a business Form 4361 exempts stays off line 2", () => {
    const result = evaluate([
      job,
      business("weddings", 4000, 400),
      business("tuning", 9000, 3000),
      answer(KEYS.form4361Approved, true),
      answer(KEYS.form4361ExemptBusinesses, [makeBusinessFactKey("weddings")]),
    ]);
    expect(result.line("0.line.2")).toBe(6000);
    expect(result.line("0.line.a_form_4361_exempt")).toBe(true);
  });
  it("an approved Form 4361 with a business waits for the exempt businesses", () => {
    const result = evaluate([
      job,
      business("tuning", 9000, 3000),
      answer(KEYS.form4361Approved, true),
    ]);
    expect(result.pending).toContain(KEYS.form4361ExemptBusinesses);
  });
  it("the nonfarm method waits for the earlier-year answers", () => {
    const result = evaluate([
      job,
      business("tuning", 9000, 6600),
      answer(KEYS.nonfarmOptionalMethod, true),
    ]);
    expect(result.pending).toContain(KEYS.regularlySelfEmployed);
    expect(result.pending).toContain(KEYS.nonfarmOptionalPriorYears);
    expect(result.line("0.line.3")).toBeUndefined();
  });
  it("a failed test leaves the regular method: an $8,000 profit is not under $7,840", () => {
    const answers = [
      answer(KEYS.nonfarmOptionalMethod, true),
      answer(KEYS.regularlySelfEmployed, true),
      answer(KEYS.nonfarmOptionalPriorYears, 0),
    ];
    const result = evaluate([job, business("tuning", 12000, 4000), ...answers]);
    expect(result.line("0.line.2")).toBe(8000);
    expect(result.line("1.line.17")).toBeUndefined();
    expect(result.line("0.line.4a")).toBe(7388);
  });
});
