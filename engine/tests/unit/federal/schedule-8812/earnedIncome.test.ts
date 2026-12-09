/*
 * Schedule 8812 line 18a Earned Income Worksheet with self-employment
 * (irs-1040s8-inst-2025::sec::earned-income-worksheet::b01–b04).
 */

import { describe, expect, it } from "vitest";
import {
  makeBusinessFactKey,
  makeDependentFactKey,
  type BusinessFactValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import {
  earnedIncome,
  type WorksheetBInfo,
} from "../../../../src/federal/schedule-8812/worksheetB.js";
import { evaluateScenario } from "../../../../src/index.js";
import { tcbUs002Scenario as base } from "../../../scenarios/tcb-us-002/index.js";

const NEPHEW_KEY = makeDependentFactKey("kiddo-ben");

function withChildren(facts: TaxFactRow[], count: number): TaxFactRow[] {
  const nephew = facts.find((fact) => fact.key === NEPHEW_KEY)!;
  const extras = Array.from({ length: count - 1 }, (_, i) => ({
    ...nephew,
    id: `f-child-${i + 2}`,
    key: makeDependentFactKey(`child-${i + 2}`),
    value: {
      ...(nephew.value as Record<string, unknown>),
      firstName: `Child${i + 2}`,
      ssn: `400-00-880${i + 2}`,
    },
  }));
  return [...facts, ...extras];
}

const business = (slug: string, receipts: number, expenses: number): TaxFactRow => ({
  ...base.facts[0]!,
  id: `f-biz-${slug}`,
  category: "self_employment",
  key: makeBusinessFactKey(slug),
  value: {
    owner: "taxpayer",
    activity: "Consulting",
    code: "541611",
    name: slug,
    accountingMethod: "cash",
    materiallyParticipated: true,
    startedThisYear: false,
    paymentsRequire1099: false,
    sellsGoods: false,
    grossReceipts: receipts,
    expenses: expenses > 0 ? { supplies: expenses } : {},
    allInvestmentAtRisk: true,
    specifiedService: false,
    w2WagesPaid: 0,
    qualifiedPropertyUbia: 0,
  } satisfies BusinessFactValue,
});

function run(facts: TaxFactRow[]) {
  const result = evaluateScenario({
    filing: { id: "s8812-ei-test", taxYear: base.taxYear },
    facts,
    decisions: base.decisions,
    authEmail: null,
  });
  const value = (formId: string, id: string) => {
    const found = result.forms
      .get(formId)
      ?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
    return found?.ok ? found.value : undefined;
  };
  return { value };
}

describe("Schedule 8812 Earned Income Worksheet with self-employment", () => {
  it("combines W-2 wages with a Schedule C profit less Schedule 1 line 15", () => {
    const out = run([...withChildren(base.facts, 3), business("advisory", 10_000, 0)]);
    const line15 = out.value("schedule-1", "1.line.15") as number;
    expect(line15).toBe(707);
    expect(out.value("schedule-8812", "1.line.18a_earned_income")).toBe(32_000 + 10_000 - 707);
    expect(out.value("form-1040", "line.28")).toBeTypeOf("number");
  });

  it("subtracts a Schedule C loss from W-2 wages with $0 Schedule 1 line 15 and computes ACTC", () => {
    const out = run([...withChildren(base.facts, 3), business("loss-shop", 2_000, 12_000)]);
    expect(out.value("schedule-1", "1.line.15")).toBeUndefined();
    // 32,000 + (-10,000) = 22,000 -> line 19 = 19,500 -> line 20 = round(19,500 * 0.15) = 2,925.
    expect(out.value("schedule-8812", "1.line.18a_earned_income")).toBe(22_000);
    expect(out.value("schedule-8812", "1.line.19_earned_income_over_2500")).toBe(19_500);
    expect(out.value("schedule-8812", "1.line.20_line19_times_15_percent")).toBe(2_925);
    expect(out.value("form-1040", "line.28")).toBe(2_925);
  });

  it("stops at 0 on line 3 when Schedule C loss exceeds wages", () => {
    const out = run([...withChildren(base.facts, 3), business("big-loss", 1_000, 45_000)]);
    expect(out.value("schedule-8812", "1.line.18a_earned_income")).toBe(0);
    expect(out.value("schedule-8812", "1.line.20_line19_times_15_percent")).toBe(0);
  });

  it("handles church employee income alone by subtracting Schedule 1 line 15 from line 1z", () => {
    const info = {
      mustFile: { "schedule-se": { value: true } },
      schedule8812EarnedIncome: {
        statutoryEmployeeIncome: 0,
        businessNetProfit: 0,
        farmNetProfit: 0,
        waits: false,
      },
    } as unknown as WorksheetBInfo;
    expect(
      earnedIncome(
        {
          "form-1040.line.1z": 15_000,
          "schedule-se.0.line.5a": 15_000,
          "schedule-1.1.line.15": 1_060,
        },
        info,
      ),
    ).toBe(13_940);
  });

  it("applies the farm optional method cap on line 2e when farm net profit is positive", () => {
    const info = {
      mustFile: { "schedule-se": { value: true } },
      earnedIncomeCredit: { selfEmployed: true },
      schedule8812EarnedIncome: {
        statutoryEmployeeIncome: 0,
        businessNetProfit: 0,
        farmNetProfit: 6_000,
        waits: false,
      },
      scheduleSEPeople: [{ owner: "taxpayer", files: true, lines: { "1.line.15": 4_200 } }],
    } as unknown as WorksheetBInfo;
    // Line 1a 10,000 + Line 2e min(6,000, 4,200) = 14,200 - Line 5 321 = 13,879.
    expect(earnedIncome({ "form-1040.line.1z": 10_000, "schedule-1.1.line.15": 321 }, info)).toBe(
      13_879,
    );
  });
});
