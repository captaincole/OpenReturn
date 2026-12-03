/*
 * The carryback period of a Part IV carryback (3800-F11,
 * irs-3800-inst-2025::sec::carryback-and-carryforward-of::b02).
 */

import { describe, expect, it } from "vitest";
import { carrybackGap } from "../../../../src/federal/3800/carryback.js";

describe("the carryback period (3800-F11)", () => {
  it("1 year in general: a Form 8826 credit (line 1e) from 2026, not from 2027", () => {
    expect(carrybackGap("1e", 2026)).toBeUndefined();
    expect(carrybackGap("1e", 2027)).toBeDefined();
  });

  it("3 years for a section 6417(b) credit: line 1b from 2028, not from 2029", () => {
    expect(carrybackGap("1b", 2028)).toBeUndefined();
    expect(carrybackGap("1b", 2029)).toBeDefined();
  });

  it("not 3 years for section 48D (line 1o)", () => {
    expect(carrybackGap("1o", 2027)).toBeDefined();
  });

  it("5 years for the marginal oil and gas well credit: line 1bb from 2030, not from 2031", () => {
    expect(carrybackGap("1bb", 2030)).toBeUndefined();
    expect(carrybackGap("1bb", 2031)).toBeDefined();
  });

  it("lines 1f, 4e and 1x from 2027 or 2028 need the facility's year: a gap that says so", () => {
    expect(carrybackGap("1x", 2027)).toMatch(/after 2022/);
    expect(carrybackGap("1f", 2026)).toBeUndefined();
  });
});
