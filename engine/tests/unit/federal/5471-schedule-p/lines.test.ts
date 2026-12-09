/*
 * Schedule P (Form 5471) arithmetic: the published examples, then the limits
 * that need no source (a figured line equals its parts, column (k) adds the
 * columns, the 965(b) groups never carry a gain).
 */

import { describe, expect, it } from "vitest";
import type { PtepAccount, PtepDistribution } from "../../../../src/facts/index.js";
import {
  aggregatedLines,
  distributionExchangeGain,
  distributionOrderGaps,
  distributionsRow,
  partLines,
  section965aShare,
  statedLinesOf,
  totalColumn,
} from "../../../../src/federal/5471-schedule-p/lines.js";
import type { UnitsPerDollar } from "../../../../src/money.js";

const NONE = {};
const linesOf = (account: PtepAccount, line8: Record<string, number> = NONE) =>
  partLines(statedLinesOf(account, line8));

/* "1u = $1.30" as units per dollar. */
const ONE_THIRTY = (1 / 1.3) as UnitsPerDollar;

const distribution = (overrides: Partial<PtepDistribution>): PtepDistribution => ({
  group: "j",
  date: "2025-06-30",
  functionalCurrency: 100,
  dollarBasis: 100,
  ...overrides,
});

describe("IRS Practice Unit INT-T-221, Computation and Review of IRC 986(c) Gain or Loss", () => {
  it("LIFO method: 100u at $1.30 out of the 959(c)(1) account with a $100 basis is a $30 gain", () => {
    const gain = distributionExchangeGain(distribution({ group: "c" }), ONE_THIRTY, 1);
    expect(gain).toBeCloseTo(30, 2);
  });

  it("pooling method (Notice 88-71): the same 100u with a pooled basis of $110 is a $20 gain", () => {
    const gain = distributionExchangeGain(
      distribution({ group: "c", dollarBasis: 110 }),
      ONE_THIRTY,
      1,
    );
    expect(gain).toBeCloseTo(20, 2);
  });

  it("FR's Schedule P for 20x3 under LIFO: line 8 empties column (c) and leaves column (j)", () => {
    const distributions = [distribution({ group: "c" })];
    const partI = linesOf(
      { beginningBalance: { c: 100, j: 100 } },
      distributionsRow(distributions, (each) => each.functionalCurrency),
    );
    const partII = linesOf(
      { beginningBalance: { c: 100, j: 120 } },
      distributionsRow(distributions, (each) => each.dollarBasis),
    );
    expect(partI["8"]).toEqual({ c: -100 });
    expect(partI["12"]).toEqual({ c: 0, j: 100 });
    expect(totalColumn(partI["12"])).toBe(100);
    expect(partII["12"]).toEqual({ c: 0, j: 120 });
    expect(totalColumn(partII["12"])).toBe(120);
  });
});

describe("the Schedule P example (irs-5471-inst-2025::sec::schedule-p::b02)", () => {
  it("Corporation B reports $50x on line 7, column (h); Corporation A $20x", () => {
    const corporationB = linesOf({ reclassifiedFrom959c3: { h: 50 } });
    expect(corporationB["12"]).toEqual({ h: 50 });
    expect(totalColumn(corporationB["7"])).toBe(50);
    const corporationA = linesOf({ reclassifiedFrom959c3: { h: 20 } });
    expect(corporationA["12"]).toEqual({ h: 20 });
  });
});

describe("the Schedule J line 6 example, on Schedule P's lines 3 and 5 (irs-5471-inst-2025::sec::line-6-6::b01, b02)", () => {
  it("a $40 PTEP distribution from a lower-tier CFC and $4 of tax on it leave $36 in column (j)", () => {
    const part = linesOf({
      lowerTierDistributions: { j: 40 },
      adjustmentsBeforeInclusions: { j: -4 },
    });
    expect(part["6"]).toEqual({ j: 36 });
    expect(part["12"]).toEqual({ j: 36 });
  });
});

describe("the form's arithmetic", () => {
  const account: PtepAccount = {
    beginningBalance: { a: 10, f: 200, j: 500 },
    beginningAdjustments: { j: -5 },
    unsuspendedTaxes: { j: -7 },
    lowerTierDistributions: { j: 30 },
    nonrecognitionCarryover: { h: 12 },
    adjustmentsBeforeInclusions: { f: -3 },
    reclassifiedFrom959c3: { j: 90, h: 40 },
    reclassifiedTo959c1: { j: -25, c: 25 },
    usPropertyReclassified: { c: 60 },
    adjustmentsAfterInclusions: { h: -2 },
  };
  const part = linesOf(account, { j: -100 });

  it("line 1c combines 1a and 1b; line 6 combines 1c through 5; line 12 combines 6 through 11", () => {
    expect(part["1c"]).toEqual({ a: 10, f: 200, j: 495 });
    expect(part["6"]).toEqual({ a: 10, f: 197, h: 12, j: 518 });
    expect(part["12"]).toEqual({ a: 10, c: 85, f: 197, h: 50, j: 483 });
  });

  it("column (k) of every line adds its columns (a) through (j)", () => {
    expect(totalColumn(part["1a"])).toBe(710);
    expect(totalColumn(part["9"])).toBe(0);
    expect(totalColumn(part["12"])).toBe(10 + 85 + 197 + 50 + 483);
    expect(totalColumn(part["2"])).toBe(-7);
    expect(totalColumn(part["4"])).toBe(12);
  });

  it("a column with nothing stated stays blank, and so does its total", () => {
    expect(part["12"].b).toBeUndefined();
    expect(totalColumn(part["5"])).toBe(-3);
    expect(totalColumn(linesOf({})["12"])).toBeUndefined();
  });

  it("stated amounts round to whole units before they add", () => {
    const rounded = linesOf({ beginningBalance: { j: 100.4 }, beginningAdjustments: { j: 0.5 } });
    expect(rounded["1c"]).toEqual({ j: 101 });
  });

  it("line 8 adds a group's distributions with their cents and rounds once, as a negative number", () => {
    const row = distributionsRow(
      [
        distribution({ functionalCurrency: 10.4 }),
        distribution({ functionalCurrency: 10.4 }),
        distribution({ group: "f", functionalCurrency: 5 }),
      ],
      (each) => each.functionalCurrency,
    );
    expect(row).toEqual({ j: -21, f: -5 });
  });

  it("the TOTAL Schedule P adds each line and column of the others (irs-5471-inst-2025::sec::schedule-p::b05)", () => {
    const general = statedLinesOf({ beginningBalance: { j: 100, c: 5 } }, { j: -40 });
    const passive = statedLinesOf({ beginningBalance: { j: 30 } }, NONE);
    const total = partLines(aggregatedLines([general, passive]));
    expect(total["1a"]).toEqual({ c: 5, j: 130 });
    expect(total["8"]).toEqual({ j: -40 });
    expect(total["12"]).toEqual({ c: 5, j: 90 });
  });
});

describe("the section 986(c) gain or loss (irs-5471-inst-2025::sec::line-6::b01)", () => {
  it("is a loss when the pound fell after the inclusion", () => {
    const gain = distributionExchangeGain(distribution({ dollarBasis: 140 }), ONE_THIRTY, 1);
    expect(gain).toBeCloseTo(-10, 2);
  });

  it("the section 965(b) groups, columns (b) and (g), have none (Regs. 1.986(c)-1(c))", () => {
    expect(distributionExchangeGain(distribution({ group: "b" }), ONE_THIRTY, 1)).toBe(0);
    expect(distributionExchangeGain(distribution({ group: "g" }), ONE_THIRTY, 1)).toBe(0);
  });

  it("the section 965(a) groups, columns (a) and (f), keep the share the 965(c) deduction leaves (Regs. 1.986(c)-1(b))", () => {
    const share = section965aShare({ inclusionAmount: 1000, deductionAmount: 557 });
    expect(share).toBeCloseTo(0.443, 6);
    const gain = distributionExchangeGain(distribution({ group: "f" }), ONE_THIRTY, share);
    expect(gain).toBeCloseTo(30 * 0.443, 6);
    expect(distributionExchangeGain(distribution({ group: "a" }), ONE_THIRTY, share)).toBeCloseTo(
      30 * 0.443,
      6,
    );
  });

  it("a U.S. dollar corporation passes no rate: the distribution is its own dollar value", () => {
    expect(distributionExchangeGain(distribution({ dollarBasis: 100 }), undefined, 1)).toBe(0);
    expect(distributionExchangeGain(distribution({ dollarBasis: 90 }), undefined, 1)).toBe(10);
  });
});

describe("IRC 959(c) distribution ordering and balance checks (distributionOrderGaps)", () => {
  it("flags drawing from (c)(2) group (g) while (c)(1) group (c) has an unexhausted positive balance", () => {
    const partI = linesOf({ beginningBalance: { c: 100, g: 100 } }, { g: -100 });
    const gaps = distributionOrderGaps(partI);
    expect(gaps.g?.unsupported).toBe(true);
    expect(gaps.c).toBeUndefined();
  });

  it("allows drawing from (c)(2) once all positive (c)(1) balances are exhausted", () => {
    const partI = linesOf({ beginningBalance: { c: 100, g: 100 } }, { c: -100, g: -50 });
    expect(distributionOrderGaps(partI)).toEqual({});
  });

  it("flags distributing more than a group's available balance (line 6 + line 7)", () => {
    const partI = linesOf(
      { beginningBalance: { j: 100 }, reclassifiedFrom959c3: { j: 50 } },
      { j: -160 },
    );
    expect(distributionOrderGaps(partI).j?.unsupported).toBe(true);
  });
});
