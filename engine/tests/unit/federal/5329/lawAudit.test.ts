/*
 * Law audit of Form 5329 (docs/law-audit/forms/5329.md): one block per
 * finding, each with the finding's dollar example. Fixes are recorded in
 * docs/law-audit/fixes/5329.md.
 */

import { describe, expect, it } from "vitest";
import {
  makeEarlyDistributionExceptionKey,
  makeRetirementDistributionFactKey,
  makeRothIraFactKey,
  makeTraditionalIraFactKey,
  type RetirementDistributionFactValue,
} from "../../../../src/facts/index.js";
import {
  earlyDistributionTax,
  line1,
  line2,
  line2ExceptionNumber,
} from "../../../../src/federal/5329/lines.js";
import { ROTH_IRA_GAP } from "../../../../src/federal/5329/partI.js";
import { resolve5329Info } from "../../../../src/federal/5329/resolveInfo.js";
import { makeResolverInputs } from "../../../../src/resolverInputs.js";

type Fact = { key: string; category: string; value: unknown };

const distribution = (
  id: string,
  box7: string,
  amount: number,
  extra: Partial<RetirementDistributionFactValue> = {},
): Fact => ({
  key: makeRetirementDistributionFactKey("payer", id),
  category: "retirement",
  value: {
    payerName: "Payer",
    box1: amount,
    box2a: amount,
    box7,
    box7IraSepSimple: false,
    ...extra,
  },
});
const exception = (id: string, value: Record<string, unknown>): Fact => ({
  key: makeEarlyDistributionExceptionKey("payer", id),
  category: "retirement",
  value,
});
const rothAnswers = (value: Record<string, unknown>): Fact => ({
  key: makeRothIraFactKey("taxpayer"),
  category: "retirement",
  value,
});
const dob = (value: string): Fact => ({ key: "identity.dob", category: "identity", value });
const UNDER_59 = dob("01/01/1985");

function resolve(facts: Fact[]) {
  const info = resolve5329Info(makeResolverInputs({ facts, decisions: [] }));
  const people = info.earlyDistributionPeople ?? [];
  return {
    info,
    files: info.mustFile?.["form-5329"]?.value,
    person: people[0],
    tax: earlyDistributionTax(people),
    missing: info.missingInputs?.["form-5329"] ?? [],
  };
}

describe("5329-F2: a Roth IRA distribution with Form 8606 line 21 of 0 does not wait", () => {
  const rolledOverRoth = distribution("roth", "J", 5000, { box7IraSepSimple: true });

  it("a rolled-over code J row and a $10,000 code 1 row: line 8 takes $1,000", () => {
    const result = resolve([
      rolledOverRoth,
      rothAnswers({ notOnLine19: 5000 }),
      distribution("k401", "1", 10000),
      UNDER_59,
    ]);
    expect(result.person?.pending).toBe(false);
    expect(result.tax).toBe(1000);
  });

  // ::line-1::b03: the line 20 amount goes on line 1 and on line 2 with exception 09.
  it("a first-time homebuyer distribution within the contribution basis: lines 1 and 2, exception 09", () => {
    const result = resolve([
      distribution("roth", "J", 8000, { box7IraSepSimple: true }),
      rothAnswers({ firstTimeHomebuyerExpenses: 8000, contributionBasis: 9000 }),
      UNDER_59,
    ]);
    expect(result.files).toBe(true);
    const rows = result.person!.rows;
    expect([line1(rows), line2(rows), line2ExceptionNumber(rows)]).toEqual([8000, 8000, "09"]);
    expect(result.tax).toBe(0);
  });

  it("a first-time homebuyer distribution with no contribution basis asks for the Roth IRA answers", () => {
    const result = resolve([
      distribution("roth", "J", 8000, { box7IraSepSimple: true }),
      rothAnswers({ firstTimeHomebuyerExpenses: 8000 }),
      UNDER_59,
    ]);
    expect(result.person?.pending).toBe(true);
    expect(result.missing).toContain(makeRothIraFactKey("taxpayer"));
  });

  it("a first-time homebuyer distribution past the contribution basis is the Roth IRA gap", () => {
    const result = resolve([
      distribution("roth", "J", 8000, { box7IraSepSimple: true }),
      rothAnswers({ firstTimeHomebuyerExpenses: 8000, contributionBasis: 5000 }),
      UNDER_59,
    ]);
    expect(result.person?.gap).toBe(ROTH_IRA_GAP);
  });
});

describe("5329-F3: an indirect Roth conversion of a code 1 IRA distribution is not an early distribution", () => {
  const converted = (amount: number): Fact => ({
    key: makeTraditionalIraFactKey("taxpayer"),
    category: "retirement",
    value: { convertedToRoth: amount },
  });

  // ::part-i-additional-tax-on-early::b02; usc-26-2025::sec::s408a::d-3-A: section 72(t) does not apply.
  it("$10,000 code 1, all of it converted within 60 days, no basis: no tax", () => {
    const result = resolve([
      distribution("ira", "1", 10000, { box7IraSepSimple: true }),
      converted(10000),
      UNDER_59,
    ]);
    expect(result.tax).toBe(0);
    expect(result.files).toBe(false);
  });

  it("$10,000 code 1, $4,000 of it converted: 10% of $6,000", () => {
    const result = resolve([
      distribution("ira", "1", 10000, { box7IraSepSimple: true }),
      converted(4000),
      UNDER_59,
    ]);
    expect(result.tax).toBe(600);
  });
});
