/*
 * Form 8594 arithmetic (federal/8594/lines.ts): the two published examples of
 * the residual method, then the limits the rules set with no numbers.
 */

import { describe, expect, it } from "vitest";
import {
  originalStatementLines,
  reallocation,
  REASON_ROW_CHARACTERS,
  reasonRows,
  residualAllocation,
  supplementalStatementLines,
} from "../../../../src/federal/8594/lines.js";

describe("Form 8594 residual method, published examples", () => {
  it("Pub 544 (2025) Sale of a Business, Company SKB (sale-of-a-business::b07)", () => {
    // $21,000 paid; securities $3,200 (Class II), inventory $15,000 (Class IV); the rest is goodwill.
    const lines = originalStatementLines(21000, { II: 3200, IV: 15000 })!;
    expect(lines.allocation).toEqual({ I: 0, II: 3200, III: 0, IV: 15000, V: 0, VI_VII: 2800 });
    expect(lines.totalAllocation).toBe(21000);
  });

  it("Pub 537 (2025) Example—Sale of a Business, the machine shop (example-sale-of-a-business::b02)", () => {
    // Inventory $10,000; land, building, two machines and a truck $191,500; $220,000 price.
    const classV = 42000 + 48000 + 71000 + 24000 + 6500;
    const lines = originalStatementLines(220000, { IV: 10000, V: classV })!;
    expect(lines.allocation.IV).toBe(10000);
    expect(lines.allocation.V).toBe(191500);
    // "The remaining $18,500 ($220,000 – $201,500) is allocated to your goodwill."
    expect(lines.allocation.VI_VII).toBe(18500);
    expect(lines.fairMarketValue.VI_VII).toBe(18500);
    expect([lines.totalFairMarketValue, lines.totalAllocation]).toEqual([220000, 220000]);
  });
});

describe("Form 8594 residual method, limits", () => {
  const values = { I: 4000, II: 6000, III: 10000, IV: 20000, V: 50000, VI: 30000 };

  it("never allocates more than a class's value, except to Class VII, and allocates all of line 3", () => {
    for (const price of [4000, 25000, 89999.5, 120000, 500000]) {
      const allocation = residualAllocation(price, values)!;
      for (const each of ["I", "II", "III", "IV", "V", "VI"] as const) {
        expect(allocation[each]).toBeLessThanOrEqual(values[each]);
      }
      const total = Object.values(allocation).reduce((left, right) => left + right, 0);
      expect(total).toBeCloseTo(price, 6);
    }
  });

  it("fills the classes in order: a short price leaves the later classes short and Class VII at 0", () => {
    const allocation = residualAllocation(60000, values)!;
    expect(allocation).toEqual({
      I: 4000,
      II: 6000,
      III: 10000,
      IV: 20000,
      V: 20000,
      VI: 0,
      VII: 0,
    });
  });

  it("gives Class VII exactly the excess over every value", () => {
    expect(residualAllocation(150000, values)!.VII).toBe(30000);
  });

  it("has no rule for a price below the cash (Class I)", () => {
    expect(residualAllocation(3999, values)).toBeUndefined();
    expect(residualAllocation(4000, values)!.I).toBe(4000);
    expect(originalStatementLines(3999, values)).toBeUndefined();
  });

  it("uses a stated Class VII value in the fair market value column, else the residual amount", () => {
    expect(originalStatementLines(150000, { ...values, VII: 25000 })!.fairMarketValue.VI_VII).toBe(
      55000,
    );
    expect(originalStatementLines(150000, values)!.fairMarketValue.VI_VII).toBe(60000);
  });

  it("keeps cents while adding and rounds each line and the total once", () => {
    const lines = originalStatementLines(1001, { II: 200.4, III: 300.4 })!;
    // 1,001 − 200.40 − 300.40 = 500.20 for goodwill; the rows print 200, 300 and 500.
    expect(lines.allocation).toMatchObject({ II: 200, III: 300, VI_VII: 500 });
    expect(lines.totalAllocation).toBe(1001);
    expect(lines.totalFairMarketValue).toBe(1001);
  });
});

describe("Form 8594 reallocation (when-to-file::b09, ::b10)", () => {
  const values = { I: 1000, II: 2000, III: 3000, V: 10000, VI: 4000 };

  it("puts an increase in Class I first, then each class up to its value, the rest in Class VII", () => {
    const previous = { I: 500, II: 2000, III: 3000, V: 9000 };
    expect(reallocation(7000, previous, values)).toEqual({
      I: 500,
      II: 0,
      III: 0,
      IV: 0,
      V: 1000,
      VI: 4000,
      VII: 1500,
    });
  });

  it("takes a decrease off Class VII, then VI, V, IV, III and II, never Class I", () => {
    const previous = { I: 1000, II: 2000, III: 3000, V: 10000, VI: 4000, VII: 1500 };
    const changes = reallocation(-6000, previous, values)!;
    expect(changes).toEqual({ I: 0, II: 0, III: 0, IV: 0, V: -500, VI: -4000, VII: -1500 });
  });

  it("has no rule for a decrease larger than Classes II to VII", () => {
    const previous = { I: 1000, II: 2000, VII: 500 };
    expect(reallocation(-2500, previous, values)).toEqual({
      I: 0,
      II: -2000,
      III: 0,
      IV: 0,
      V: 0,
      VI: 0,
      VII: -500,
    });
    expect(reallocation(-2501, previous, values)).toBeUndefined();
    expect(supplementalStatementLines(-2501, previous, values)).toBeUndefined();
  });

  it("changes the classes by exactly the change, and redetermined is previous plus change", () => {
    const previous = { I: 1000, II: 1500, III: 3000, V: 10000, VI: 4000, VII: 2000 };
    for (const change of [-9000, -1, 0, 1, 750, 12000]) {
      const lines = supplementalStatementLines(change, previous, values)!;
      expect(lines.totalRedetermined - lines.totalPreviouslyReported).toBe(change);
      for (const row of ["I", "II", "III", "IV", "V", "VI_VII"] as const) {
        expect(lines.redetermined[row]).toBe(lines.previouslyReported[row] + lines.change[row]);
      }
      expect(lines.line3).toBe(lines.totalRedetermined);
    }
  });
});

describe("Form 8594 line 9 rows", () => {
  it("splits the reason between words into rows that fit", () => {
    const reason = Array.from({ length: 40 }, (_, index) => `word${index}`).join(" ");
    const rows = reasonRows(reason);
    expect(rows.join(" ")).toBe(reason);
    expect(rows.every((row) => row.length <= REASON_ROW_CHARACTERS)).toBe(true);
    expect(rows.length).toBeGreaterThan(1);
  });

  it("gives a word longer than a row a row of its own", () => {
    const long = "x".repeat(REASON_ROW_CHARACTERS + 5);
    expect(reasonRows(`short ${long} end`)).toEqual(["short", long, "end"]);
  });
});
