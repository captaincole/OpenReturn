/*
 * FTB 3503's arithmetic (ca-3503-form-2025). The form and its instructions
 * publish no example with numbers, so these are limit tests: the rate, the
 * totals equal their parts, the credit used never passes line 6 or the tax,
 * and the carryover is what is left.
 */

import { describe, expect, it } from "vitest";
import {
  BUSINESS_CREDIT_LIMIT,
  CREDIT_RATE,
  limitCanBind,
  line1,
  line2,
  line3,
  line4,
  line5,
  line6,
  line7a,
  line8,
} from "../../../../../src/state/ca/3503/lines.js";

describe("FTB 3503 lines 1 to 6", () => {
  it("line 2 is 55% of line 1, rounded to the dollar", () => {
    expect(CREDIT_RATE).toBe(0.55);
    expect(line1(150000.4)).toBe(150000);
    expect(line2(150000)).toBe(82500);
    // 55% of 1,001 is 550.55, which rounds up.
    expect(line2(1001)).toBe(551);
    expect(line2(0)).toBe(0);
  });

  it("line 3 keeps the cents while adding and rounds the total", () => {
    expect(line3([1000.3, 2000.3])).toBe(3001);
    expect(line3([])).toBe(0);
  });

  it("line 4 adds lines 2 and 3; a blank line 2 adds nothing", () => {
    expect(line4(82500, 4401)).toBe(86901);
    expect(line4(undefined, 4401)).toBe(4401);
  });

  it("line 6 adds line 4 and the carryover", () => {
    expect(line5(6250.4)).toBe(6250);
    expect(line6(86901, 6250)).toBe(93151);
  });
});

describe("FTB 3503 lines 7a to 8", () => {
  it("line 7a is the smaller of line 6 and the tax left, never below 0", () => {
    expect(line7a(93151, 23936)).toBe(23936);
    expect(line7a(5000, 23936)).toBe(5000);
    expect(line7a(5000, -10)).toBe(0);
  });

  it("line 8 is line 6 less lines 7a to 7c, never below 0", () => {
    expect(line8(93151, 23936, 0, 0)).toBe(69215);
    expect(line8(5000, 5000, 0, 0)).toBe(0);
    expect(line8(93151, 23936, 0, 0) + 23936).toBe(93151);
  });

  it("the $5,000,000 limit can bind only above $5,000,000 of tax", () => {
    expect(BUSINESS_CREDIT_LIMIT).toBe(5_000_000);
    expect(limitCanBind(5_000_000)).toBe(false);
    expect(limitCanBind(5_000_001)).toBe(true);
  });
});
