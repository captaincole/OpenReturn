/*
 * Schedule D (Form 1065) arithmetic. The published examples are the six of the
 * 2025 Instructions for Schedule D (Form 1065), "Rounding Off to Whole Dollars"
 * (irs-1065-schd-inst-2025::sec::rounding-off-to-whole-dollars::b03–b05).
 */

import { describe, expect, it } from "vitest";
import {
  partIGap,
  partIIGap,
  partIILines,
  partILines,
  totalsRow,
} from "../../../../src/federal/1065-schedule-d/lines.js";

describe("Instructions, lines 1a and 8a: Example 1, basis reported to the IRS (b03)", () => {
  it("one sale held 3 years: $6,000 in (d), $2,000 in (e), $4,000 in (h) of line 8a", () => {
    const lines = partIILines({ basisReported: { proceeds: 6000, cost: 2000 } });
    expect(lines.line8a).toEqual({
      proceeds: 6000,
      cost: 2000,
      adjustments: undefined,
      gainOrLoss: 4000,
    });
    expect(lines.line15).toBe(4000);
  });

  it("a second sale ($5,000, basis $3,000) combines: $11,000, $5,000, $6,000", () => {
    const lines = partIILines({ basisReported: { proceeds: 6000 + 5000, cost: 2000 + 3000 } });
    expect([lines.line8a?.proceeds, lines.line8a?.cost, lines.line8a?.gainOrLoss]).toEqual([
      11000, 5000, 6000,
    ]);
  });
});

describe("Instructions, lines 1b to 10 column (h): the three examples (b05)", () => {
  it("Example 1, gain: (d) $6,000 and (e) $2,000 give $4,000", () => {
    expect(totalsRow({ proceeds: 6000, cost: 2000 })?.gainOrLoss).toBe(4000);
  });

  it("Example 2, loss: (d) $6,000 and (e) $8,000 give ($2,000)", () => {
    expect(totalsRow({ proceeds: 6000, cost: 8000 })?.gainOrLoss).toBe(-2000);
  });

  it("Example 3, adjustment: (d) $6,000, (e) $2,000, (g) ($1,000) give $3,000", () => {
    expect(totalsRow({ proceeds: 6000, cost: 2000, adjustments: -1000 })?.gainOrLoss).toBe(3000);
  });
});

describe("Instructions, rounding (b01)", () => {
  it("$1.49 becomes $1 and $1.50 becomes $2", () => {
    expect(partILines({ likeKindExchange: 1.49 }).line5).toBe(1);
    expect(partILines({ likeKindExchange: 1.5 }).line5).toBe(2);
  });

  it("column (h) adds across the rounded columns (decision 1065-schedule-d-2)", () => {
    // Cents kept: 100.50 − 50.40 = 50.10 → 50. The form's columns: 101 − 50 = 51.
    expect(totalsRow({ proceeds: 100.5, cost: 50.4 })).toEqual({
      proceeds: 101,
      cost: 50,
      adjustments: undefined,
      gainOrLoss: 51,
    });
  });
});

describe("line 7 and line 15 combine their parts", () => {
  it("line 7 is the sum of column (h) of lines 1a to 3 and lines 4 to 6", () => {
    const lines = partILines({
      basisReported: { proceeds: 1000, cost: 400 },
      boxAOrG: { proceeds: 500, cost: 900, adjustments: 100 },
      boxBOrH: { proceeds: 300, cost: 100 },
      boxCOrI: { proceeds: 50, cost: 0, adjustments: -10 },
      installmentSaleGain: 70,
      likeKindExchange: -20,
      otherPartnershipsShare: 5,
    });
    expect(lines.line7).toBe(600 - 300 + 200 + 40 + 70 - 20 + 5);
  });

  it("line 15 adds line 14, the capital gain distributions", () => {
    const lines = partIILines({ capitalGainDistributions: 812.5, otherPartnershipsShare: -300 });
    expect([lines.line14, lines.line13, lines.line15]).toEqual([813, -300, 513]);
  });

  it("a net loss stays negative: the schedule has no capital loss limit", () => {
    expect(partILines({ boxCOrI: { proceeds: 0, cost: 25000 } }).line7).toBe(-25000);
  });

  it("a part with no amount leaves its total blank", () => {
    expect(partILines({}).line7).toBeUndefined();
    expect(partIILines({}).line15).toBeUndefined();
  });

  it("a row stated with all zeros prints 0, not blank", () => {
    const lines = partILines({ boxAOrG: { proceeds: 0, cost: 0 } });
    expect([lines.line1b?.gainOrLoss, lines.line7]).toEqual([0, 0]);
  });
});

describe("amounts that have no line", () => {
  it("an adjustment on line 1a or 8a is a gap: those sales go on Form 8949", () => {
    expect(partIGap({ basisReported: { proceeds: 10, cost: 5, adjustments: 1 } })).toMatch(
      /line 1b, 2 or 3/,
    );
    expect(partIIGap({ basisReported: { proceeds: 10, cost: 5, adjustments: -1 } })).toMatch(
      /line 8b, 9 or 10/,
    );
    expect(partIGap({ basisReported: { proceeds: 10, cost: 5, adjustments: 0 } })).toBeUndefined();
  });

  it("an installment loss or negative capital gain distributions is a gap", () => {
    expect(partIGap({ installmentSaleGain: -1 })).toMatch(/never a loss/);
    expect(partIIGap({ installmentSaleGain: -1 })).toMatch(/never a loss/);
    expect(partIIGap({ capitalGainDistributions: -1 })).toMatch(/never below 0/);
    expect(partIIGap({ installmentSaleGain: 0, capitalGainDistributions: 0 })).toBeUndefined();
  });
});
