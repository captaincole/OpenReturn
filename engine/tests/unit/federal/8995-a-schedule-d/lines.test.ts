/*
 * Schedule D (Form 8995-A) lines 3, 5 and 6. Sources: the patron examples of
 * 26 CFR 1.199A-7(g) (cfr-26-2025::sec::s1.199a-7::g-1-iv, ::g-2, ::g-3-iv,
 * ::g-5-iv). The examples' years are 2020 and 2021; the 9% and 50% rates do not
 * change by year.
 */

import { describe, expect, it } from "vitest";
import { patronReduction } from "../../../../src/federal/8995-a-schedule-d/lines.js";

describe("26 CFR 1.199A-7(g): the patron reduction", () => {
  it.each([
    // source, QBI allocable (line 2), W-2 wages allocable (line 4), line 3, line 5, line 6
    ["Example 1 (g-1-iv)", 10000, 25000, 900, 12500, 900],
    ["Example 2 (g-2): no W-2 wages", 10000, 0, 900, 0, 0],
    ["Example 3 (g-3-iv)", 25000, 18000, 2250, 9000, 2250],
    ["Example 5 (g-5-iv)", 5000, 5000, 450, 2500, 450],
  ])("%s", (_, line2, line4, line3, line5, line6) => {
    expect(patronReduction(line2, line4)).toEqual({ line3, line5, line6 });
  });

  it("Example 1: 20% of the $50,000 QBI less the reduction is $9,100", () => {
    expect(10000 - patronReduction(10000, 25000).line6).toBe(9100);
  });

  it("Example 3: 20% of the $45,000 QBI less the reduction is $6,750", () => {
    expect(9000 - patronReduction(25000, 18000).line6).toBe(6750);
  });
});

describe("limits that need no source", () => {
  it.each([
    [11500, 15000],
    [40000, 1000],
    [0, 0],
    [777, 333],
  ])("line 6 is the smaller of lines 3 and 5 (%i, %i)", (line2, line4) => {
    const { line3, line5, line6 } = patronReduction(line2, line4);
    expect(line6).toBe(Math.min(line3, line5));
    expect(line6).toBeLessThanOrEqual(line3);
    expect(line6).toBeLessThanOrEqual(line5);
  });

  it("line 3 rounds to the nearest dollar: 9% of $11,111 = $999.99 is $1,000", () => {
    expect(patronReduction(11111, 100000).line3).toBe(1000);
  });
});
