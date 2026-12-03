/*
 * Form 8889 arithmetic (federal/8889/lines.ts): every published example with
 * numbers (Pub. 969 and the 8889 instructions), then the limits. Block ids are
 * in irs-pub-969-2025 unless named.
 */

import { describe, expect, it } from "vitest";
import {
  LIMITS_2024,
  LIMITS_2025,
  lastMonthRuleExcess,
  line17bTax,
  line21Tax,
  line3Limit,
  line3Worksheet,
  line6Split,
  line7Additional,
  twentyPercentSubject,
  type CoverageYear,
} from "../../../../src/federal/8889/lines.js";

const year = (overrides: Partial<CoverageYear>): CoverageYear => ({
  eligibleMonths: 12,
  familyMonths: 0,
  age55: false,
  married: false,
  ...overrides,
});

describe("Pub. 969 Example 1 (::limit-on-contributions::b03, b04): eligible on December 1 only", () => {
  const december = year({ eligibleMonths: 1, familyMonths: 1 });

  it("the worksheet gives $8,550 for December and a limitation of $712.50", () => {
    expect(line3Worksheet(december)).toBe(712.5);
  });

  it("the last-month rule lets the person contribute $8,550", () => {
    expect(line3Limit({ ...december, decemberCoverage: "family" })).toBe(8550);
  });

  it("failing the testing period includes $7,837.50 ($8,550 − $712.50)", () => {
    const excess = lastMonthRuleExcess(
      { contributed: 8550, selfOnlyMonths: 0, familyMonths: 1, familyShare: 1, age55: false },
      LIMITS_2025,
    );
    expect(excess).toBe(7837.5);
  });
});

describe("Pub. 969 Example 2 (::b04, b05): self-only to November, family from then", () => {
  const changed = year({ eligibleMonths: 12, familyMonths: 2 });

  it("the worksheet totals $60,100 and the limitation is $5,008.33", () => {
    expect(line3Worksheet(changed) * 12).toBe(60100);
    expect(line3Worksheet(changed)).toBeCloseTo(5008.33, 2);
  });

  it("family coverage on December 1 gives $8,550 for 2025 (::b02)", () => {
    expect(line3Limit({ ...changed, decemberCoverage: "family" })).toBe(8550);
  });

  it("failing the testing period includes $3,541.67", () => {
    const excess = lastMonthRuleExcess(
      { contributed: 8550, selfOnlyMonths: 10, familyMonths: 2, familyShare: 1, age55: false },
      LIMITS_2025,
    );
    expect(excess).toBeCloseTo(3541.67, 2);
  });
});

describe("Pub. 969 Enrolled in Medicare example (::b08): 65 in July, self-only", () => {
  it("the limit is $2,650 ($5,300 × 6 ÷ 12)", () => {
    expect(line3Limit(year({ eligibleMonths: 6, age55: true }))).toBe(2650);
  });
});

describe("Pub. 969 Additional contribution (::b06) and Rules for married people (::b07)", () => {
  it("self-only at 55 can contribute up to $5,300", () => {
    expect(line3Limit(year({ age55: true }))).toBe(5300);
  });

  it("both spouses 55 under family coverage: no more than $10,550 together", () => {
    const each = year({ familyMonths: 12, age55: true, married: true });
    const line3 = line3Limit(each);
    const total =
      line6Split(line3, 0, each, 0.5) +
      (line7Additional(each) ?? 0) +
      line6Split(line3, 0, each, 0.5) +
      (line7Additional(each) ?? 0);
    expect(line3).toBe(8550);
    expect(total).toBe(10550);
  });
});

describe("8889 instructions, the stated amounts", () => {
  it("line 3: $4,300 self-only and $8,550 family for a full year (irs-8889-inst-2025::sec::line-3::b01, rule 3)", () => {
    expect(line3Limit(year({}))).toBe(4300);
    expect(line3Limit(year({ familyMonths: 12 }))).toBe(8550);
  });

  it("the chart: $9,550 for an unmarried family filer at 55 (::figure-line-3-limitation-chart::b01)", () => {
    expect(line3Limit(year({ familyMonths: 12, age55: true }))).toBe(9550);
  });

  it("line 3 leaves out the $1,000 for a married family filer: it is on line 7 (::line-3::b03)", () => {
    const married = year({ familyMonths: 12, age55: true, married: true });
    expect(line3Limit(married)).toBe(8550);
    expect(line7Additional(married)).toBe(1000);
  });

  it("line 7: $1,000 × months ÷ 12 (::additional-contribution-amount-worksheet::b01)", () => {
    expect(
      line7Additional(year({ eligibleMonths: 9, familyMonths: 9, age55: true, married: true })),
    ).toBe(750);
  });

  it("line 7 under the last-month rule with family on December 1 counts every month", () => {
    const lastMonth = year({ eligibleMonths: 1, familyMonths: 1, age55: true, married: true });
    expect(line7Additional({ ...lastMonth, decemberCoverage: "family" })).toBe(1000);
  });

  it("line 7 is blank for an unmarried filer, under 55, or with no family month (::line-7::b01)", () => {
    expect(line7Additional(year({ familyMonths: 12, age55: true }))).toBeUndefined();
    expect(line7Additional(year({ familyMonths: 12, married: true }))).toBeUndefined();
    expect(line7Additional(year({ age55: true, married: true }))).toBeUndefined();
  });

  it("decision 8889-1: a married filer's self-only months keep the $1,000 on line 3", () => {
    const mixed = year({ familyMonths: 6, age55: true, married: true });
    // (6 × $8,550 + 6 × $5,300) ÷ 12.
    expect(line3Limit(mixed)).toBe(6925);
    expect(line7Additional(mixed)).toBe(500);
  });
});

describe("Line 6, the family limit split (irs-8889-inst-2025::sec::line-6::b01, b02)", () => {
  const family = year({ familyMonths: 12, married: true });

  it("family every month: an equal split of line 5", () => {
    expect(line6Split(8550, 0, family, 0.5)).toBe(4275);
  });

  it("an agreed allocation, such as nothing to one spouse", () => {
    expect(line6Split(8550, 0, family, 0)).toBe(0);
    expect(line6Split(8550, 0, family, 1)).toBe(8550);
  });

  it("not family every month: the four steps", () => {
    const partial = year({ familyMonths: 6, married: true });
    // Step 1: 8,550 × 6 ÷ 12 = 4,275; Step 3: half = 2,137.50; Step 4: 4,300 × 6 ÷ 12 = 2,150.
    expect(line6Split(line3Limit(partial), 0, partial, 0.5)).toBe(4288);
  });

  it("the steps subtract line 4 before the split", () => {
    const partial = year({ familyMonths: 6, married: true });
    // Step 1: 4,275 − 1,000 = 3,275; half = 1,637.50; plus 2,150.
    expect(line6Split(0, 1000, partial, 0.5)).toBe(3788);
  });

  it("a share of 1 on the steps equals line 5", () => {
    const partial = year({ familyMonths: 6, married: true });
    expect(line6Split(line3Limit(partial), 0, partial, 1)).toBe(line3Limit(partial));
  });
});

describe("Lines 17a and 17b (irs-8889-inst-2025::sec::exceptions-to-the-additional-20-tax::b01)", () => {
  const none = { age65: "not_reached" as const, disabled: false };

  it("no exception: 20% of line 16", () => {
    expect(twentyPercentSubject(1100, none)).toEqual({ subject: 1100, excepted: false });
    expect(line17bTax(1100)).toBe(220);
  });

  it("65 before 2025: the box, and no tax", () => {
    expect(twentyPercentSubject(855, { ...none, age65: "before_year" })).toEqual({
      subject: 0,
      excepted: true,
    });
    expect(line17bTax(0)).toBeUndefined();
  });

  it("65 during 2025: the tax on the part paid before the birthday", () => {
    const during = { ...none, age65: "during_year" as const, taxableBeforeException: 700 };
    expect(twentyPercentSubject(1100, during)).toEqual({ subject: 700, excepted: true });
  });

  it("the part before the exception waits while unstated, and never exceeds line 16", () => {
    expect(twentyPercentSubject(1100, { ...none, disabled: true }).subject).toBeUndefined();
    const all = { ...none, disabled: true, taxableBeforeException: 5000 };
    expect(twentyPercentSubject(1100, all)).toEqual({ subject: 1100, excepted: false });
  });

  it("disabled before 2025: 0 before the exception, the box, no tax", () => {
    const disabled = { ...none, disabled: true, taxableBeforeException: 0 };
    expect(twentyPercentSubject(400, disabled)).toEqual({ subject: 0, excepted: true });
  });

  it("nothing taxable: no box and no tax", () => {
    expect(twentyPercentSubject(0, { ...none, age65: "before_year" })).toEqual({
      subject: 0,
      excepted: false,
    });
  });

  it("the tax rounds to the dollar", () => {
    expect(line17bTax(1102.5)).toBe(221);
  });
});

describe("Part III (irs-8889-inst-2025::sec::line-18::b01, ::line-19::b01)", () => {
  it("line 18 with the 2024 limits: half the family limit plus $1,000, for December only", () => {
    const excess = lastMonthRuleExcess(
      { contributed: 5150, selfOnlyMonths: 0, familyMonths: 1, familyShare: 0.5, age55: true },
      LIMITS_2024,
    );
    expect(excess).toBeCloseTo(4720.83, 2);
  });

  it("line 18 is never below 0", () => {
    const excess = lastMonthRuleExcess(
      { contributed: 100, selfOnlyMonths: 6, familyMonths: 0, familyShare: 1, age55: false },
      LIMITS_2024,
    );
    expect(excess).toBe(0);
  });

  it("line 21 is 10% of line 20, blank at 0", () => {
    expect(line21Tax(6721)).toBe(672);
    expect(line21Tax(6725)).toBe(673);
    expect(line21Tax(0)).toBeUndefined();
  });
});
