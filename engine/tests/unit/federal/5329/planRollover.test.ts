/*
 * An early distribution from an employer plan that the person rolled over
 * within 60 days is not in income, so it is not on Form 5329 line 1 or on
 * FTB 3805P line 1. Form 1040 line 5b takes the same rollover off
 * (`retirement.plan_rollover`, irs-1040-inst-2025::sec::age-or-combined-ages-at::b02).
 */

import { describe, expect, it } from "vitest";
import {
  makePlanRolloverKey,
  makeRetirementDistributionFactKey,
} from "../../../../src/facts/index.js";
import type { TaxFactRow } from "../../../../src/facts/rows.js";
import { earlyDistributionTax, line1 } from "../../../../src/federal/5329/lines.js";
import { resolve5329Info } from "../../../../src/federal/5329/resolveInfo.js";
import { evaluateScenario } from "../../../../src/index.js";
import { makeResolverInputs } from "../../../../src/resolverInputs.js";
import { kereneDecisions } from "../../../scenarios/synthetic/kerene/decisions.js";
import { kereneFacts } from "../../../scenarios/synthetic/kerene/facts.js";

type Fact = { key: string; category: string; value: unknown };

const k401 = (extra: object = {}): Fact => ({
  key: makeRetirementDistributionFactKey("payer", "k401"),
  category: "retirement",
  value: {
    payerName: "Payer",
    box1: 50000,
    box2a: 50000,
    box7: "1",
    box7IraSepSimple: false,
    ...extra,
  },
});
const rolledOver = (amount: number): Fact => ({
  key: makePlanRolloverKey("payer", "k401"),
  category: "retirement",
  value: amount,
});
const UNDER_59: Fact = { key: "identity.dob", category: "identity", value: "01/01/1985" };

function resolve(facts: Fact[]) {
  const info = resolve5329Info(makeResolverInputs({ facts, decisions: [] }));
  const people = info.earlyDistributionPeople ?? [];
  return { line1: line1(people[0]?.rows ?? []), tax: earlyDistributionTax(people) };
}

describe("Form 5329 line 1 and a 60-day rollover of an employer plan", () => {
  it("with no rollover the whole $50,000 is on line 1: $5,000 of tax", () => {
    expect(resolve([k401(), UNDER_59])).toEqual({ line1: 50000, tax: 5000 });
  });

  it("all $50,000 rolled over: nothing in income, no tax", () => {
    expect(resolve([k401(), rolledOver(50000), UNDER_59])).toEqual({ line1: 0, tax: 0 });
  });

  it("$30,000 of $50,000 rolled over: $20,000 on line 1, $2,000 of tax", () => {
    expect(resolve([k401(), rolledOver(30000), UNDER_59])).toEqual({ line1: 20000, tax: 2000 });
  });

  // Box 5 comes off first, as on Form 1040 line 5b: 50,000 − 4,000 − 30,000.
  it("after-tax contributions in box 5 come off before the rollover", () => {
    const row = k401({ box2a: 46000, box5: 4000 });
    expect(resolve([row, rolledOver(30000), UNDER_59])).toEqual({ line1: 16000, tax: 1600 });
  });
});

describe("FTB 3805P line 1 and a 60-day rollover of an employer plan", () => {
  const template = kereneFacts[0];
  const base = kereneFacts.filter(
    (each) => each.category !== "retirement" && each.category !== "hsa",
  );
  const row = (fact: Fact): TaxFactRow => ({ ...template, id: `f-${fact.key}`, ...fact });
  const line = (extra: Fact[], id: string) => {
    const result = evaluateScenario({
      filing: { id: "plan-rollover", taxYear: 2025 },
      facts: [...base, ...extra.map(row)],
      decisions: kereneDecisions,
      authEmail: null,
    });
    const found = result.forms
      .get("form-3805p")
      ?.fields.find((each) => each.fieldId === `form-3805p.${id}`)?.result;
    return found?.ok ? found.value : undefined;
  };
  const LINE_1 = "0.part1.line_1_early_distributions_in_income";
  const LINE_4 = "0.part1.line_4_early_distribution_tax_due";

  it("with no rollover: $50,000 on line 1 and $1,250 of tax", () => {
    expect([line([k401()], LINE_1), line([k401()], LINE_4)]).toEqual([50000, 1250]);
  });

  it("$30,000 rolled over: $20,000 on line 1 and $500 of tax", () => {
    const facts = [k401(), rolledOver(30000)];
    expect([line(facts, LINE_1), line(facts, LINE_4)]).toEqual([20000, 500]);
  });
});
