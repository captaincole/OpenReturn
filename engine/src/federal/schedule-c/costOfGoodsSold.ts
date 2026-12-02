/*
 * Schedule C Part III, cost of goods sold (lines 35 to 42), and line 4. Pure
 * arithmetic on the business fact's costOfGoodsSold answers, each line rounded
 * to the dollar; the totals add the rounded lines (CLAUDE.md, whole-dollar
 * rounding). Source: the form face (irs-1040sc-face-2025::sec::face-part-iii::b01)
 * and Pub. 334, chapter 6 (irs-pub-334-2025::sec::figuring-cost-of-goods-sold::b02).
 */

// The fact kinds themselves, not the facts index: schedule-c/lines.ts reads this file (see its import).
import type { BusinessFactValue } from "../../facts/kinds/business.js";
import type { BusinessCostOfGoodsSold } from "../../facts/kinds/businessCostOfGoodsSold.js";
import { roundDollars, sum } from "../../money.js";

export interface CostOfGoodsSoldLines {
  line35: number;
  line36: number | undefined;
  line37: number | undefined;
  line38: number | undefined;
  line39: number | undefined;
  line40: number;
  line41: number;
  line42: number;
}

/*
 * The answers Part III cannot be filled without: the valuation method
 * (line 33, irs-1040sc-inst-2025::sec::line-33::b01), the line 34 question,
 * and the two inventories (lines 35 and 41; 0 when there is none). The cost
 * lines (36 to 39) are amounts the business may not have: blank when not stated.
 */
export function costOfGoodsSoldOpen(business: BusinessFactValue): boolean {
  if (business.sellsGoods !== true) return false;
  const answers = business.costOfGoodsSold;
  return (
    answers === undefined ||
    answers.inventoryMethods === undefined ||
    answers.inventoryMethods.length === 0 ||
    answers.inventoryChange === undefined ||
    answers.beginningInventory === undefined ||
    answers.endingInventory === undefined
  );
}

/*
 * Line 36: "Purchases less cost of items withdrawn for personal use"; cents
 * kept until the line's total (irs-pub-334-2025::sec::line-36-purchases-less-cost-of::b02:
 * "you must exclude this cost from the total amount of merchandise you bought for sale").
 */
function line36(answers: BusinessCostOfGoodsSold): number | undefined {
  if (answers.purchases === undefined && answers.personalWithdrawals === undefined) {
    return undefined;
  }
  return roundDollars((answers.purchases ?? 0) - (answers.personalWithdrawals ?? 0));
}

/*
 * Lines 35 to 42 of a business that sells goods; undefined for a business that
 * sells no goods (no Part III: irs-pub-334-2025::sec::figuring-gross-profit::b01,
 * "Businesses that sell services. You don't have to figure the cost of goods
 * sold"), or while an answer waits. Line 40 adds lines 35 through 39; line 42
 * is line 40 less line 41 (the form face).
 */
export function costOfGoodsSoldLines(
  business: BusinessFactValue,
): CostOfGoodsSoldLines | undefined {
  const answers = business.costOfGoodsSold;
  if (business.sellsGoods !== true || costOfGoodsSoldOpen(business) || !answers) return undefined;
  const line35 = roundDollars(answers.beginningInventory ?? 0);
  const purchased = line36(answers);
  const line37 = roundDollars(answers.costOfLabor);
  const line38 = roundDollars(answers.materialsAndSupplies);
  const line39 = roundDollars(answers.otherCosts);
  // A blank line adds nothing (money.ts sum).
  const line40 = sum(line35, purchased, line37, line38, line39);
  const line41 = roundDollars(answers.endingInventory ?? 0);
  return {
    line35,
    line36: purchased,
    line37,
    line38,
    line39,
    line40,
    line41,
    line42: line40 - line41,
  };
}

/* Line 4: line 42 for a business that sells goods (the form face: "Cost of goods sold (from line 42)"). */
export function costOfGoodsSold(business: BusinessFactValue): number | undefined {
  return costOfGoodsSoldLines(business)?.line42;
}
