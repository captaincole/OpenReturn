/*
 * FTB 3808 arithmetic. Each published example of the 2025 booklet
 * (ca-3808-booklet-2025) is a test named by its section; then limit tests
 * that need no source: totals equal their parts, the credit never passes its
 * limits, and each edge.
 */

import { describe, expect, it } from "vitest";
import {
  BUSINESS_CREDIT_LIMIT,
  MEA_CREDIT_CODE,
  WHOLLY_WITHIN_MEA,
  apportioned,
  averageApportionment,
  creditOffered,
  isQualifyingMeaSicCode,
  meaBusinessIncome,
  scheduleZPartI,
  scheduleZPartII,
} from "../../../../../src/state/ca/3808/lines.js";

/* A flat 10% stand-in for the tax table, so the arithmetic is easy to read. */
const tenPercent = (amount: number) => amount / 10;

describe("booklet examples with numbers", () => {
  it("corporations-filing-a-combined-report::b03: A 100%, B 73.33% and $183,325", () => {
    const corporationA = averageApportionment([
      { california: 1_000_000, lambra: 1_000_000 },
      { california: 800_000, lambra: 800_000 },
    ]);
    const corporationB = averageApportionment([
      { california: 1_200_000, lambra: 800_000 },
      { california: 1_000_000, lambra: 800_000 },
    ]);
    expect(corporationA).toBe(1);
    expect(corporationB).toBe(0.7333);
    expect(meaBusinessIncome([apportioned(228_000, corporationA)])).toBe(228_000);
    expect(meaBusinessIncome([apportioned(250_000, corporationB)])).toBe(183_325);
  });

  it("part-i-computation-of-credit-limitations::b03: the Andersons' $156,000", () => {
    const rows = [
      apportioned(100_000, 0.5), // John's salary, half his time in the former MEA
      apportioned(75_000, 1), // Jackie's salary, all of it
      apportioned(40_000, 0.8), // ABC, Inc.'s K-1, its 80% share
      apportioned(-2_000, 0.5), // John's employee business expenses
    ];
    expect(rows).toEqual([50_000, 75_000, 32_000, -1_000]);
    expect(meaBusinessIncome(rows)).toBe(156_000);
  });

  it("part-ii-pass-through-income-or-loss::b02: three entities give $40,000", () => {
    const rows = [apportioned(40_000, 0.8), apportioned(30_000, 0.1), apportioned(10_000, 0.5)];
    expect(rows).toEqual([32_000, 3_000, 5_000]);
    expect(meaBusinessIncome(rows)).toBe(40_000);
  });

  it("example-part-ii::b01: line 5 $7,000 and a $300 carryover, used in full", () => {
    const offered = creditOffered(7_000, 300);
    expect(offered).toBe(300);
    expect(scheduleZPartII(7_000, 300, offered)).toEqual({
      line6Ae: 7_000,
      line6Af: 300,
      line6Bb: 300,
      line6Bd: 300,
      line6Be: 300,
      line6Bg: 0,
    });
  });
});

describe("Worksheet I and Schedule Z Part I", () => {
  it("credit code 211 and the 100% share", () => {
    expect(MEA_CREDIT_CODE).toBe("211");
    expect(WHOLLY_WITHIN_MEA).toBe(1);
  });

  it("a factor with no California total is left out, and no factor gives 0", () => {
    expect(averageApportionment([{ california: 400_000, lambra: 100_000 }])).toBe(0.25);
    expect(
      averageApportionment([
        { california: 400_000, lambra: 100_000 },
        { california: 0, lambra: 0 },
      ]),
    ).toBe(0.25);
    expect(averageApportionment([])).toBe(0);
  });

  it("line 14 keeps the cents of each row and rounds the total", () => {
    expect(meaBusinessIncome([apportioned(1_000.4, 1), apportioned(1_000.4, 1)])).toBe(2_001);
  });

  it("lines 1 and 3 are line 14; a loss leaves 0 (section-a-income-apportionment-2::b06)", () => {
    expect(scheduleZPartI(50_000, 9_000, tenPercent)).toEqual({
      line1: 50_000,
      line3: 50_000,
      line4a: 5_000,
      line4b: 9_000,
      line5: 5_000,
    });
    const loss = scheduleZPartI(-30_000, 9_000, tenPercent);
    expect([loss.line1, loss.line3, loss.line4a, loss.line5]).toEqual([0, 0, 0, 0]);
  });

  it("line 5 is the smaller of 4a and 4b, at each side of the edge", () => {
    expect(scheduleZPartI(50_000, 4_999, tenPercent).line5).toBe(4_999);
    expect(scheduleZPartI(50_000, 5_000, tenPercent).line5).toBe(5_000);
    expect(scheduleZPartI(50_000, 5_001, tenPercent).line5).toBe(5_000);
  });
});

describe("Schedule Z Part II limits", () => {
  it("the credit offered is never above line 5 or the carryover", () => {
    expect(creditOffered(5_855, 12_000)).toBe(5_855);
    expect(creditOffered(5_855, 2_000)).toBe(2_000);
    expect(creditOffered(0, 2_000)).toBe(0);
    expect(creditOffered(-10, 2_000)).toBe(0);
  });

  it("jarid: Schedule P uses $5,453 of the $5,855 limit; $6,547 carries over", () => {
    expect(scheduleZPartII(5_855, 12_000, 5_453)).toEqual({
      line6Ae: 5_855,
      line6Af: 5_453,
      line6Bb: 12_000,
      line6Bd: 12_000,
      line6Be: 5_453,
      line6Bg: 6_547,
    });
  });

  it("column (f) is never above column (e) or line 6B column (d), and (g) is (d) less (e)", () => {
    for (const [line5, carryover, used] of [
      [1_000, 5_000, 9_000],
      [9_000, 500, 9_000],
      [0, 500, 0],
    ]) {
      const lines = scheduleZPartII(line5, carryover, used);
      expect(lines.line6Af).toBeLessThanOrEqual(Math.min(lines.line6Ae, lines.line6Bd));
      expect(lines.line6Bg).toBe(lines.line6Bd - lines.line6Be);
      expect(lines.line6Bg).toBeGreaterThanOrEqual(0);
    }
  });

  it("the business credit limit is $5,000,000", () => {
    expect(BUSINESS_CREDIT_LIMIT).toBe(5_000_000);
  });

  it("validates qualifying 1987 SIC codes (0211-0291, 0723, 2011-3999)", () => {
    for (const valid of ["0211", "0251", "0291", "0723", "2011", "3441", "3999"]) {
      expect(isQualifyingMeaSicCode(valid)).toBe(true);
    }
    for (const invalid of [
      "0210",
      "0292",
      "0722",
      "0724",
      "2010",
      "4000",
      "5812",
      "7371",
      "211",
      "34410",
      "abcd",
      "",
    ]) {
      expect(isQualifyingMeaSicCode(invalid)).toBe(false);
    }
  });
});
