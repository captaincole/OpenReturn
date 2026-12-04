/*
 * Law audit of Form 5329 (docs/law-audit/forms/5329.md): one block per
 * finding, each with the finding's dollar example. Fixes are recorded in
 * docs/law-audit/fixes/5329.md.
 */

import { describe, expect, it } from "vitest";
import {
  makeEarlyDistributionExceptionKey,
  makeRetirementDistributionFactKey,
  makeRothContributionFor2020OrEarlierKey,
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
/* Form 8606 line 20 counts the expenses only with a Roth IRA contribution for 1998 through 2020 (8606-F5). */
const CONTRIBUTED_BY_2020: Fact = {
  key: makeRothContributionFor2020OrEarlierKey("taxpayer"),
  category: "retirement",
  value: true,
};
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
      CONTRIBUTED_BY_2020,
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
      CONTRIBUTED_BY_2020,
      UNDER_59,
    ]);
    expect(result.person?.pending).toBe(true);
    expect(result.missing).toContain(makeRothIraFactKey("taxpayer"));
  });

  it("a first-time homebuyer distribution past the contribution basis is the Roth IRA gap", () => {
    const result = resolve([
      distribution("roth", "J", 8000, { box7IraSepSimple: true }),
      rothAnswers({ firstTimeHomebuyerExpenses: 8000, contributionBasis: 5000 }),
      CONTRIBUTED_BY_2020,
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

const ira = (id: string, amount: number) =>
  distribution(id, "1", amount, { box7IraSepSimple: true });
const asksFor = (id: string) => makeEarlyDistributionExceptionKey("payer", id);

describe("5329-F6: an exception applies only to the plans the instructions name", () => {
  it.each([
    ["13 (section 457 plan) on an IRA", ira("a", 10000), "13"],
    ["15 (section 404(k) dividends) on an IRA", ira("a", 10000), "15"],
    ["17 (federal phased retirement) on an IRA", ira("a", 10000), "17"],
    ["21 (section 408(d)(4)) on a 401(k)", distribution("a", "1", 10000), "21"],
    ["05 (medical) on a code 1D annuity", distribution("a", "1D", 10000), "05"],
    ["01 (separation at 55) on a code 1D annuity", distribution("a", "1D", 10000), "01"],
  ])("%s: asked again, not excluded", (_, row, number) => {
    const result = resolve([row, exception("a", { number, amount: 10000 }), UNDER_59]);
    expect(result.missing).toContain(asksFor("a"));
    expect(result.tax).toBeUndefined();
  });

  it("21 on an IRA and 16 on a code 1D annuity apply", () => {
    expect(
      resolve([ira("a", 10000), exception("a", { number: "21", amount: 10000 }), UNDER_59]).tax,
    ).toBe(0);
    const annuity = distribution("a", "1D", 10000);
    expect(resolve([annuity, exception("a", { number: "16", amount: 10000 }), UNDER_59]).tax).toBe(
      0,
    );
  });

  // usc-26-2025::sec::s72::v: a modified endowment contract has no death exception.
  it("04 on a code 1D contract needs to know whether it is a modified endowment contract", () => {
    const annuity = distribution("a", "1D", 10000);
    const death = (extra: Record<string, unknown>) =>
      resolve([annuity, exception("a", { number: "04", amount: 10000, ...extra }), UNDER_59]);
    expect(death({}).missing).toContain(asksFor("a"));
    expect(death({ modifiedEndowmentContract: true }).missing).toContain(asksFor("a"));
    expect(death({ modifiedEndowmentContract: false }).tax).toBe(0);
  });
});

describe("5329-F7: the dollar and count limits of exceptions 09, 22 and 23", () => {
  // usc-26-2025::sec::s72::t-8-B: $10,000 for life.
  it("09: $15,000 stated on a $20,000 IRA distribution excludes $10,000; line 4 is $1,000", () => {
    const result = resolve([
      ira("a", 20000),
      exception("a", { number: "09", amount: 15000 }),
      UNDER_59,
    ]);
    expect(line2(result.person!.rows)).toBe(10000);
    expect(result.tax).toBe(1000);
  });

  it("09: $4,000 treated so in earlier years leaves $6,000", () => {
    const stated = { number: "09", amount: 15000, priorFirstTimeHomebuyerDistributions: 4000 };
    const result = resolve([ira("a", 20000), exception("a", stated), UNDER_59]);
    expect(line2(result.person!.rows)).toBe(6000);
  });

  // usc-26-2025::sec::s72::t-2-I-iii: at most $1,000.
  it("23: $5,000 stated on a $5,000 distribution excludes $1,000; line 4 is $400", () => {
    const stated = { number: "23", amount: 5000, accountValue: 50000 };
    const result = resolve([distribution("a", "1", 5000), exception("a", stated), UNDER_59]);
    expect(line2(result.person!.rows)).toBe(1000);
    expect(result.tax).toBe(400);
  });

  it("23: the plan's value over $1,000 limits it, and the value is asked for", () => {
    const row = distribution("a", "1", 5000);
    const small = resolve([
      row,
      exception("a", { number: "23", amount: 1000, accountValue: 1500 }),
      UNDER_59,
    ]);
    expect(line2(small.person!.rows)).toBe(500);
    const unknown = resolve([row, exception("a", { number: "23", amount: 1000 }), UNDER_59]);
    expect(unknown.missing).toContain(asksFor("a"));
  });

  // usc-26-2025::sec::s72::t-2-I-ii: one distribution per calendar year; ::t-2-I-vii: none while 2024's is unrepaid.
  it("23: one distribution a year, the larger; none while a 2024 one is unrepaid", () => {
    const result = resolve([
      distribution("a", "1", 800),
      exception("a", { number: "23", amount: 800, accountValue: 50000 }),
      distribution("b", "1", 3000),
      exception("b", { number: "23", amount: 1000, accountValue: 50000 }),
      UNDER_59,
    ]);
    expect(line2(result.person!.rows)).toBe(1000);
    const unrepaid = {
      number: "23",
      amount: 1000,
      accountValue: 50000,
      unrepaidEarlierEmergencyDistribution: 500,
    };
    const barred = resolve([distribution("a", "1", 3000), exception("a", unrepaid), UNDER_59]);
    expect(line2(barred.person!.rows)).toBe(0);
  });

  // usc-26-2025::sec::s72::t-2-K-ii; irs-pub-590b-2025::sec::age-591-2-rule::b24: $10,300 for 2025 or 50%.
  it("22: half of a $12,000 account limits a $10,000 distribution to $6,000; line 4 is $400", () => {
    const stated = { number: "22", amount: 10000, accountValue: 12000 };
    const result = resolve([distribution("a", "1", 10000), exception("a", stated), UNDER_59]);
    expect(line2(result.person!.rows)).toBe(6000);
    expect(result.tax).toBe(400);
  });

  it("22: $10,300 in all, less earlier years", () => {
    const stated = {
      number: "22",
      amount: 20000,
      accountValue: 100000,
      priorDomesticAbuseDistributions: 300,
    };
    const result = resolve([distribution("a", "1", 20000), exception("a", stated), UNDER_59]);
    expect(line2(result.person!.rows)).toBe(10000);
  });
});

describe("5329-F8: exception 19 needs the child's name, age and TIN, and $5,000 per child", () => {
  const child = { childName: "Ada Example", childAge: 0, childTin: "000-00-1234" };

  // usc-26-2025::sec::s72::t-2-H-vi: not a qualified birth or adoption distribution without them.
  it("without the child: asked again, not $0 of tax", () => {
    const result = resolve([
      distribution("a", "1", 5000),
      exception("a", { number: "19", amount: 5000 }),
      UNDER_59,
    ]);
    expect(result.missing).toContain(asksFor("a"));
  });

  it("with the child: $5,000 excluded; $7,000 stated for one child excludes $5,000", () => {
    const full = resolve([
      distribution("a", "1", 5000),
      exception("a", { number: "19", amount: 5000, ...child }),
      UNDER_59,
    ]);
    expect(full.tax).toBe(0);
    const over = resolve([
      distribution("a", "1", 7000),
      exception("a", { number: "19", amount: 7000, ...child }),
      UNDER_59,
    ]);
    expect(line2(over.person!.rows)).toBe(5000);
    expect(over.tax).toBe(200);
  });
});

describe("5329-F9: more than one exception on one 1099-R (99)", () => {
  // irs-5329-inst-2025::sec::line-2::b01: "If more than one exception applies, enter 99."
  it("$15,000 from an IRA: $10,000 under 09 and $5,000 under 08: line 2 is $15,000, 99, no tax", () => {
    const stated = {
      number: "99",
      amount: 15000,
      parts: [
        { number: "09", amount: 10000 },
        { number: "08", amount: 5000 },
      ],
    };
    const result = resolve([ira("a", 15000), exception("a", stated), UNDER_59]);
    const rows = result.person!.rows;
    expect([line1(rows), line2(rows), line2ExceptionNumber(rows)]).toEqual([15000, 15000, "99"]);
    expect(result.tax).toBe(0);
  });

  it("parts that leave some of the row: the rest is taxed", () => {
    const stated = {
      number: "99",
      amount: 0,
      parts: [
        { number: "03", amount: 2000 },
        { number: "05", amount: 1000 },
      ],
    };
    const result = resolve([distribution("a", "1", 10000), exception("a", stated), UNDER_59]);
    expect(line1(result.person!.rows)).toBe(10000);
    expect(result.tax).toBe(700);
  });

  it("99 without its parts is asked again; one exception keeps the old shape", () => {
    const result = resolve([
      ira("a", 15000),
      exception("a", { number: "99", amount: 15000 }),
      UNDER_59,
    ]);
    expect(result.missing).toContain(asksFor("a"));
    const one = resolve([
      ira("a", 15000),
      exception("a", { number: "08", amount: 5000 }),
      UNDER_59,
    ]);
    expect(one.tax).toBe(1000);
  });
});
