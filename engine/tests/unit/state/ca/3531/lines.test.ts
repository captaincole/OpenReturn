/*
 * FTB 3531's pure arithmetic (state/ca/3531/lines.ts). No published example
 * with numbers exists (QUESTIONS.md), so these are limit tests: totals equal
 * their parts, a credit is never more than its limit, and each edge.
 */

import { describe, expect, it } from "vitest";
import {
  BUSINESS_CREDIT_LIMIT,
  claimedByRow,
  columnE,
  creditUsedUpToTax,
  EARLIEST_CARRYOVER_YEAR,
  limitCanBind,
  line2,
  line4a,
  line5a,
  line6,
  line7,
  line9,
  totalClaimed,
} from "../../../../../src/state/ca/3531/lines.js";

describe("lines 2 to 7", () => {
  it("adds line 1a and line 1b; a blank line 1b adds nothing", () => {
    expect(line2(12000, 4000)).toBe(16000);
    expect(line2(12000, undefined)).toBe(12000);
  });

  it("rounds each K-1 credit before line 4a adds them (decision 3531-1)", () => {
    expect(line4a([600.4, 600.4])).toBe(1200);
    expect(line4a([2500.5])).toBe(2501);
    expect(line4a([])).toBe(0);
  });

  it("adds lines 3 and 4a, either one blank, and lines 5a and 6", () => {
    expect(line5a(16000, 2500)).toBe(18500);
    expect(line5a(undefined, 5000)).toBe(5000);
    expect(line5a(undefined, undefined)).toBe(0);
    expect(line6([700, 1800, 3200.49])).toBe(5700);
    expect(line7(18500, 5700)).toBe(24200);
  });
});

describe("the credit used and line 9", () => {
  it("is never more than the credit or the tax left, and 0 with no tax", () => {
    expect(creditUsedUpToTax(24200, 16711)).toBe(16711);
    expect(creditUsedUpToTax(5000, 15750)).toBe(5000);
    expect(creditUsedUpToTax(5000, 0)).toBe(0);
    expect(creditUsedUpToTax(5000, -300)).toBe(0);
  });

  it("carries line 7 less lines 8a, 8b and 8c, never below 0", () => {
    expect(line9(24200, 16711, 0, 0)).toBe(7489);
    expect(line9(5000, 5000, 0, 0)).toBe(0);
    expect(line9(5000, 4000, 2000, 0)).toBe(0);
  });

  it("the $5,000,000 limit binds only above it", () => {
    expect(limitCanBind(BUSINESS_CREDIT_LIMIT)).toBe(false);
    expect(limitCanBind(BUSINESS_CREDIT_LIMIT + 1)).toBe(true);
  });

  it("a 2025 carryover comes from 2019 or later: six years", () => {
    expect(EARLIEST_CARRYOVER_YEAR).toBe(2019);
  });
});

describe("Part IV columns (d) and (e)", () => {
  const available = [700, 1800, 3200, 12000, 4000, 2500];

  it("spreads the claim oldest row first, each row up to column (c) (decision 3531-3)", () => {
    expect(claimedByRow(available, 16711)).toEqual([700, 1800, 3200, 11011, 0, 0]);
  });

  it("column (d) adds to the claim, column (e) to what is left", () => {
    for (const claim of [0, 700, 5700, 16711, 24200]) {
      const claimed = claimedByRow(available, claim);
      expect(totalClaimed(claimed)).toBe(claim);
      const carried = available.map((amount, index) => columnE(amount, claimed[index]));
      expect(totalClaimed(carried)).toBe(line9(24200, claim, 0, 0));
      carried.forEach((amount) => expect(amount).toBeGreaterThanOrEqual(0));
    }
  });

  it("never claims more than the rows hold", () => {
    expect(totalClaimed(claimedByRow([100, 200], 1000))).toBe(300);
    expect(claimedByRow([100, 200], -5)).toEqual([0, 0]);
  });
});
