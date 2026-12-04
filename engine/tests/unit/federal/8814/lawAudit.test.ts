/*
 * Law-audit findings of Form 8814 (docs/law-audit/fixes/8814.md): the election
 * child by child (F1), a child who files a joint return (F2), and the parent
 * whose return may make the election (F3).
 */

import { describe, expect, it } from "vitest";
import {
  makeChildInvestmentIncomeFactKey,
  makeDependentFactKey,
  type ChildInvestmentIncomeFactValue,
  type DependentFactValue,
} from "../../../../src/facts/index.js";
import { FORM_8814_GAPS } from "../../../../src/federal/8814/children.js";
import { resolve8814Info } from "../../../../src/federal/8814/resolveInfo.js";
import { makeResolverInputs } from "../../../../src/resolverInputs.js";

type Fact = { key: string; category: string; value: unknown };

const ELECTION = { decisionKey: "decisions.scope.must_file_8814", decision: true };
const status = (value: string) => ({
  decisionKey: "decisions.scope.filing_status",
  decision: value,
});

const dependent = (slug: string, value: Partial<DependentFactValue> = {}): Fact => ({
  key: makeDependentFactKey(slug),
  category: "dependents",
  value: {
    firstName: slug,
    lastName: "Doe",
    relationship: "Son",
    ssn: "900111234",
    dob: "06/15/2015",
    monthsLivedWithYou: 12,
    ...value,
  },
});

const income = (slug: string, value: Partial<ChildInvestmentIncomeFactValue> = {}): Fact => ({
  key: makeChildInvestmentIncomeFactKey(slug),
  category: "dependents",
  value: { estimatedTaxPaid: false, hadOtherIncome: false, ...value },
});

const INTEREST_3000 = { taxableInterest: 3000 };
/* An unmarried custodial parent whose child's other parent did not live with them. */
const ALONE = { livedWithOtherParent: false };
const DIVIDENDS_2700 = { ordinaryDividends: 2700, qualifiedDividends: 2700 };

const resolve = (facts: Fact[], filingStatus = "married_filing_jointly") =>
  resolve8814Info(makeResolverInputs({ facts, decisions: [ELECTION, status(filingStatus)] }));

describe("8814-F1: the election is made child by child", () => {
  it("both children elected: two forms, line 15 tax $135 each", () => {
    const info = resolve([
      dependent("anna"),
      income("anna", INTEREST_3000),
      dependent("ben"),
      income("ben", DIVIDENDS_2700),
    ]);
    expect(info.form8814Children).toHaveLength(2);
    expect(info.form8814Totals).toMatchObject({ kind: "figured", line15: 270 });
  });

  it("Ben not elected: one form for Anna only, and no $135 for Ben", () => {
    const info = resolve([
      dependent("anna"),
      income("anna", INTEREST_3000),
      dependent("ben"),
      income("ben", { ...DIVIDENDS_2700, notElectedOnForm8814: true }),
    ]);
    expect(info.form8814Children?.map((child) => child.factKey)).toEqual([
      makeChildInvestmentIncomeFactKey("anna"),
    ]);
    expect(info.form8814Totals).toMatchObject({ kind: "figured", line12: 300, line15: 135 });
  });
});

describe("8814-F2: a child who files a joint return", () => {
  it("a child on this return's Dependents table is not asked", () => {
    const info = resolve([dependent("anna"), income("anna", INTEREST_3000)]);
    expect(info.missingInputs?.["form-8814"]).toEqual([]);
  });

  it("a child released to the other parent is asked, and a joint return bars the election", () => {
    const released = dependent("anna", { releasedToNoncustodialParent: true });
    const asked = resolve([released, income("anna", INTEREST_3000)], "single");
    expect(asked.missingInputs?.["form-8814"]).toContain(makeChildInvestmentIncomeFactKey("anna"));
    const joint = resolve(
      [released, income("anna", { ...INTEREST_3000, ...ALONE, filesJointReturn: true })],
      "single",
    );
    expect(joint.form8814Children).toBeUndefined();
    expect(joint.form8814BarredChildren?.[0]?.reason).toBe(FORM_8814_GAPS.childJointReturn);
    const separate = resolve(
      [released, income("anna", { ...INTEREST_3000, ...ALONE, filesJointReturn: false })],
      "single",
    );
    expect(separate.form8814Totals).toMatchObject({ kind: "figured", line15: 135 });
  });
});

describe("8814-F3: the parent who may make the election", () => {
  it("a noncustodial parent (2 months, Form 8332 release) cannot elect: no $300 on Schedule 1 line 8z", () => {
    const info = resolve(
      [
        dependent("anna", { monthsLivedWithYou: 2, form8332Release: true }),
        income("anna", INTEREST_3000),
      ],
      "single",
    );
    expect(info.form8814Children).toBeUndefined();
    expect(info.form8814BarredChildren?.[0]?.reason).toBe(FORM_8814_GAPS.notCustodialParent);
    expect(info.form8814Totals).toBeUndefined();
  });

  it("a custodial unmarried parent qualifies unless the other parent lived there and earned more", () => {
    const anna = dependent("anna");
    const asked = resolve([anna, income("anna", INTEREST_3000)], "head_of_household");
    expect(asked.missingInputs?.["form-8814"]).toContain(makeChildInvestmentIncomeFactKey("anna"));
    const alone = resolve(
      [anna, income("anna", { ...INTEREST_3000, livedWithOtherParent: false })],
      "head_of_household",
    );
    expect(alone.form8814Totals).toMatchObject({ kind: "figured", line15: 135 });
    const together = resolve(
      [
        anna,
        income("anna", {
          ...INTEREST_3000,
          livedWithOtherParent: true,
          higherTaxableIncome: false,
        }),
      ],
      "single",
    );
    expect(together.form8814Children).toBeUndefined();
    expect(together.form8814BarredChildren?.[0]?.reason).toBe(FORM_8814_GAPS.lowerTaxableIncome);
  });

  it("married filing separately: only the spouse with the higher taxable income", () => {
    const anna = dependent("anna");
    const asked = resolve([anna, income("anna", INTEREST_3000)], "married_filing_separately");
    expect(asked.missingInputs?.["form-8814"]).toContain(makeChildInvestmentIncomeFactKey("anna"));
    const lower = resolve(
      [anna, income("anna", { ...INTEREST_3000, higherTaxableIncome: false })],
      "married_filing_separately",
    );
    expect(lower.form8814Children).toBeUndefined();
    expect(lower.form8814BarredChildren?.[0]?.reason).toBe(FORM_8814_GAPS.lowerTaxableIncome);
    const higher = resolve(
      [anna, income("anna", { ...INTEREST_3000, higherTaxableIncome: true })],
      "married_filing_separately",
    );
    expect(higher.form8814Totals).toMatchObject({ kind: "figured", line15: 135 });
  });

  it("a joint return where the child lived with the couple is not asked; a joint return of a noncustodial parent and a new spouse is", () => {
    expect(
      resolve([dependent("anna"), income("anna", INTEREST_3000)]).missingInputs?.["form-8814"],
    ).toEqual([]);
    const away = dependent("anna", { monthsLivedWithYou: 3, form8332Release: true });
    const asked = resolve([away, income("anna", INTEREST_3000)]);
    expect(asked.missingInputs?.["form-8814"]).toContain(makeChildInvestmentIncomeFactKey("anna"));
    const stepparent = resolve([
      away,
      income("anna", { ...INTEREST_3000, spouseIsOtherParent: false }),
    ]);
    expect(stepparent.form8814Children).toBeUndefined();
    expect(stepparent.form8814BarredChildren?.[0]?.reason).toBe(FORM_8814_GAPS.notCustodialParent);
    const parents = resolve([
      away,
      income("anna", { ...INTEREST_3000, spouseIsOtherParent: true }),
    ]);
    expect(parents.form8814Totals).toMatchObject({ kind: "figured", line15: 135 });
  });

  it("a grandparent cannot elect for a grandchild", () => {
    const info = resolve([
      dependent("anna", { relationship: "Granddaughter" }),
      income("anna", INTEREST_3000),
    ]);
    expect(info.form8814Children).toBeUndefined();
    expect(info.form8814BarredChildren?.[0]?.reason).toBe(FORM_8814_GAPS.notParent);
  });
});

describe("join with FTB 3803: nominee amounts", () => {
  it("$500 of the child's $3,000 interest received as a nominee: line 1a is $2,500, so line 6 is $0", () => {
    const info = resolve([
      dependent("anna"),
      income("anna", { ...INTEREST_3000, nomineeInterest: 500 }),
    ]);
    expect(info.form8814Children?.[0]?.lines?.line1a).toBe(2500);
    expect(info.form8814Totals).toMatchObject({ kind: "figured", line12: 0 });
  });

  it("nominee dividends and capital gain distributions come off lines 2a and 3", () => {
    const info = resolve([
      dependent("anna"),
      income("anna", {
        ordinaryDividends: 3000,
        qualifiedDividends: 2000,
        capitalGainDistributions: 800,
        nomineeOrdinaryDividends: 400,
        nomineeCapitalGainDistributions: 300,
      }),
    ]);
    expect(info.form8814Children?.[0]?.lines?.line2a).toBe(2600);
    expect(info.form8814Children?.[0]?.lines?.line3).toBe(500);
  });
});

describe("join with FTB 3803: the child's joint return", () => {
  it("a child this return lists but does not claim (the qualifying child of a grandparent) is asked", () => {
    const away = dependent("anna", {
      monthsLivedWithYou: 5,
      form8332Release: false,
      qualifyingChildOfAnotherTaxpayer: true,
      grossIncome: 3000,
    });
    const facts = [away, income("anna", { ...INTEREST_3000, spouseIsOtherParent: true })];
    expect(resolve(facts).missingInputs?.["form-8814"]).toContain(
      makeChildInvestmentIncomeFactKey("anna"),
    );
    const answered = [
      away,
      income("anna", { ...INTEREST_3000, spouseIsOtherParent: true, filesJointReturn: false }),
    ];
    expect(resolve(answered).form8814Totals).toMatchObject({ kind: "figured", line15: 135 });
  });
});
