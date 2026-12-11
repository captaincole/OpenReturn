/*
 * The gross receipts test counts all of the taxpayer's businesses (section
 * 448(c); irs-8990-inst-2025::sec::who-must-file::b07). Two Schedule C
 * businesses of $20 million and $15 million, only the first with interest:
 * without the small business answers, the limit holds the interest and the
 * form asks (law audit schedule-c-F15).
 */

import { describe, expect, it } from "vitest";
import { makeBusinessFactKey, type BusinessFactValue } from "../../../../src/facts/index.js";
import { interestLimitEffects } from "../../../../src/federal/8990/reduction.js";

const businessA = {
  key: makeBusinessFactKey("a"),
  value: {
    activity: "wholesale",
    grossReceipts: 20_000_000,
    sellsGoods: false,
    expenses: { otherInterest: 100_000 },
  } as BusinessFactValue,
};

const businessB = (grossReceipts: number) => ({
  key: makeBusinessFactKey("b"),
  value: { activity: "retail", grossReceipts, sellsGoods: false } as BusinessFactValue,
});

const facts = [businessA, businessB(15_000_000)].map(({ key, value }) => ({
  key,
  value,
  category: "self_employment",
}));

/* The return's activities: these Schedule C businesses and nothing else. */
const only = <T>(businesses: T[]) => ({ businesses, rentals: [], farms: [], farmRentals: [] });

describe("Form 8990's gross receipts test across businesses (schedule-c-F15)", () => {
  it("holds the interest when the businesses together pass $31 million", () => {
    const effects = interestLimitEffects(facts, false, only([businessA, businessB(15_000_000)]));
    expect(effects.get(businessA.key)).toEqual({
      kind: "hold",
      hold: { kind: "waits", answer: true },
    });
  });

  it("leaves the interest alone when they together stay under it", () => {
    const effects = interestLimitEffects(facts, false, only([businessA, businessB(5_000_000)]));
    expect(effects.size).toBe(0);
  });
});
