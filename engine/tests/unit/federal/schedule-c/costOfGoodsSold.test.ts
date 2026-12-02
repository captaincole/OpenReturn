/*
 * Schedule C Part III (lines 35 to 42), line 4 and line 5. Sources: Pub. 334
 * (2025), chapter 6 and its income statement example
 * (irs-pub-334-2025::sec::income-statement-year-ended-december::b01), and the
 * form face (irs-1040sc-face-2025::sec::face-part-iii::b01).
 */

import { describe, expect, it } from "vitest";
import type { BusinessCostOfGoodsSold, BusinessFactValue } from "../../../../src/facts/index.js";
import {
  costOfGoodsSold,
  costOfGoodsSoldLines,
  costOfGoodsSoldOpen,
} from "../../../../src/federal/schedule-c/costOfGoodsSold.js";
import { grossProfit, netReceipts } from "../../../../src/federal/schedule-c/lines.js";

const ANSWERS: BusinessCostOfGoodsSold = {
  inventoryMethods: ["cost"],
  inventoryChange: false,
  beginningInventory: 0,
  endingInventory: 0,
};

const store = (
  answers: Partial<BusinessCostOfGoodsSold> | undefined,
  change: Partial<BusinessFactValue> = {},
): BusinessFactValue => ({
  activity: "retail",
  grossReceipts: 10000,
  sellsGoods: true,
  materiallyParticipated: true,
  costOfGoodsSold: answers === undefined ? undefined : { ...ANSWERS, ...answers },
  ...change,
});

describe("Pub. 334, the income statement example", () => {
  // Gross receipts $400,000, returns $14,940; inventory $37,845 and $32,955; purchases $285,900 less $2,650 withdrawn.
  const business = store(
    {
      beginningInventory: 37845,
      purchases: 285900,
      personalWithdrawals: 2650,
      endingInventory: 32955,
    },
    { grossReceipts: 400000, returnsAndAllowances: 14940 },
  );

  it("figures lines 35 to 42", () => {
    expect(costOfGoodsSoldLines(business)).toEqual({
      line35: 37845,
      line36: 283250,
      line37: undefined,
      line38: undefined,
      line39: undefined,
      line40: 321095,
      line41: 32955,
      line42: 288140,
    });
  });

  it("line 4 is line 42, and line 5 is net receipts less line 4", () => {
    expect(netReceipts(business)).toBe(385060);
    expect(costOfGoodsSold(business)).toBe(288140);
    expect(grossProfit(business)).toBe(96920);
  });
});

describe("lines 35 to 42", () => {
  it("line 40 adds lines 35 through 39", () => {
    const lines = costOfGoodsSoldLines(
      store({
        beginningInventory: 1000,
        purchases: 2000,
        costOfLabor: 300,
        materialsAndSupplies: 400,
        otherCosts: 50,
        endingInventory: 750,
      }),
    )!;
    expect(lines.line40).toBe(1000 + 2000 + 300 + 400 + 50);
    expect(lines.line42).toBe(lines.line40 - lines.line41);
    expect(lines.line42).toBe(3000);
  });

  it("line 36 keeps the cents of purchases and withdrawals until its total", () => {
    // $1,000.60 less $0.20 is $1,000.40, which rounds to $1,000 (each part rounded first: $1,001 - $0).
    const lines = costOfGoodsSoldLines(store({ purchases: 1000.6, personalWithdrawals: 0.2 }))!;
    expect(lines.line36).toBe(1000);
  });

  it("each line rounds to the dollar, and line 40 adds the rounded lines", () => {
    const lines = costOfGoodsSoldLines(
      store({ beginningInventory: 100.5, costOfLabor: 200.5, endingInventory: 0.49 }),
    )!;
    expect([lines.line35, lines.line37, lines.line40, lines.line41]).toEqual([101, 201, 302, 0]);
    expect(lines.line42).toBe(302);
  });

  it("a cost line with no amount is blank; the inventories print 0", () => {
    const lines = costOfGoodsSoldLines(store({}))!;
    expect(lines).toEqual({
      line35: 0,
      line36: undefined,
      line37: undefined,
      line38: undefined,
      line39: undefined,
      line40: 0,
      line41: 0,
      line42: 0,
    });
  });

  it("withdrawals with no purchases make line 36 negative, as the form's arithmetic gives", () => {
    expect(costOfGoodsSoldLines(store({ personalWithdrawals: 40 }))?.line36).toBe(-40);
  });
});

describe("the answers Part III needs", () => {
  it.each([
    ["no Part III answers", undefined, true],
    ["no valuation method", { inventoryMethods: undefined }, true],
    ["an empty list of methods", { inventoryMethods: [] }, true],
    ["no line 34 answer", { inventoryChange: undefined }, true],
    ["no beginning inventory", { beginningInventory: undefined }, true],
    ["no ending inventory", { endingInventory: undefined }, true],
    ["all answered, no cost lines", {}, false],
  ] as Array<[string, Partial<BusinessCostOfGoodsSold> | undefined, boolean]>)(
    "%s",
    (_, answers, open) => {
      const business = store(answers);
      expect(costOfGoodsSoldOpen(business)).toBe(open);
      expect(costOfGoodsSoldLines(business) === undefined).toBe(open);
      expect(grossProfit(business) === undefined).toBe(open);
    },
  );
});

describe("a business that sells no goods", () => {
  it("has no Part III and no line 4: line 5 is net receipts", () => {
    const business = store(ANSWERS, { sellsGoods: false, returnsAndAllowances: 500 });
    expect(costOfGoodsSoldOpen(business)).toBe(false);
    expect(costOfGoodsSoldLines(business)).toBeUndefined();
    expect(costOfGoodsSold(business)).toBeUndefined();
    expect(grossProfit(business)).toBe(9500);
  });

  it("waits with line 5 while the sells-goods answer is open", () => {
    const business = store(ANSWERS, { sellsGoods: undefined });
    expect(costOfGoodsSoldOpen(business)).toBe(false);
    expect(grossProfit(business)).toBeUndefined();
  });
});
