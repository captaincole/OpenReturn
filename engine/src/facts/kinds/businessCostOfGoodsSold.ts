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
  /* Line 36: purchases of goods for sale, before the cost of items withdrawn for personal use. */
  purchases?: number;
  /* Line 36: the cost of items withdrawn for personal use, subtracted from purchases. */
  personalWithdrawals?: number;
  costOfLabor?: number; // 37
  materialsAndSupplies?: number; // 38
  otherCosts?: number; // 39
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
