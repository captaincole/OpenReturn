/* Source: Pub. 587 (2025), Depreciating Your Home; 2025 Instructions for Form 8829, lines 41 and 42. */

import { describe, expect, it } from "vitest";
import type { HomeDepreciation } from "../../../../src/facts/index.js";
import {
  depreciationGap,
  EARLY_USE_GAP,
  FUTURE_USE_GAP,
  IMPROVEMENTS_GAP,
  line41Text,
  line41Thousandths,
  partIII,
  STOPPED_USE_GAP,
} from "../../../../src/federal/8829/depreciation.js";

const home = (firstUsedYear: number, firstUsedMonth: number): HomeDepreciation => ({
  basisOrValue: 300000,
  landValue: 60000,
  firstUsedYear,
  firstUsedMonth,
});

describe("Form 8829 Part III", () => {
  it("Pub. 587, Frankie: $9,200 of business basis, first used in May 2025, is $147.66", () => {
    // Adjusted basis $115,000 without land (less than the $165,000 value), 8% of the home.
    const frankie: HomeDepreciation = {
      basisOrValue: 140000,
      landValue: 25000,
      firstUsedYear: 2025,
      firstUsedMonth: 5,
    };
    const lines = partIII(frankie, 0.08);
    expect(lines.line39).toBe(115000);
    expect(lines.line40).toBe(9200);
    expect(line41Text(lines.line41)).toBe("1.605");
    expect(lines.line42).toBe(148);
  });

  it("line 41: each month of 2025 from the table", () => {
    const table = [2461, 2247, 2033, 1819, 1605, 1391, 1177, 963, 749, 535, 321, 107];
    table.forEach((rate, index) => expect(line41Thousandths(home(2025, index + 1))).toBe(rate));
    expect(line41Text(107)).toBe("0.107");
  });

  it("line 41: 2.564% for a home first used after 1993 and before 2025", () => {
    expect(line41Thousandths(home(1994, 1))).toBe(2564);
    expect(line41Thousandths(home(2024, 12))).toBe(2564);
    expect(line41Text(2564)).toBe("2.564");
  });

  it("instructions, line 41 example: simplified method in 2024, Form 8829 in 2025, 2.564%", () => {
    expect(line41Thousandths(home(2024, 6))).toBe(2564);
  });

  it("lines 39 to 42 for a home used before 2025", () => {
    const lines = partIII(home(2018, 7), 0.15);
    expect(lines).toEqual({
      line37: 300000,
      line38: 60000,
      line39: 240000,
      line40: 36000,
      line41: 2564,
      line42: 923, // 36,000 × 2.564% = 923.04
    });
  });

  it("the cases the engine does not figure are gaps", () => {
    expect(depreciationGap(home(1993, 12))).toBe(EARLY_USE_GAP);
    expect(depreciationGap(home(2026, 1))).toBe(FUTURE_USE_GAP);
    expect(depreciationGap({ ...home(2020, 1), stoppedBeforeYearEnd: true })).toBe(STOPPED_USE_GAP);
    expect(depreciationGap({ ...home(2020, 1), improvementsAfterFirstUse: true })).toBe(
      IMPROVEMENTS_GAP,
    );
    expect(depreciationGap(home(2020, 1))).toBeUndefined();
    expect(depreciationGap(home(2025, 4))).toBeUndefined();
  });
});
