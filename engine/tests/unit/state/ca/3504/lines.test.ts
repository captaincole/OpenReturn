/*
 * FTB 3504 arithmetic. The form computes no total and the instructions have no
 * example with numbers, so these are limit tests: each total equals its parts,
 * cents round once, and per capita income needs the member's own tribe's country.
 */

import { describe, expect, it } from "vitest";
import {
  columnD,
  dateRange,
  INCOME_TYPE_LABEL,
  rowIsExempt,
  scheduleCaAmounts,
  type ExemptRow,
} from "../../../../../src/state/ca/3504/lines.js";

describe("FTB 3504 rowIsExempt (ca-3504-inst-2025::sec::exemption-requirements::b01)", () => {
  it("exempts earned income wherever in California Indian country the member lives", () => {
    for (const type of ["wages", "military", "other"] as const) {
      expect(rowIsExempt({ type, amount: 1 }, false)).toBe(true);
      expect(rowIsExempt({ type, amount: 1 }, true)).toBe(true);
    }
  });

  it("exempts per capita income only in the member's own tribe's Indian country", () => {
    expect(rowIsExempt({ type: "per_capita", amount: 1 }, true)).toBe(true);
    expect(rowIsExempt({ type: "per_capita", amount: 1 }, false)).toBe(false);
  });
});

describe("FTB 3504 scheduleCaAmounts", () => {
  const rows: ExemptRow[] = [
    { type: "wages", amount: 20000.4 },
    { type: "wages", amount: 10000.4 },
    { type: "military", amount: 5000.25 },
    { type: "per_capita", amount: 8000.5 },
    { type: "other", amount: 1200 },
  ];

  it("adds the cents and rounds each total once", () => {
    // 20,000.40 + 10,000.40 + 5,000.25 = 35,001.05 → 35,001 (each row rounded would be 35,000).
    expect(scheduleCaAmounts(rows)).toEqual({
      line1a: 35001,
      military: 5000,
      line8z: 8001,
      line8zFederal: 8001,
      other: 1200,
    });
  });

  it("counts a partly exempt per capita payment's whole federal amount for line 8z column A", () => {
    // Moved in June: $7,000 of $12,000 paid after the move qualifies (Schedule CA line 8z column B).
    const amounts = scheduleCaAmounts([
      { type: "per_capita", amount: 7000, federalAmount: 12000 },
      { type: "per_capita", amount: 500.25 },
    ]);
    // 7,000 + 500.25 → 7,500; 12,000 + 500.25 → 12,500 (each total rounds once).
    expect(amounts.line8z).toBe(7500);
    expect(amounts.line8zFederal).toBe(12500);
  });

  it("puts wages and military pay on line 1a, and per capita income on line 8z only", () => {
    const amounts = scheduleCaAmounts([
      { type: "wages", amount: 300 },
      { type: "military", amount: 200 },
    ]);
    expect(amounts.line1a).toBe(500);
    expect(amounts.military).toBe(200);
    expect(amounts.line8z).toBe(0);
    expect(amounts.other).toBe(0);
  });

  it("is 0 everywhere with no rows", () => {
    expect(scheduleCaAmounts([])).toEqual({
      line1a: 0,
      military: 0,
      line8z: 0,
      line8zFederal: 0,
      other: 0,
    });
  });

  it("never counts a row twice: the lines add to the rows' total", () => {
    const amounts = scheduleCaAmounts(rows.map((row) => ({ ...row, amount: 100 })));
    expect(amounts.line1a + amounts.line8z + amounts.other).toBe(500);
  });
});

describe("FTB 3504 printed values", () => {
  it("prints column (d) in whole dollars, nearest dollar", () => {
    expect(columnD(41800)).toBe(41800);
    expect(columnD(99.49)).toBe(99);
    expect(columnD(99.5)).toBe(100);
  });

  it("prints dates of residency as mm/dd/yyyy - mm/dd/yyyy (::part-i-tribal-information::b01)", () => {
    expect(dateRange("2025-02-15", "2025-08-31")).toBe("02/15/2025 - 08/31/2025");
  });

  it("names each closed income type for column (c)", () => {
    expect(INCOME_TYPE_LABEL).toEqual({
      wages: "Wages",
      military: "Military compensation",
      per_capita: "Per capita income",
    });
  });
});
