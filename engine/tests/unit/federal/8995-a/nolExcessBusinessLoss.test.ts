/*
 * Law audit 8995-a-F18: "an excess business loss under section 461(l) is
 * treated as a net operating loss carryforward to the following tax year and
 * is taken into account for purposes of computing QBI in the subsequent tax
 * year in which it is deducted" (irs-8995a-inst-2025::sec::coordination-with-other-code::b01;
 * cfr-26-2025::sec::s1.199a-3::b-1-v). Line 2 of Schedule C (Form 8995-A)
 * "includes the QBI portion of losses or deductions suspended from use in
 * calculating taxable income in the year generated that are included in
 * taxable income in the current year" (irs-8995a-inst-2025::sec::line-2::b01).
 *
 * dena's identity and answers: wages of $300,000, one Schedule C business with
 * $100,000 of profit (QBI 98,661 after its $1,339 of SE tax deduction), and a
 * $30,000 NOL carried from 2024 that was an excess business loss, all QBI.
 */

import { describe, expect, it } from "vitest";
import {
  makeBusinessFactKey,
  makeW2FactKey,
  NOL_KEYS,
  type BusinessFactValue,
  type NolCarryoverRow,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { evaluateScenario, pendingInputs } from "../../../../src/index.js";
import { denaScenario as dena } from "../../../scenarios/synthetic/dena/index.js";

const row = (category: string, key: string, value: unknown): TaxFactRow => ({
  id: `f-${key}`,
  userId: dena.userId,
  taxYear: dena.taxYear,
  category,
  key,
  value,
  sourceNote: "unit test",
  createdAt: "2026-12-02T00:00:00Z",
});

const facts = (carryover: NolCarryoverRow): TaxFactRow[] => [
  ...dena.facts.filter((fact) => fact.category === "identity"),
  row("wages", makeW2FactKey("employer"), {
    employerName: "Employer",
    employerEin: "00-0000001",
    box1: 300000,
    box2: 60000,
    box3: 176100,
    box5: 300000,
  }),
  row("self_employment", makeBusinessFactKey("shop"), {
    activity: "shop",
    name: "shop",
    grossReceipts: 100000,
    sellsGoods: false,
    materiallyParticipated: true,
    specifiedService: false,
    w2WagesPaid: 100000,
    qualifiedPropertyUbia: 0,
  } satisfies BusinessFactValue),
  row("other", NOL_KEYS.carryovers, [carryover]),
];

function evaluate(carryover: NolCarryoverRow) {
  const result = evaluateScenario({
    filing: { id: "8995-a-nol-ebl", taxYear: dena.taxYear },
    facts: facts(carryover),
    decisions: dena.decisions,
    authEmail: null,
  });
  const field = (formId: string, line: string) =>
    result.forms.get(formId)?.fields.find((each) => each.fieldId === `${formId}.${line}`)?.result;
  return { field, pending: pendingInputs(result) };
}

describe("8995-a-F18: a deducted NOL that was an excess business loss", () => {
  const run = evaluate({ yearOfLoss: 2024, carryoverTo2025: 30000, excessBusinessLossQbi: 30000 });

  it("Schedule 1 line 8a deducts the $30,000", () => {
    expect(run.field("schedule-1", "0.line.8a")).toMatchObject({ ok: true, value: 30000 });
  });

  // 98,661 - 30,000 = 68,661.
  it("nets the QBI part on Schedule C (Form 8995-A) line 2: line 2 of Form 8995-A is 68,661", () => {
    expect(run.field("form-8995-a-schedule-c", "0.line.2_prior_year_carryforward")).toMatchObject({
      ok: true,
      value: 30000,
    });
    expect(run.field("form-8995-a", "0.line.2_a")).toMatchObject({ ok: true, value: 68661 });
  });

  it("a carryover from 2021 on with no answer is asked", () => {
    const open = evaluate({ yearOfLoss: 2024, carryoverTo2025: 30000 });
    expect(open.pending.pendingFacts).toContain(NOL_KEYS.carryovers);
  });

  it("a carryover from before 2021 needs no answer", () => {
    const old = evaluate({ yearOfLoss: 2016, carryoverTo2025: 30000 });
    expect(old.pending.pendingFacts).not.toContain(NOL_KEYS.carryovers);
    expect(old.field("form-8995-a", "0.line.2_a")).toMatchObject({ ok: true, value: 98661 });
  });
});
