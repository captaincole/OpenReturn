/* Source: irs-4952-form-2025::sec::who-must-file::b01 (the exception to filing Form 4952). */

import { describe, expect, it } from "vitest";
import {
  INVESTMENT_INTEREST_KEYS,
  makeInterestFactKey,
  makeSavingsBondCashedFactKey,
  makeSavingsBondExpenseFactKey,
} from "../../../../src/facts/index.js";
import { resolve4952Info } from "../../../../src/federal/4952/resolveInfo.js";
import { makeResolverInputs } from "../../../../src/resolverInputs.js";

type Fact = { key: string; category: string; value: unknown };

const interest: Fact = {
  key: makeInterestFactKey("bank"),
  category: "investment_income",
  value: { payerName: "Bank", box1: 5000 },
};
const answer = (key: string, value: number): Fact => ({
  key,
  category: "investment_income",
  value,
});
const expense = answer(INVESTMENT_INTEREST_KEYS.expensePaid, 650);

const resolve = (facts: Fact[]) => resolve4952Info(makeResolverInputs({ facts, decisions: [] }));

describe("resolve4952Info", () => {
  it("skips the form when income beats the expense with no carryover and no other expenses", () => {
    const info = resolve([
      interest,
      expense,
      answer(INVESTMENT_INTEREST_KEYS.disallowedCarryover, 0),
      answer(INVESTMENT_INTEREST_KEYS.investmentExpenses, 0),
    ]);
    expect(info.mustFile?.["form-4952"]?.value).toBe(false);
    expect(info.noFormException).toBe(true);
  });

  it("files while the carryover or the other expenses are unanswered, and asks for them", () => {
    const info = resolve([interest, expense]);
    expect(info.mustFile?.["form-4952"]?.value).toBe(true);
    expect(info.noFormException).toBe(false);
    expect(info.missingInputs?.["form-4952"]).toEqual([
      INVESTMENT_INTEREST_KEYS.disallowedCarryover,
      INVESTMENT_INTEREST_KEYS.electedQualifiedDividendsAndGain,
      INVESTMENT_INTEREST_KEYS.investmentExpenses,
    ]);
  });

  it("files when a carryover comes in from last year", () => {
    const info = resolve([
      interest,
      expense,
      answer(INVESTMENT_INTEREST_KEYS.disallowedCarryover, 650),
      answer(INVESTMENT_INTEREST_KEYS.investmentExpenses, 0),
    ]);
    expect(info.mustFile?.["form-4952"]?.value).toBe(true);
  });

  it("does not file with no expense and no carryover", () => {
    expect(resolve([interest]).mustFile?.["form-4952"]?.value).toBe(false);
  });
});

/*
 * 4952-F4: interest that Form 8815 excludes is not income (26 U.S.C. 135(a)),
 * so it does not count toward the exception's "investment income from interest
 * and ordinary dividends". $5,000 of savings bond interest in box 3, all of it
 * on a qualified bond cashed for $20,000 of tuition, and $3,000 of margin interest.
 */
describe("4952-F4: the exception leaves out savings bond interest Form 8815 can exclude", () => {
  const bondInterest: Fact = {
    key: makeInterestFactKey("treasury-direct"),
    category: "investment_income",
    value: { payerName: "TreasuryDirect", box3: 5000 },
  };
  const bond: Fact = {
    key: makeSavingsBondCashedFactKey("ee-2012"),
    category: "education",
    value: {
      series: "EE",
      format: "electronic",
      issueDate: "2012-03-01",
      faceValue: 10000,
      proceeds: 15000,
      ownerQualifies: true,
    },
  };
  const tuition: Fact = {
    key: makeSavingsBondExpenseFactKey("tuition"),
    category: "education",
    value: {
      studentName: "Pat Doe",
      institutionName: "State University",
      institutionAddress: "1 College Way, Reno, NV 89557",
      qualifiedExpenses: 20000,
    },
  };
  const noOtherAnswers = [
    answer(INVESTMENT_INTEREST_KEYS.expensePaid, 3000),
    answer(INVESTMENT_INTEREST_KEYS.disallowedCarryover, 0),
    answer(INVESTMENT_INTEREST_KEYS.investmentExpenses, 0),
  ];

  it("files when the excludable interest leaves the expense uncovered", () => {
    const info = resolve([bondInterest, bond, tuition, ...noOtherAnswers]);
    expect(info.noFormException).toBe(false);
    expect(info.mustFile?.["form-4952"]?.value).toBe(true);
  });

  it("keeps the exception without Form 8815", () => {
    const info = resolve([bondInterest, ...noOtherAnswers]);
    expect(info.noFormException).toBe(true);
  });
});
