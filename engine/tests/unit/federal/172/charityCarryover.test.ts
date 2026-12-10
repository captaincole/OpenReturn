/*
 * Schedule A line 13 after a farming loss carryback (law audit finding
 * 172-F34, decision 172-1): when a carryback year's Part II line 27 is below
 * 0, the line takes the stated carryover after the reduction
 * (irs-172-inst-2025::sec::line-26-refigured-charitable-contributions::b01).
 * jisao (an itemizer with a $1,000 carryover on line 13) with the carryback
 * answers added.
 */

import { describe, expect, it } from "vitest";
import {
  CARRYOVER_AFTER_NOL_CARRYBACK,
  makeNolCarrybackYearFactKey,
  NOL_KEYS,
  type NolCarrybackYearValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { carrybackColumn } from "../../../../src/federal/172/partII.js";
import { evaluateScenario } from "../../../../src/index.js";
import { jisaoScenario as base } from "../../../scenarios/synthetic/jisao/index.js";

/*
 * 2023: AGI $10,000 and a $3,000 capital loss deduction, so line 24 is
 * $13,000; $9,000 of cash gifts, $6,000 deducted (60% of AGI). Line 26 is
 * 60% of $13,000 = $7,800, so line 27 is $6,000 − $7,800 = −$1,800.
 */
const year2023: NolCarrybackYearValue = {
  taxableIncome: 1000,
  filedJointly: false,
  netCapitalLossDeduction: 3000,
  agiAdjustment: 0,
  itemized: true,
  agi: 10000,
  charitableContributions: 6000,
  cashGiftsTo60PercentOrganizations: 9000,
};

/* The same year with no excess gifts: line 26 equals line 25, line 27 is 0. */
const noExcess: NolCarrybackYearValue = { ...year2023, cashGiftsTo60PercentOrganizations: 6000 };

const row = (category: string, key: string, value: unknown): TaxFactRow =>
  ({ ...base.facts[0], category, key, value, sourceNote: "test" }) as TaxFactRow;

const carryback = (year: NolCarrybackYearValue, waives = false) => [
  row("other", NOL_KEYS.waiveFarmingCarryback, waives),
  row("other", makeNolCarrybackYearFactKey(2023), year),
];

const reduced = (amount: number) => row("charitable", CARRYOVER_AFTER_NOL_CARRYBACK, amount);

function scheduleA(extra: TaxFactRow[]) {
  const result = evaluateScenario({
    filing: { id: "schedule-a-carryback", taxYear: base.taxYear },
    facts: [...base.facts, ...extra],
    decisions: base.decisions,
    authEmail: null,
  });
  const form = result.forms.get("schedule-a")!;
  const value = (id: string) => {
    const field = form.fields.find((each) => each.fieldId === `schedule-a.0.${id}`)!;
    const { result: outcome } = field;
    return outcome.ok ? outcome.value : outcome.unsupported ? "gap" : undefined;
  };
  return { value, missing: form.missingInputs };
}

describe("Schedule A line 13 after a farming loss carryback (172-F34)", () => {
  it("the test year's line 27 is below 0", () => {
    expect(carrybackColumn(0, year2023).itemized?.line27).toBe(-1800);
    expect(carrybackColumn(0, noExcess).itemized?.line27).toBe(0);
  });

  it("waits for the carryover after the reduction", () => {
    const { value, missing } = scheduleA(carryback(year2023));
    expect(missing).toContain(CARRYOVER_AFTER_NOL_CARRYBACK);
    expect(value("line.13_gifts_carryover")).toBeUndefined();
    expect(value("line.14_total_gifts")).toBeUndefined();
  });

  it("takes the stated carryover after the reduction", () => {
    const { value, missing } = scheduleA([...carryback(year2023), reduced(400)]);
    expect(missing).not.toContain(CARRYOVER_AFTER_NOL_CARRYBACK);
    expect(value("line.13_gifts_carryover")).toBe(400);
    expect(value("line.14_total_gifts")).toBe(3900);
  });

  it("is a gap when the answer is more than the stated carryover", () => {
    const { value } = scheduleA([...carryback(year2023), reduced(1500)]);
    expect(value("line.13_gifts_carryover")).toBe("gap");
  });

  it("asks nothing and keeps the stated carryover when line 27 is not below 0", () => {
    const { value, missing } = scheduleA(carryback(noExcess));
    expect(missing).not.toContain(CARRYOVER_AFTER_NOL_CARRYBACK);
    expect(value("line.13_gifts_carryover")).toBe(1000);
  });

  it("asks nothing when the carryback is waived", () => {
    const { value, missing } = scheduleA(carryback(year2023, true));
    expect(missing).not.toContain(CARRYOVER_AFTER_NOL_CARRYBACK);
    expect(value("line.13_gifts_carryover")).toBe(1000);
  });
});
