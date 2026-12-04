/*
 * The law audit's FTB 3803 findings (docs/law-audit/forms/3803.md): the
 * election child by child (F1), the parent's and the child's conditions (F2),
 * a fund's U.S. obligation dividends (F3), nominee amounts (F4) and the
 * header's names on a joint California return of partners (F5).
 */

import { describe, expect, it } from "vitest";
import {
  makeChildInvestmentIncomeFactKey,
  makeDependentFactKey,
  type ChildInvestmentIncomeFactValue,
  type DependentFactValue,
} from "../../../../../src/facts/index.js";
import { makeResolverInputs } from "../../../../../src/resolverInputs.js";
import { headerBindings } from "../../../../../src/state/ca/3803/bindings.js";
import type { Form3803FilingInfo } from "../../../../../src/state/ca/3803/filingInfo.js";
import { form3803InputsOf, form3803Lines } from "../../../../../src/state/ca/3803/lines.js";
import { PARENT_GAPS } from "../../../../../src/state/ca/3803/parentConditions.js";
import { resolve3803Info } from "../../../../../src/state/ca/3803/resolveInfo.js";

type Fact = { key: string; category: string; value: unknown };
type Decision = { decisionKey: string; decision: unknown };

const decision = (decisionKey: string, value: unknown): Decision => ({
  decisionKey,
  decision: value,
});
const ELECTION = decision("decisions.scope.must_file_3803", true);
const FILES_540 = decision("decisions.scope.must_file_ca_540", true);
const status = (value: string) => decision("decisions.scope.filing_status", value);

const dependent = (slug: string, value: Partial<DependentFactValue> = {}): Fact => ({
  key: makeDependentFactKey(slug),
  category: "dependents",
  value: {
    firstName: slug,
    lastName: "Doe",
    relationship: "Daughter",
    ssn: "400000901",
    dob: "06/15/2012",
    monthsLivedWithYou: 12,
    ...value,
  },
});

const ANSWERS = { hadOtherIncome: false, californiaEstimatedTaxPaid: false };

const income = (slug: string, value: ChildInvestmentIncomeFactValue): Fact => ({
  key: makeChildInvestmentIncomeFactKey(slug),
  category: "dependents",
  value: { ...ANSWERS, ...value },
});

const resolve = (facts: Fact[], filingStatus = "married_filing_jointly") =>
  resolve3803Info(
    makeResolverInputs({ facts, decisions: [ELECTION, FILES_540, status(filingStatus)] }),
  );

/* The finding's two children: A with $2,500 of interest, B with $4,000. */
const CHILD_A = income("anna", { taxableInterest: 2500 });
const CHILD_B = income("ben", { taxableInterest: 4000 });

describe("3803-F1: the election child by child (::c-how-to-make-the-election::b01)", () => {
  it("a child marked not elected gets no form, and the other child's totals stand", () => {
    const notB = income("ben", { taxableInterest: 4000, notElectedOnFtb3803: true });
    const info = resolve([dependent("anna"), CHILD_A, dependent("ben"), notB]);
    expect(info.form3803Children?.map((child) => child.factKey)).toEqual([CHILD_A.key]);
    /* A: line 4 2,500, line 6 0, line 9 1% of 1,150 = 11.50 → 12. B's $1,300 and $14 stay off. */
    expect(info.form3803Totals).toEqual({ kind: "figured", line6: 0, line9: 12 });
  });

  it("with both elected, lines 6 and 9 add both", () => {
    const info = resolve([dependent("anna"), CHILD_A, dependent("ben"), CHILD_B]);
    expect(info.form3803Totals).toEqual({ kind: "figured", line6: 1300, line9: 26 });
  });

  it("a child who fails a condition does not block the other child's totals", () => {
    const otherIncome = income("ben", { taxableInterest: 4000, hadOtherIncome: true });
    const info = resolve([dependent("anna"), CHILD_A, dependent("ben"), otherIncome]);
    expect(info.form3803Totals).toEqual({ kind: "figured", line6: 0, line9: 12 });
    expect(info.form3803NotElected?.map((child) => child.factKey)).toEqual([otherIncome.key]);
  });

  it("an election that reaches no child files no form", () => {
    const notB = income("ben", { taxableInterest: 4000, notElectedOnFtb3803: true });
    const info = resolve([dependent("ben"), notB]);
    expect(info.mustFile?.["form-3803"]?.value).toBe(false);
    expect(info.childIncomeLine8z).toBeUndefined();
  });
});

describe("3803-F2: which parent may elect, and the child's joint return", () => {
  const facts = [dependent("ben"), CHILD_B];

  it("a separate return asks whether the filer had the higher taxable income", () => {
    const info = resolve(facts, "married_filing_separately");
    expect(info.missingInputs?.["form-3803"]).toEqual([CHILD_B.key]);
    expect(info.form3803Totals).toEqual({ kind: "waits" });
  });

  it("the spouse with the lower taxable income cannot elect", () => {
    const lower = income("ben", { taxableInterest: 4000, higherCaliforniaTaxableIncome: false });
    const info = resolve([dependent("ben"), lower], "married_filing_separately");
    expect(info.mustFile?.["form-3803"]?.value).toBe(false);
    expect(info.form3803NotElected?.[0]?.reason).toBe(PARENT_GAPS.lowerIncomeSeparate);
    const higher = income("ben", { taxableInterest: 4000, higherCaliforniaTaxableIncome: true });
    expect(resolve([dependent("ben"), higher], "married_filing_separately").form3803Totals).toEqual(
      { kind: "figured", line6: 1300, line9: 14 },
    );
  });

  it("an unmarried parent who is not the custodial parent cannot elect", () => {
    const info = resolve([dependent("ben", { monthsLivedWithYou: 3 }), CHILD_B], "single");
    expect(info.form3803NotElected?.[0]?.reason).toBe(PARENT_GAPS.notCustodial);
  });

  it("an unmarried custodial parent is asked whether the other parent lived with them", () => {
    expect(resolve(facts, "head_of_household").missingInputs?.["form-3803"]).toEqual([CHILD_B.key]);
    const alone = income("ben", { taxableInterest: 4000, livedWithOtherParent: false });
    expect(resolve([dependent("ben"), alone], "head_of_household").form3803Totals?.kind).toBe(
      "figured",
    );
    const together = income("ben", {
      taxableInterest: 4000,
      livedWithOtherParent: true,
      higherCaliforniaTaxableIncome: false,
    });
    expect(resolve([dependent("ben"), together], "single").form3803NotElected?.[0]?.reason).toBe(
      PARENT_GAPS.lowerIncomeTogether,
    );
  });

  it("a joint return asks nothing more for a claimed dependent", () => {
    expect(resolve(facts).missingInputs?.["form-3803"]).toEqual([]);
  });

  it("a child the return does not claim is asked about a joint return, which ends the election", () => {
    const released = dependent("ben", { releasedToNoncustodialParent: true });
    expect(resolve([released, CHILD_B]).missingInputs?.["form-3803"]).toEqual([CHILD_B.key]);
    const joint = income("ben", { taxableInterest: 4000, filesJointReturn: true });
    expect(resolve([released, joint]).form3803NotElected?.[0]?.reason).toBe(
      PARENT_GAPS.jointReturn,
    );
  });
});

describe("3803-F3: a fund's U.S. obligation dividends go on line 1b (R&TC 17145(c))", () => {
  it("$4,000 of Treasury fund dividends leave line 2 and go on line 1b", () => {
    const inputs = form3803InputsOf({
      taxableInterest: 3000,
      ordinaryDividends: 4000,
      usObligationDividends: 4000,
    });
    expect(inputs).toMatchObject({ line1a: 3000, line1b: 4000, line2: 0 });
    /* Line 4: 3,000; line 6: 300 rather than 4,300. */
    expect(form3803Lines(inputs).partI?.line6).toBe(300);
  });
});

describe("3803-F4: nominee amounts stay off lines 1a, 2 and 3", () => {
  it("$1,000 of $3,700 interest received as a nominee: line 1a 2,700, line 6 0, line 9 $14", () => {
    const lines = form3803Lines(form3803InputsOf({ taxableInterest: 3700, nomineeInterest: 1000 }));
    expect(lines.line1a).toBe(2700);
    expect(lines.partI).toBeUndefined();
    expect(lines.line9).toBe(14);
  });

  it("nominee dividends and capital gain distributions leave lines 2 and 3", () => {
    const inputs = form3803InputsOf({
      ordinaryDividends: 3000,
      nomineeOrdinaryDividends: 500,
      capitalGainDistributions: 800,
      nomineeCapitalGainDistributions: 800,
    });
    expect(inputs).toMatchObject({ line2: 2500, line3: undefined });
  });
});

describe("3803-F5: the header names both partners on a joint California return", () => {
  it("uses the California filing status", () => {
    const info = {
      filingStatus: "single",
      californiaFilingStatus: "married_filing_jointly",
      taxpayerFirstName: "Ana",
      taxpayerLastName: "Doe",
      spouseFirstName: "Rae",
      spouseLastName: "Lin",
    } as unknown as Form3803FilingInfo;
    const name = headerBindings["0.header.taxpayer_name"]!;
    expect(name({} as Parameters<typeof name>[0], info)).toBe("Ana Doe & Rae Lin");
  });
});
