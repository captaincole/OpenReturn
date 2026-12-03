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
import { evaluateScenario } from "../../../../src/index.js";
import { makeResolverInputs } from "../../../../src/resolverInputs.js";
import { DISASTER_FORM } from "../../../scenarios/synthetic/agelmar/facts.js";
import { agelmarScenario } from "../../../scenarios/synthetic/agelmar/index.js";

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

describe("5329-F4: a Form 8915-F the engine does not figure leaves line 1 unsupported", () => {
  const isDisasterForm = (key: string) => key.startsWith("retirement.qualified_disaster.");
  const template = agelmarScenario.facts.find((fact) => isDisasterForm(fact.key))!;
  const field = (disasterYear: number) => {
    const result = evaluateScenario({
      filing: { id: "form-5329-law-audit-f4", taxYear: agelmarScenario.taxYear },
      facts: [
        ...agelmarScenario.facts.filter((fact) => !isDisasterForm(fact.key)),
        { ...template, value: { ...DISASTER_FORM, disasterYear } },
      ],
      decisions: agelmarScenario.decisions,
      authEmail: null,
    });
    const find = (formId: string, id: string) =>
      result.forms.get(formId)?.fields.find((each) => each.fieldId === `${formId}.${id}`)?.result;
    return {
      line1: find("form-5329", "0.line.1_early_distributions_in_income"),
      line8: find("schedule-2", "0.line.8_additional_tax_iras_tax_favored_accounts"),
    };
  };

  // usc-26-2025::sec::s72::t-2-M: a qualified disaster recovery distribution is not subject.
  it("item B 2020 (a Form 8915-F gap): line 1 and Schedule 2 line 8 are unsupported, not the full 10%", () => {
    const run = field(2020);
    expect(run.line1).toMatchObject({ ok: false, unsupported: true });
    expect(run.line8).toMatchObject({ ok: false, unsupported: true });
  });

  it("the figured form still leaves the qualified amounts off line 1", () => {
    expect(field(2024).line1).toMatchObject({ ok: true, value: 4_000 + 6_400 });
  });
});

describe("5329-F5: an IRA prohibited transaction (code 5) is an early distribution", () => {
  const prohibited = distribution("ira", "5", 10000, { box7IraSepSimple: true });

  // ::line-1::b01; usc-26-2025::sec::s408::e-2-B: the assets are distributed on January 1.
  it("age 45: the form files and line 4 is $1,000", () => {
    const result = resolve([prohibited, UNDER_59]);
    expect(result.files).toBe(true);
    expect(line1(result.person!.rows)).toBe(10000);
    expect(result.tax).toBe(1000);
  });

  it("59½ during 2025: under 59½ on January 1, so still early", () => {
    expect(resolve([prohibited, dob("01/15/1966")]).tax).toBe(1000);
  });

  it("59½ before 2025: not an early distribution, nothing on line 1", () => {
    const result = resolve([prohibited, dob("03/15/1960")]);
    expect(result.info.earlyDistributionPeople).toEqual([]);
    expect(result.files).toBe(false);
  });
});
