import { describe, expect, it } from "vitest";
import type { Form8949Box } from "../../../../src/facts/index.js";
import {
  planForm8949Copies,
  totalsByBox,
  type BoxedTrade,
} from "../../../../src/federal/8949/copyPlan.js";

function trades(box: Form8949Box, count: number, proceeds = 100, basis = 60): BoxedTrade[] {
  return Array.from({ length: count }, (_, i) => ({
    box,
    basis,
    trade: {
      tradeId: `${box}-${i}`,
      description: "X",
      quantity: 1,
      dateSold: "01/02/25",
      proceeds,
    },
  }));
}

describe("planForm8949Copies", () => {
  it("returns no copies without sales", () => {
    expect(planForm8949Copies([])).toEqual([]);
  });

  it("pairs Part I page n with Part II page n (one box per page)", () => {
    // Two parts per copy: B + D on copy 1, H + E on copy 2.
    const plan = planForm8949Copies([
      ...trades("partII.boxE", 2),
      ...trades("partI.boxH", 3),
      ...trades("partI.boxB", 7),
      ...trades("partII.boxD", 9),
    ]);
    expect(plan.map((copy) => [copy.partI?.box, copy.partII?.box])).toEqual([
      ["partI.boxB", "partII.boxD"],
      ["partI.boxH", "partII.boxE"],
    ]);
  });

  it("splits a box over 11 rows into more pages", () => {
    const plan = planForm8949Copies([...trades("partI.boxB", 7), ...trades("partII.boxD", 19)]);
    expect(plan.map((copy) => [copy.partI?.rows.length, copy.partII?.rows.length])).toEqual([
      [7, 11],
      [undefined, 8],
    ]);
  });

  it("keeps the fact order within a box", () => {
    const plan = planForm8949Copies(trades("partI.boxA", 3));
    expect(plan[0].partI?.rows.map((row) => row.trade.tradeId)).toEqual([
      "partI.boxA-0",
      "partI.boxA-1",
      "partI.boxA-2",
    ]);
  });
});

describe("totalsByBox", () => {
  it("adds proceeds and basis per box with cents, across pages", () => {
    const totals = totalsByBox([
      ...trades("partII.boxD", 12, 10.25, 4.1),
      ...trades("partII.boxE", 1, 5),
    ]);
    expect(totals["partII.boxD"]?.proceeds).toBeCloseTo(123);
    expect(totals["partII.boxD"]?.cost).toBeCloseTo(49.2);
    expect(totals["partII.boxE"]).toEqual({ proceeds: 5, cost: 60, adjustment: 0 });
  });

  it("counts a missing basis as 0", () => {
    const [sale] = trades("partII.boxE", 1, 306);
    expect(totalsByBox([{ ...sale, basis: undefined }])["partII.boxE"]).toEqual({
      proceeds: 306,
      cost: 0,
      adjustment: 0,
    });
  });

  it("adds column (g) with cents and marks the box adjusted, -0- included", () => {
    const [first, second, third] = trades("partI.boxA", 3);
    const totals = totalsByBox([
      { ...first, adjustment: { code: "W", amount: 120.4 } },
      { ...second, adjustment: { code: "W", amount: 0 } },
      third,
    ]);
    expect(totals["partI.boxA"]?.adjustment).toBeCloseTo(120.4);
    expect(totals["partI.boxA"]?.adjusted).toBe(true);
  });

  it("a row whose column (g) is a gap makes the box a gap", () => {
    const [sale] = trades("partII.boxF", 1);
    const totals = totalsByBox([{ ...sale, adjustment: { code: "H", amountGap: "no amount" } }]);
    expect(totals["partII.boxF"]?.gap).toBe("no amount");
    expect(totals["partII.boxF"]?.adjusted).toBeUndefined();
  });
});
