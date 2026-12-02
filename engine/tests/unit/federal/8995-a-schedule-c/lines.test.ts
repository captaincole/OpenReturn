/*
 * Schedule C (Form 8995-A) arithmetic (lines.ts). The instructions print no
 * example with numbers, so these are limit tests: line 2 adds its parts and
 * rounds once (irs-8995a-inst-2025::sec::line-2::b01), line 3 adds line 2 to the
 * row losses, line 5 is the smaller of lines 3 and 4, the shares of column (b)
 * add up to line 5, column (c) is never below 0, and line 6 is what is left.
 */

import { describe, expect, it } from "vitest";
import {
  adjustedQbi,
  carryforwardFromPriorYears,
  lossesNetted,
  netLossCarryforward,
  nettingShare,
  scheduleCLines,
  totalIncome,
  totalLosses,
} from "../../../../src/federal/8995-a-schedule-c/lines.js";
import { sum } from "../../../../src/money.js";

const add = (amounts: Array<number | undefined>) => sum(...amounts);

describe("line 2, the carryforward from prior years", () => {
  it("is blank with nothing carried", () => {
    expect(carryforwardFromPriorYears(undefined, [])).toBeUndefined();
    expect(carryforwardFromPriorYears(0, [])).toBeUndefined();
  });

  it("is last year's line 6 alone", () => {
    expect(carryforwardFromPriorYears(24000, [])).toBe(24000);
  });

  it("adds a K-1's carried qualified loss and rounds the total once", () => {
    // 1,000.40 + 2,500.30 = 3,500.70 → 3,501; rounding each part would give 3,500.
    expect(carryforwardFromPriorYears(undefined, [1000.4, 2500.3])).toBe(3501);
    expect(carryforwardFromPriorYears(5000, [1000.4, 2500.3])).toBe(8501);
  });
});

describe("lines 3 to 6", () => {
  it("line 3 adds line 2 to the negative rows; line 4 adds the positive rows", () => {
    expect(totalLosses([30000, -7000, 0], 24000)).toBe(31000);
    expect(totalLosses([30000, 5000], undefined)).toBe(0);
    expect(totalIncome([30000, -7000, 5000])).toBe(35000);
    expect(totalIncome([-7000])).toBe(0);
  });

  it("line 5 is the smaller of lines 3 and 4, at each edge", () => {
    expect(lossesNetted(24000, 106955)).toBe(24000);
    expect(lossesNetted(106955, 24000)).toBe(24000);
    expect(lossesNetted(24000, 24000)).toBe(24000);
    expect(lossesNetted(24000, 0)).toBe(0);
  });

  it("line 6 is line 3 less line 5, never below 0", () => {
    expect(netLossCarryforward(24000, 24000)).toBe(0);
    expect(netLossCarryforward(99000, 58865)).toBe(40135);
  });
});

describe("line 1 columns (b) and (c)", () => {
  it("apportions line 5 in proportion to QBI; the shares add up to line 5", () => {
    // ivara: 24,000 × 30,000 / 106,955 = 6,731.80 → 6,732; the last row takes the rest.
    const columnA = [30000, 76955];
    expect(nettingShare(columnA, 106955, 24000, 0)).toBe(6732);
    expect(nettingShare(columnA, 106955, 24000, 1)).toBe(17268);
  });

  it("gives no share to a row with a loss or no QBI", () => {
    expect(nettingShare([-29000, 48865], 48865, 29000, 0)).toBeUndefined();
    expect(nettingShare([0, 48865], 48865, 29000, 0)).toBeUndefined();
  });

  it("column (c) is (a) less (b), and -0- for a loss row", () => {
    expect(adjustedQbi(30000, 6732)).toBe(23268);
    expect(adjustedQbi(-29000, undefined)).toBe(0);
    expect(adjustedQbi(10000, 10000)).toBe(0);
  });

  it("splits a line 5 that does not divide evenly without losing a dollar", () => {
    const columnA = [10001, 10001, 10001];
    const shares = columnA.map((_, index) => nettingShare(columnA, 30003, 1000, index));
    expect(shares).toEqual([333, 334, 333]);
    expect(add(shares)).toBe(1000);
  });
});

describe("the whole schedule", () => {
  it("nets a carryforward smaller than the income (ivara)", () => {
    const lines = scheduleCLines([30000, 76955], 24000);
    expect(lines).toEqual({
      columnB: [6732, 17268],
      columnC: [23268, 59687],
      line2: 24000,
      line3: 24000,
      line4: 106955,
      line5: 24000,
      line6: 0,
    });
  });

  it("carries the rest forward when line 2 is more than the income", () => {
    const lines = scheduleCLines([30000, 20000], 80000);
    expect(lines.line5).toBe(50000);
    expect(lines.columnC).toEqual([0, 0]);
    expect(lines.line6).toBe(30000);
  });

  it("carries line 2 and a loss row forward whole when no row has income", () => {
    const lines = scheduleCLines([-7000], 24000);
    expect(lines.line3).toBe(31000);
    expect(lines.line4).toBe(0);
    expect(lines.line5).toBe(0);
    expect(lines.columnB).toEqual([undefined]);
    expect(lines.line6).toBe(31000);
  });

  it("adds a loss row and line 2 on line 3 and nets both", () => {
    const lines = scheduleCLines([60000, -10000, 40000], 20000);
    expect(lines.line3).toBe(30000);
    expect(lines.line4).toBe(100000);
    expect(lines.columnB).toEqual([18000, undefined, 12000]);
    expect(lines.columnC).toEqual([42000, 0, 28000]);
    expect(lines.line6).toBe(0);
  });

  it("with no carryforward, matches the schedule before line 2 had a rule (tcb-us-005)", () => {
    const lines = scheduleCLines([-29000, 48865], undefined);
    expect(lines.line2).toBeUndefined();
    expect(lines.line3).toBe(29000);
    expect(lines.columnB).toEqual([undefined, 29000]);
    expect(lines.columnC).toEqual([0, 19865]);
  });

  it("column (c) adds up to line 4 less line 5", () => {
    for (const carried of [0, 5000, 50000, 200000]) {
      const lines = scheduleCLines([12345, -2000, 67890], carried);
      expect(add(lines.columnC)).toBe(lines.line4 - lines.line5);
      expect(add(lines.columnB)).toBe(lines.line5);
    }
  });
});
