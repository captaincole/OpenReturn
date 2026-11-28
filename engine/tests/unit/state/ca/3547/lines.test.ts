/*
 * FTB 3547 arithmetic (state/ca/3547/lines.ts). The 2025 form and its
 * instructions (ca-3547-form-2025) publish no example with numbers, so these
 * are the form's own rules and their limits.
 */

import { describe, expect, it } from "vitest";
import {
  actualCosts,
  AG_TRANSPORT_CREDIT_CODE,
  ASSIGNED_CREDIT_OF_AN_INDIVIDUAL,
  BUSINESS_CREDIT_LIMIT,
  CREDIT_RATE,
  line2,
  line3,
  line4,
  line5,
  line6,
  line8,
  MILEAGE_RATE,
  mileageCosts,
} from "../../../../../src/state/ca/3547/lines.js";

describe("FTB 3547 constants", () => {
  it("are the form's: 50%, 14 cents a mile, $5,000,000, code 204, 0 for an individual", () => {
    expect(CREDIT_RATE).toBe(0.5);
    expect(MILEAGE_RATE).toBe(0.14);
    expect(BUSINESS_CREDIT_LIMIT).toBe(5_000_000);
    expect(AG_TRANSPORT_CREDIT_CODE).toBe("204");
    expect(ASSIGNED_CREDIT_OF_AN_INDIVIDUAL).toBe(0);
  });
});

describe("FTB 3547 line 1", () => {
  it("multiplies the miles by $.14 and rounds to the nearest dollar", () => {
    expect(mileageCosts(9250)).toBe(1295);
    expect(mileageCosts(1000)).toBe(140);
    // 1,003 × 0.14 = 140.42 → 140; 1,004 × 0.14 = 140.56 → 141.
    expect(mileageCosts(1003)).toBe(140);
    expect(mileageCosts(1004)).toBe(141);
    expect(mileageCosts(0)).toBe(0);
  });

  it("takes the actual costs in whole dollars, never below 0", () => {
    expect(actualCosts(14800)).toBe(14800);
    expect(actualCosts(1234.5)).toBe(1235);
    expect(actualCosts(1234.49)).toBe(1234);
    expect(actualCosts(-50)).toBe(0);
  });
});

describe("FTB 3547 line 2", () => {
  it("is half of line 1, to the nearest dollar", () => {
    expect(line2(14800)).toBe(7400);
    // 1,295 × 50% = 647.50 → 648.
    expect(line2(1295)).toBe(648);
    expect(line2(1)).toBe(1);
    expect(line2(0)).toBe(0);
  });

  it("is never more than line 1", () => {
    for (const costs of [0, 1, 3, 999, 1295, 14800])
      expect(line2(costs)).toBeLessThanOrEqual(costs);
  });
});

describe("FTB 3547 lines 3 to 6", () => {
  it("line 3 adds the K-1 credits with their cents and rounds only the total", () => {
    expect(line3([1150.4])).toBe(1150);
    // 400.30 + 300.30 = 700.60 → 701; each rounded first would give 700.
    expect(line3([400.3, 300.3])).toBe(701);
    expect(line3([])).toBe(0);
  });

  it("line 4 is line 2 plus line 3, line 6 is line 4 plus line 5", () => {
    expect(line4(7400, 1150)).toBe(8550);
    expect(line6(8550, 2300)).toBe(10850);
    expect(line6(line4(0, 0), 0)).toBe(0);
  });

  it("line 5 is last year's line 8 in whole dollars, never below 0", () => {
    expect(line5(2300)).toBe(2300);
    expect(line5(99.5)).toBe(100);
    expect(line5(-10)).toBe(0);
  });
});

describe("FTB 3547 line 8", () => {
  it("is line 6 less lines 7a, 7b and 7c: padan carries 5,478", () => {
    expect(line8(10850, 5372, 0, 0)).toBe(5478);
  });

  it("is 0 when the credit is used in full, and never below 0", () => {
    expect(line8(648, 648, 0, 0)).toBe(0);
    expect(line8(100, 150, 0, 0)).toBe(0);
  });

  it("keeps the part the tax could not use, and leaves out the part elected refundable", () => {
    // All of line 6 unused: the whole credit carries.
    expect(line8(5000, 0, 0, 0)).toBe(5000);
    expect(line8(6_000_000, 5_000_000, 0, 600_000)).toBe(400_000);
  });

  it("with lines 7a to 7c and line 8 always adding back to line 6", () => {
    const cases: Array<[number, number, number]> = [
      [10850, 5372, 0],
      [648, 648, 0],
      [9000, 0, 0],
      [6_000_000, 5_000_000, 1_000_000],
    ];
    for (const [available, used, refundable] of cases) {
      expect(used + refundable + line8(available, used, 0, refundable)).toBe(available);
    }
  });
});
