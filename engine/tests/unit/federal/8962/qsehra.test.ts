/*
 * Form 8962 column (e) with a QSEHRA (law audit 8962-F1): Pub. 974 Worksheet N
 * (affordability) and Worksheet Q (the reduction), with the finding's example.
 */

import { describe, expect, it } from "vitest";
import type { QsehraMonth } from "../../../../src/facts/index.js";
import {
  annualQsehraCredit,
  monthlyQsehraCredit,
  qsehraAffordable,
} from "../../../../src/federal/8962/qsehra.js";

const month = (number: number, slcsp: number): QsehraMonth => ({
  month: number,
  permittedBenefit: 400,
  selfOnlyPermittedBenefit: 400,
  selfOnlySlcspPremium: slcsp,
});
const months = (count: number, slcsp: number) =>
  Array.from({ length: count }, (_, index) => month(index + 1, slcsp));

// Line 3 of $30,000: Worksheet N line 4 is $30,000 × 0.0902 / 12 = $225.50.
const INCOME = 30_000;

describe("Worksheet N: affordability", () => {
  it("is affordable when line 4 is at least line 8", () => {
    expect(qsehraAffordable(month(1, 625.5), INCOME)).toBe(true); // line 8 = $225.50
    expect(qsehraAffordable(month(1, 626), INCOME)).toBe(false); // line 8 = $226
  });
});

describe("line 11, column (e)", () => {
  it("an unaffordable $400 a month all year: $6,000 less $4,800 is $1,200", () => {
    expect(annualQsehraCredit(months(12, 900), 6000, INCOME)).toBe(1200);
  });

  it("an affordable QSEHRA all year: -0-", () => {
    expect(annualQsehraCredit(months(12, 600), 6000, INCOME)).toBe(0);
  });

  it("six unaffordable months: $6,000 less 6 × $400 is $3,600", () => {
    expect(annualQsehraCredit(months(6, 900), 6000, INCOME)).toBe(3600);
  });

  it("six affordable months: Worksheet N lines 10–13, $6,000 less 6 × $500 is $3,000", () => {
    expect(annualQsehraCredit(months(6, 600), 6000, INCOME)).toBe(3000);
  });

  it("a benefit above the monthly credit takes the credit only: Part II line 6", () => {
    // $2,400 a year is $200 a month, below the $400 benefit: 12 × $200 comes off.
    expect(annualQsehraCredit(months(12, 900), 2400, INCOME)).toBe(0);
  });
});

describe("lines 12–23, column (e)", () => {
  it("an unaffordable month: $500 less $400 is $100", () => {
    expect(monthlyQsehraCredit(month(3, 900), 500, INCOME)).toBe(100);
  });

  it("an affordable month: -0-", () => {
    expect(monthlyQsehraCredit(month(3, 600), 500, INCOME)).toBe(0);
  });

  it("not below -0-", () => {
    expect(monthlyQsehraCredit(month(3, 900), 300, INCOME)).toBe(0);
  });
});
