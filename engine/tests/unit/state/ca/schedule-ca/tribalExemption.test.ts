/*
 * Schedule CA (540) with FTB 3504's exemption (tribalExemption.ts):
 * - schedule-ca-F24: line 8z keeps the other items whose California rule is
 *   known (an FTB 3461 carryover in column B, an FTB 5870A trust amount in
 *   column C) next to the exempt per capita income.
 * - schedule-ca-F8: lines 11 and 12 column B test the gifts against federal
 *   AGI less the exempt military pay
 *   (ftb-pub-1001-2025::sec::item-differences-between-federal::b02).
 */

import { describe, expect, it } from "vitest";
import {
  CA_TRIBAL_MEMBER_KEYS,
  makeMiscIncomeFactKey,
  type CaTribalMemberFactValue,
} from "../../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../../src/facts/rows.js";
import { SCHEDULE_CA_BINDINGS } from "../../../../../src/state/ca/schedule-ca/bindings.js";
import { withTribalExemption } from "../../../../../src/state/ca/schedule-ca/tribalExemption.js";
import { nisaoScenario as nisao } from "../../../../scenarios/synthetic/nisao/index.js";
import { zarineScenario as zarine } from "../../../../scenarios/synthetic/zarine/index.js";
import { CA, COLUMN_B_8Z, evaluate } from "../3461/evaluate.js";

const PER_CAPITA_KEY = makeMiscIncomeFactKey("cedar-hollow-band");
const zarineFact = (key: string) => zarine.facts.find((fact) => fact.key === key)!;

/* zarine's per capita payment and certification, with the per capita row alone, on nisao's return. */
function nisaoWithPerCapita(): TaxFactRow[] {
  const member = zarineFact(CA_TRIBAL_MEMBER_KEYS.taxpayer);
  const value = member.value as CaTribalMemberFactValue;
  const perCapitaOnly = value.exemptIncome.filter((row) => row.type === "per_capita");
  return [
    ...nisao.facts,
    { ...zarineFact(PER_CAPITA_KEY), userId: nisao.userId },
    { ...member, userId: nisao.userId, value: { ...value, exemptIncome: perCapitaOnly } },
  ];
}

describe("schedule-ca-F24: line 8z with per capita income and another item", () => {
  it("nisao: the $63,000 carryover alone on line 8z column B", () => {
    expect(evaluate(nisao).value(COLUMN_B_8Z)).toBe(63000);
  });

  it("with $16,000 of exempt per capita income: column B adds both, $79,000", () => {
    const run = evaluate(nisao, nisaoWithPerCapita());
    expect(run.files("form-3504")).toBe(true);
    expect(run.value(CA("1.line.b8z_federal"))).toBe(16000);
    expect(run.value(COLUMN_B_8Z)).toBe(79000);
    const type = run.value(CA("1.line.b8z_income_type")) as string;
    expect(type).toContain("excess business losses carryover from prior years");
    expect(type).toContain("FTB 3504");
  });

  it("a $15,000 trust amount stays in column C next to the per capita income", () => {
    type Bind = (form: never, info: never) => unknown;
    const columnC = SCHEDULE_CA_BINDINGS["1.line.b8z_additions"] as Bind;
    const form = { "1.line.b8z_federal": 20000 } as never;
    const info = {
      mustFile: { "form-3504": { decisionKey: "k", value: true } },
      tribalExemptIncome: {
        kind: "figured",
        amounts: { line1a: 0, military: 0, line8z: 20000, line8zFederal: 20000, other: 0 },
      },
      form5870AScheduleCaAddition: { amount: 15000 },
    } as never;
    expect(columnC(form, info)).toBe(15000);
  });
});

describe("schedule-ca-F8: lines 11 and 12 column B with exempt military pay", () => {
  const LINE_11 = "5.page2.charity_11_subtractions";
  const LINE_12 = "5.page2.charity_12_subtractions";
  const bindings = withTribalExemption({ [LINE_11]: () => 5000, [LINE_12]: () => 3000 });
  const info = (military: number) =>
    ({
      filingStatus: "single",
      mustFile: { "form-3504": { decisionKey: "k", value: true } },
      tribalExemptIncome: {
        kind: "figured",
        amounts: { line1a: military, military, line8z: 0, line8zFederal: 0, other: 0 },
      },
    }) as never;
  // Federal AGI $100,000; Schedule A line 14 $30,000.
  const form = { "form-1040.line.11b": 100000, "schedule-a.0.line.14_total_gifts": 30000 } as never;
  const run = (key: typeof LINE_11 | typeof LINE_12, military: number) =>
    (bindings[key] as (f: never, i: never) => unknown)(form, info(military));

  it("$60,000 of military pay: refigured AGI $40,000, the gifts above 30% of it: a gap", () => {
    expect(run(LINE_11, 60000)).toMatchObject({ unsupported: true });
    expect(run(LINE_12, 60000)).toMatchObject({ unsupported: true });
  });

  it("no military pay: the lines keep their amounts", () => {
    expect(run(LINE_11, 0)).toBe(5000);
    expect(run(LINE_12, 0)).toBe(3000);
  });
});

describe("line 4 column C with exempt military pay (a neighbor of schedule-ca-F8)", () => {
  const LINE_4 = "4.page2.medical_line4_additions";
  const info = (military: number) =>
    ({
      filingStatus: "single",
      increasedStandardDeduction: false,
      mustFile: { "form-3504": { decisionKey: "k", value: true } },
      tribalExemptIncome: {
        kind: "figured",
        amounts: { line1a: military, military, line8z: 0, line8zFederal: 0, other: 0 },
      },
    }) as never;
  // Federal AGI $100,000: $10,000 of expenses less the $7,500 floor is the federal $2,500.
  const form = {
    "form-1040.line.11b": 100000,
    "schedule-a.0.line.17_total_itemized_deductions": 20000,
    "4.page2.medical_dental_expenses": 10000,
    "4.page2.medical_agi_threshold": 7500,
    "4.page2.medical_line4_federal": 2500,
  } as never;
  const run = (military: number) =>
    (SCHEDULE_CA_BINDINGS[LINE_4] as (f: never, i: never) => unknown)(form, info(military));

  it("$60,000 of military pay: the floor is $3,000, so California allows $4,500 more", () => {
    expect(run(60000)).toBe(4500);
  });

  it("no military pay: nothing to add", () => {
    expect(run(0)).toBeUndefined();
  });
});
