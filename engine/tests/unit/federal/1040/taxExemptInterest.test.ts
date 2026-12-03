/*
 * Source: 2025 Form 1040 instructions, line 2a
 * (irs-1040-inst-2025::sec::line-2a::b01): exempt-interest dividends from Form
 * 1099-DIV box 12 go on line 2a, and a tax-exempt bond bought at a premium
 * reports only the interest less the amortized premium (Form 1099-INT box 13;
 * cfr-26-2025::sec::s1.171-2::a-4-ii, the excess is a nondeductible loss).
 */

import { describe, expect, it } from "vitest";
import { makeDividendFactKey, makeInterestFactKey } from "../../../../src/facts/index.js";
import type { Form1040FilingInfo } from "../../../../src/federal/1040/filingInfo.js";
import { line2a } from "../../../../src/federal/1040/income.js";
import { investmentIncomeFloor } from "../../../../src/federal/schedule-eic/possible.js";
import { resolveFilingInfo } from "../../../../src/filingInfo.js";
import { makeResolverInputs } from "../../../../src/resolverInputs.js";

type Fact = { key: string; value: unknown };

const facts = (rows: Fact[]) => rows.map((row) => ({ ...row, category: "investment_income" }));

const decisions = [{ decisionKey: "decisions.scope.filing_status", decision: "single" }];

const lineOf = (rows: Fact[]) =>
  line2a(undefined, resolveFilingInfo({ facts: facts(rows), decisions }) as Form1040FilingInfo);

const interest = (slug: string, value: Record<string, number>): Fact => ({
  key: makeInterestFactKey(slug),
  value: { payerName: slug, ...value },
});

const dividends = (slug: string, value: Record<string, number>): Fact => ({
  key: makeDividendFactKey(slug),
  value: { payerName: slug, ...value },
});

describe("1040-F25: Form 1099-DIV box 12 exempt-interest dividends", () => {
  it("adds box 12 to line 2a with no Form 1099-INT", () => {
    expect(lineOf([dividends("fund", { box1a: 300, box12: 2000 })])).toBe(2000);
  });

  it("adds box 12 to Form 1099-INT box 8", () => {
    expect(
      lineOf([interest("bank", { box1: 50, box8: 400 }), dividends("fund", { box12: 2000 })]),
    ).toBe(2400);
  });

  it("leaves line 2a blank for dividends with no box 12", () => {
    expect(lineOf([dividends("fund", { box1a: 300 })])).toBeUndefined();
  });
});

describe("1040-F26: Form 1099-INT box 13 bond premium on tax-exempt bonds", () => {
  it("reports box 8 less box 13: $2,000 less $500 is $1,500", () => {
    expect(lineOf([interest("broker", { box8: 2000, box13: 500 })])).toBe(1500);
  });

  it("nets each form to 0 at least: premium above the interest is a nondeductible loss", () => {
    expect(
      lineOf([interest("broker", { box8: 100, box13: 300 }), interest("bank", { box8: 700 })]),
    ).toBe(700);
  });

  it("the EIC's investment income floor counts the same line 2a", () => {
    const inputs = makeResolverInputs({
      facts: facts([
        interest("broker", { box8: 2000, box13: 500 }),
        dividends("fund", { box12: 1000 }),
      ]),
      decisions,
    });
    expect(investmentIncomeFloor(inputs)).toBe(2500);
  });
});
