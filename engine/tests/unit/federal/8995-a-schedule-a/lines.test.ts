/*
 * Schedule A (Form 8995-A) Part I arithmetic. Source of the worked example:
 * 26 CFR 1.199A-1(d)(4)(vi), Example 6 (cfr-26-2025::sec::s1.199a-1::d-4-vi-A to -C),
 * a 2018 joint return: the example's own threshold ($315,000) and range ($100,000)
 * are passed in, so only the logic is tested.
 */

import { describe, expect, it } from "vitest";
import {
  applicableAmount,
  applicablePercentScaled,
  inPhaseInRange,
  phaseInRatioScaled,
  RATIO_SCALE,
  scheduleALines,
} from "../../../../src/federal/8995-a-schedule-a/lines.js";
import { QBI_LIMITS } from "../../../../src/federal/qbi/lines.js";

const EXAMPLE_6_LIMITS = { threshold: 315000, range: 100000 };

describe("26 CFR 1.199A-1(d)(4)(vi), Example 6: an SSTB in the phase-in range", () => {
  const lines = scheduleALines({
    qbi: 300000,
    w2Wages: 40000,
    ubia: 0,
    taxableIncome: 375000,
    limits: EXAMPLE_6_LIMITS,
  });

  it("is 60% through the range, so the applicable percentage is 40%", () => {
    expect(lines.line7).toBe(60000);
    expect(lines.line9).toBe("0.6");
    expect(lines.line10).toBe("40");
  });

  it("the applicable QBI is $120,000 and the applicable W-2 wages $16,000", () => {
    expect(lines.line11).toBe(120000);
    expect(lines.line12).toBe(16000);
    expect(lines.line13).toBe(0);
  });

  it("then Form 8995-A Part III gives the example's QBI component of $14,400", () => {
    // 20% of 120,000 = 24,000; 50% of 16,000 = 8,000; 60% of the 16,000 excess = 9,600.
    const line3 = lines.line11 * 0.2;
    const line5 = lines.line12 * 0.5;
    const reduction = (line3 - line5) * 0.6;
    expect(line3 - reduction).toBe(14400);
  });
});

describe("the phase-in range edges (2025, single: $197,300 to $247,300)", () => {
  const limits = QBI_LIMITS.single;

  it.each([
    [197300, false],
    [197301, true],
    [247300, true],
    [247301, false],
  ])("taxable income %i: in the range %s", (income, expected) => {
    expect(inPhaseInRange(income, limits)).toBe(expected);
  });

  it("the joint range is $394,600 to $494,600", () => {
    const joint = QBI_LIMITS.married_filing_jointly;
    expect(inPhaseInRange(394600, joint)).toBe(false);
    expect(inPhaseInRange(494600, joint)).toBe(true);
    expect(inPhaseInRange(494601, joint)).toBe(false);
  });

  it("at the top of the range the applicable percentage is 0: nothing counts", () => {
    const top = scheduleALines({
      qbi: 80000,
      w2Wages: 30000,
      ubia: 9000,
      taxableIncome: 247300,
      limits,
    });
    expect(top.line9).toBe("1");
    expect(top.line10).toBe("0");
    expect([top.line11, top.line12, top.line13]).toEqual([0, 0, 0]);
  });

  it("one dollar over the threshold keeps almost all of it", () => {
    const low = scheduleALines({ qbi: 100000, w2Wages: 0, ubia: 0, taxableIncome: 197301, limits });
    expect(low.line9).toBe("0.00002");
    expect(low.line11).toBe(99998);
  });
});

describe("limits that need no source", () => {
  it("the applicable percentage is never below 0 (26 U.S.C. 199A(d)(3)(B))", () => {
    expect(applicablePercentScaled(RATIO_SCALE + 1)).toBe(0);
  });

  it("line 9 keeps five decimal places", () => {
    expect(phaseInRatioScaled(36885, 50000)).toBe(73770);
    expect(phaseInRatioScaled(1, 3)).toBe(33333);
  });

  it.each([12345, 250000, 1])("an amount of %i is never raised: line 11 <= line 2", (qbi) => {
    const scaled = applicablePercentScaled(phaseInRatioScaled(20000, 50000));
    expect(applicableAmount(qbi, scaled)).toBeLessThanOrEqual(qbi);
  });

  it("a loss stays a loss, reduced the same way", () => {
    const scaled = applicablePercentScaled(phaseInRatioScaled(25000, 50000));
    expect(applicableAmount(-40000, scaled)).toBe(-20000);
  });
});
