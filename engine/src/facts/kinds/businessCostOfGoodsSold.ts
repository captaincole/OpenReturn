/*
 * Schedule C Part III, cost of goods sold: the answers of a business that
 * sells goods (business.ts sellsGoods true). They sit in the business fact
 * (costOfGoodsSold); the taxpayer states each amount from the business's books.
 */

/* Part III line 33: a method used to value closing inventory. */
export type InventoryMethod = "cost" | "lower_of_cost_or_market" | "other";

/* Lines 33 to 41. A line with no amount is blank. */
export interface BusinessCostOfGoodsSold {
  /* Line 33: the method or methods used to value closing inventory. */
  inventoryMethods?: InventoryMethod[];
  /* Line 34: a change in determining quantities, costs or valuations between opening and closing inventory. */
  inventoryChange?: boolean;
  /* Line 35: inventory at the beginning of the year (0 when none). */
  beginningInventory?: number;
  /*
   * Line 36: purchases of goods for sale, before the cost of items withdrawn for personal use.
   * A maker's raw materials and parts go here (irs-pub-334-2025::sec::line-36-purchases-less-cost-of::b01:
   * "this includes the cost of all raw materials or parts purchased for manufacture into a finished product").
   */
  purchases?: number;
  /* Line 36: the cost of items withdrawn for personal use, subtracted from purchases. */
  personalWithdrawals?: number;
  /* Line 37: direct and indirect labor of a maker (irs-pub-334-2025::sec::line-37-cost-of-labor::b01). */
  costOfLabor?: number;
  /*
   * Line 38: materials and supplies used in making the goods (irs-pub-334-2025::sec::line-39-other-costs::b01:
   * "Materials and supplies, such as hardware and chemicals, used in manufacturing goods").
   */
  materialsAndSupplies?: number;
  /*
   * Line 39: other costs, such as containers that are part of the product and freight-in
   * (irs-pub-334-2025::sec::line-39-other-costs-2::b01).
   */
  otherCosts?: number;
  /* Line 41: inventory at the end of the year (0 when none). */
  endingInventory?: number;
}

const INVENTORY_METHODS: readonly unknown[] = ["cost", "lower_of_cost_or_market", "other"];

const AMOUNT_KEYS: ReadonlyArray<keyof BusinessCostOfGoodsSold> = [
  "beginningInventory",
  "purchases",
  "personalWithdrawals",
  "costOfLabor",
  "materialsAndSupplies",
  "otherCosts",
  "endingInventory",
];

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const isOptionalAmount = (value: unknown): boolean =>
  value === undefined || (typeof value === "number" && Number.isFinite(value) && value >= 0);

const isInventoryMethods = (value: unknown): boolean =>
  value === undefined ||
  (Array.isArray(value) && value.every((method) => INVENTORY_METHODS.includes(method)));

/* Undefined, or Part III answers whose amounts are numbers at least 0. */
export function isBusinessCostOfGoodsSold(
  value: unknown,
): value is BusinessCostOfGoodsSold | undefined {
  if (value === undefined) return true;
  if (!isRecord(value)) return false;
  return (
    isInventoryMethods(value.inventoryMethods) &&
    (value.inventoryChange === undefined || typeof value.inventoryChange === "boolean") &&
    AMOUNT_KEYS.every((key) => isOptionalAmount(value[key]))
  );
}
