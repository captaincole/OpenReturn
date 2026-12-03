/*
 * NOLs across a change of marriage or filing status (172-F10, 172-F11). "If you
 * and your spouse were not married to each other in all years involved in
 * figuring NOL carrybacks and carryovers, only the spouse who had the loss can
 * take the NOL deduction. If you file a joint return, the NOL deduction is
 * limited to the income of that spouse" (irs-172-inst-2025::sec::change-in-marital-status::b01).
 * A joint NOL carried to a year of separate returns is shared by the spouses'
 * separate NOLs (::change-in-filing-status::b02, Example 2: $1,875 and $3,125
 * of $5,000). The engine has no way to split a joint return between the
 * spouses, so both are gaps, reached by an answer Cade asks.
 */

import { describe, expect, it } from "vitest";
import {
  makeArmedForcesMoveFactKey,
  NOL_KEYS,
  type NolCarrybackYearValue,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { carrybackOf } from "../../../../src/federal/172/figures.js";
import type { Form172Figures } from "../../../../src/federal/172/filingInfo.js";
import {
  JOINT_CARRYBACK_GAP,
  JOINT_TO_SEPARATE_GAP,
  MARITAL_CHANGE_GAP,
} from "../../../../src/federal/172/marital.js";
import type { Info } from "../../../../src/federal/172/reads.js";
import { evaluateScenario } from "../../../../src/index.js";
import { return2023, return2024 } from "../../../scenarios/synthetic/galina/facts.js";
import { wrenScenario as wren } from "../../../scenarios/synthetic/wren/index.js";

const row = (category: string, key: string, value: unknown): TaxFactRow => ({
  ...wren.facts[0]!,
  id: `f-${key}`,
  category,
  key,
  value,
});

function evaluate(extra: TaxFactRow[]) {
  const result = evaluateScenario({
    filing: { id: "form-172-marital", taxYear: wren.taxYear },
    facts: [...wren.facts, ...extra],
    decisions: wren.decisions,
    authEmail: null,
  });
  const field = (formId: string, id: string) =>
    result.forms.get(formId)?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
  return { field, missing: result.forms.get("form-172")?.missingInputs ?? [] };
}

/* Wren and Dorian file jointly; a $50,000 loss from 2022 is carried to 2025. */
const carryover = row("other", NOL_KEYS.carryovers, [{ yearOfLoss: 2022, carryoverTo2025: 50000 }]);
const married = (value: boolean) => row("other", NOL_KEYS.spousesMarriedAllYears, value);

describe("a carryover on a joint return (172-F10)", () => {
  it("married to each other in every year: the deduction stands", () => {
    const run = evaluate([carryover, married(true)]);
    expect(run.field("schedule-1", "0.line.8a")).toMatchObject({ ok: true, value: 12800 });
  });

  it("not married to each other in every year: line 8a is the gap, not the joint 80% limit", () => {
    const run = evaluate([carryover, married(false)]);
    expect(run.field("schedule-1", "0.line.8a")).toMatchObject({
      unsupported: true,
      reason: MARITAL_CHANGE_GAP,
    });
  });

  it("Form 172 asks the question when it files on a joint return with a carryover", () => {
    const move = row("other", makeArmedForcesMoveFactKey("pcs"), {
      description: "Permanent change of station",
      certifiesRequirements: true,
      governmentReimbursements: 0,
      householdGoods: 60000,
      travel: {},
    });
    expect(evaluate([carryover, move]).missing).toContain(NOL_KEYS.spousesMarriedAllYears);
    expect(evaluate([carryover, move, married(true)]).missing).not.toContain(
      NOL_KEYS.spousesMarriedAllYears,
    );
  });
});

/* Part II on a $4,000 farming loss with every other answer stated (askPartII.test.ts). */
const MISSED: Record<string, unknown> = {
  "form-1040.line.11a": -4000,
  "form-1040.line.12e": 15750,
  "schedule-1.0.line.6": -46000,
  "schedule-1.1.line.14": 8000,
};
const figures = (year2023: NolCarrybackYearValue): Form172Figures => ({
  farmLoss: true,
  farmKeys: [],
  nolRuledOut: false,
  passThroughOnReturn: false,
  businessCapitalNet: 0,
  waivesFarmingCarryback: false,
  carryback2023: year2023,
  carryback2024: return2024,
});
const infoOf = (status: string, year2023: NolCarrybackYearValue, marriedAllYears?: boolean) =>
  ({
    filingStatus: status,
    nolSpousesMarriedAllYears: marriedAllYears,
    form172: figures(year2023),
  }) as Info;

describe("a farming loss carried back across a change (172-F10, 172-F11)", () => {
  const separate2023 = { ...return2023, filedJointly: false };
  const joint2023 = { ...return2023, filedJointly: true };

  it("joint in 2025 and in 2023, same marriage: the columns are figured", () => {
    const result = carrybackOf(MISSED, infoOf("married_filing_jointly", joint2023, true));
    expect(result).toMatchObject({ secondPreceding: { line1: 4000 } });
  });

  it("joint in 2025, separate returns in 2023: each spouse's share is a gap", () => {
    const result = carrybackOf(MISSED, infoOf("married_filing_jointly", separate2023, true));
    expect(result).toMatchObject({ unsupported: true, reason: JOINT_TO_SEPARATE_GAP });
  });

  it("joint in 2025 with a spouse not married to the taxpayer in 2023: the marital change gap", () => {
    const result = carrybackOf(MISSED, infoOf("married_filing_jointly", joint2023, false));
    expect(result).toMatchObject({ unsupported: true, reason: MARITAL_CHANGE_GAP });
  });

  it("single in 2025, joint in 2023: the loss reaches only the taxpayer's part, a gap", () => {
    const result = carrybackOf(MISSED, infoOf("single", joint2023));
    expect(result).toMatchObject({ unsupported: true, reason: JOINT_CARRYBACK_GAP });
  });

  it("single in 2025 and in 2023: the columns are figured", () => {
    expect(carrybackOf(MISSED, infoOf("single", separate2023))).toMatchObject({
      secondPreceding: { line1: 4000 },
    });
  });
});
