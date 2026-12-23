import { describe, expect, it } from "vitest";
import eicTable2025 from "../../../../src/data/eic-table-2025.json" with { type: "json" };
import {
  eicCompletedPhaseout2025,
  eicTableFormula2025,
} from "../../../../src/federal/schedule-eic/core.js";

describe("2025 EIC table closed-form formula", () => {
  it("matches every cell of all 1,374 rows in eic-table-2025.json at both ends of each band", () => {
    expect(eicTable2025.rows.length).toBe(1374);
    for (const row of eicTable2025.rows) {
      const [low, high] = row;
      for (let col = 0; col < 8; col++) {
        const children = col % 4;
        const joint = col >= 4;
        const expected = row[2 + col]!;
        const limit = eicCompletedPhaseout2025(children, joint);
        if (low! < limit) {
          expect(eicTableFormula2025(children, joint, low!)).toBe(expected);
        }
        if (high! - 1 < limit) {
          expect(eicTableFormula2025(children, joint, high! - 1)).toBe(expected);
        }
      }
    }
  });
});
