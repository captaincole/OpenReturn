/*
 * The high-taxed income test groups passive income by withholding rate, not
 * by country (law audit 1116-F13): "All passive income received during the
 * taxable year that is subject to a withholding tax of fifteen percent or
 * greater shall be treated as one item of income" (cfr-26-2025::sec::s1.904-4::c-3-i),
 * less than 15% another (c-3-ii), and no tax another (c-3-iii); the Form 1116
 * instructions send the reader there (irs-1116-inst-2025::sec::specific-instructions::b03).
 * Deductions are apportioned to each group, and a group's excess deductions
 * reduce the others (c-2-i, c-2-ii).
 */

import { describe, expect, it } from "vitest";
import {
  highTaxedGroups,
  partIColumn,
  type SharedDeductions,
} from "../../../../src/federal/1116/partI.js";
import type { ForeignTaxSource } from "../../../../src/federal/1116/sources.js";

const source = (value: Partial<ForeignTaxSource>): ForeignTaxSource => ({
  factKey: "account.test.dividends",
  payer: "Test",
  country: "France",
  category: "passive",
  incomeKind: "dividends",
  grossIncome: 1000,
  foreignTaxPaid: 0,
  onPayeeStatement: true,
  ...value,
});

/* No deductions to apportion: line 6 is 0. */
const none: SharedDeductions = { line3a: 0, line3b: 0, line3e: 100000, homeMortgageInterest: 0 };

const columnOf = (sources: ForeignTaxSource[], shared = none) => ({
  column: partIColumn(sources, shared, undefined),
  sources,
});

describe("high-taxed income by group", () => {
  it("the audit's case: $1,000 of untaxed interest and $1,000 of dividends taxed $450 in one country", () => {
    const interest = source({ factKey: "a.interest", incomeKind: "interest" });
    const dividends = source({ factKey: "a.dividends", foreignTaxPaid: 450 });
    // The group taxed at 15% or more is $1,000 with $450 of tax: more than 37%.
    expect(highTaxedGroups([columnOf([interest, dividends])], 0.37)).toBe(true);
  });

  it("two countries at 25% and 50% of small income: one group, not high-taxed together", () => {
    // Country A: $3,000 taxed $750. Country B: $500 taxed $250. Group: $3,500 taxed $1,000 (28.6%).
    const first = source({ country: "Germany", grossIncome: 3000, foreignTaxPaid: 750 });
    const second = source({ country: "Italy", grossIncome: 500, foreignTaxPaid: 250 });
    expect(highTaxedGroups([columnOf([first]), columnOf([second])], 0.37)).toBe(false);
  });

  it("a group under 15% is its own item", () => {
    const low = source({ grossIncome: 1000, foreignTaxPaid: 100 });
    expect(highTaxedGroups([columnOf([low])], 0.37)).toBe(false);
  });

  it("deductions apportioned to the group lower its income", () => {
    // $1,000 taxed $300 (30%); line 3g takes $250 of it: 300 > 37% × 750 = 277.50.
    const taxed = source({ grossIncome: 1000, foreignTaxPaid: 300 });
    const shared = { line3a: 25000, line3b: 0, line3e: 100000, homeMortgageInterest: 0 };
    expect(highTaxedGroups([columnOf([taxed], shared)], 0.37)).toBe(true);
    expect(highTaxedGroups([columnOf([taxed])], 0.37)).toBe(false);
  });

  it("a group's excess deductions reduce the other groups", () => {
    // Untaxed $1,000 with $1,500 of its own expenses: $500 excess comes off the taxed group.
    const untaxed = source({
      factKey: "b.interest",
      grossIncome: 1000,
      definitelyRelatedExpenses: 1500,
    });
    const taxed = source({ factKey: "b.dividends", grossIncome: 1000, foreignTaxPaid: 300 });
    expect(highTaxedGroups([columnOf([untaxed, taxed])], 0.37)).toBe(true);
  });
});
