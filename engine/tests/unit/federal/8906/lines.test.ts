/*
 * Form 8906 lines 1 to 5 as pure arithmetic: the instructions' example, the
 * lot formula, the rounding of line 1 and line 3, and line 5.
 */

import { describe, expect, it } from "vitest";
import type { DistilledSpiritsLot } from "../../../../src/facts/index.js";
import {
  AVERAGE_TAX_FINANCING_COST_PER_CASE,
  casesInLot,
  line1Of,
  line3Of,
  line5Of,
} from "../../../../src/federal/8906/lines.js";

const bottles = (count: number, milliliters: number, proof: number): DistilledSpiritsLot => ({
  description: "lot",
  bottles: count,
  bottleMilliliters: milliliters,
  proof,
});

describe("Form 8906 instructions, line 1 example (irs-8906-form-2025::sec::specific-instructions::b02)", () => {
  it("ninety 500-milliliter bottles of 150-proof rum are 9.375 cases", () => {
    // 45 liters / 9 = 5; 5 × 150/80 = 9.375.
    expect(casesInLot(bottles(90, 500, 150))).toBe(9.375);
    expect(line1Of([bottles(90, 500, 150)])).toBe(9.375);
  });

  it("line 3 for that lot: 9.375 × 0.29717 = 2.786, $3", () => {
    expect(line3Of(9.375)).toBe(3);
  });
});

describe("the lot formula", () => {
  it("a case of twelve 80-proof 750-milliliter bottles is 1 case by the formula too", () => {
    expect(casesInLot(bottles(12, 750, 80))).toBe(1);
  });

  it("a lot of standard cases counts its cases", () => {
    expect(casesInLot({ description: "lot", standardCases: 250 })).toBe(250);
  });

  it("a higher proof counts more cases: 9 liters at 100 proof are 1.25 cases", () => {
    expect(casesInLot(bottles(9, 1000, 100))).toBe(1.25);
  });

  it("a partial case of standard bottles counts its part: 18 bottles are 1.5 cases", () => {
    expect(casesInLot(bottles(18, 750, 80))).toBe(1.5);
  });
});

describe("line 1 rounds once, to three places", () => {
  it("two lots of one 500-milliliter 80-proof bottle: 0.111, not 0.056 + 0.056", () => {
    // Each lot is 0.5 / 9 = 0.05556 cases; the total 0.11111 rounds to 0.111.
    expect(line1Of([bottles(1, 500, 80), bottles(1, 500, 80)])).toBe(0.111);
  });

  it("to the nearest thousandth: 1 liter at 100 proof is 0.13889 cases, 0.139", () => {
    expect(line1Of([bottles(1, 1000, 100)])).toBe(0.139);
  });

  it("every lot of the return adds: 18,000 + 166.667 + 9.375", () => {
    const lots = [
      { description: "standard", standardCases: 18000 },
      bottles(1200, 1000, 100),
      bottles(90, 500, 150),
    ];
    expect(line1Of(lots)).toBe(18176.042);
  });
});

describe("line 3: line 1 times the printed cost, to the nearest dollar", () => {
  it("the cost is the printed 0.29717", () => {
    expect(AVERAGE_TAX_FINANCING_COST_PER_CASE).toBe(0.29717);
  });

  it("1 case is $0.30, so $0", () => {
    expect(line3Of(1)).toBe(0);
  });

  it("5 cases are $1.49, so $1; 2 cases are $0.59, so $1", () => {
    expect(line3Of(5)).toBe(1);
    expect(line3Of(2)).toBe(1);
  });

  it("no limit: 100,000 cases are $29,717", () => {
    expect(line3Of(100000)).toBe(29717);
  });

  it("18,176.042 cases are $5,401.37, so $5,401", () => {
    expect(line3Of(18176.042)).toBe(5401);
  });
});

describe("line 5: lines 3 and 4 added", () => {
  it("equals its parts", () => {
    expect(line5Of(5401, 840)).toBe(6241);
  });

  it("a blank line counts 0", () => {
    expect(line5Of(undefined, 840)).toBe(840);
    expect(line5Of(5401, undefined)).toBe(5401);
  });
});
