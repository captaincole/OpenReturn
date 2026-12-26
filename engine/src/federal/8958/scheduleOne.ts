/*
 * Form 8958 lines 5 and 8 compare the filer's statements with the source
 * amounts. Schedule 1 lines 3 and 5 already include the tax rules and limits.
 * Restore just the cents lost when a directly stated amount was printed on
 * Schedule C or E, never change the amounts carried to the return.
 */
import type { BusinessFactValue } from "../../facts/index.js";
import { roundDollars, sum } from "../../money.js";
import { dwellingUseOf } from "../rentals/dwellingUse.js";
import { deniedBy280E } from "../schedule-c/subjectTo280E.js";
import type { RentalProperty } from "../schedule-e/filingInfo.js";
import { line21Amount } from "../schedule-e/rentalLines.js";

const cents = (amount: number | undefined) =>
  amount === undefined ? 0 : amount - roundDollars(amount);

// Schedule C lines 35–41. Purchases less personal withdrawals are rounded together on line 36.
function goodsCents({ sellsGoods, costOfGoodsSold: goods }: BusinessFactValue): number {
  if (!sellsGoods || !goods) return 0;
  return (
    cents(goods.beginningInventory) +
    cents((goods.purchases ?? 0) - (goods.personalWithdrawals ?? 0)) +
    cents(goods.costOfLabor) +
    cents(goods.materialsAndSupplies) +
    cents(goods.otherCosts) -
    cents(goods.endingInventory)
  );
}

function businessDifference(business: BusinessFactValue): number {
  // Form 6198 may replace the loss. Its allowed amount stands.
  if (business.allInvestmentAtRisk === false) return 0;
  const receipts =
    cents(business.grossReceipts) -
    cents(business.returnsAndAllowances) +
    cents(business.otherIncome) -
    goodsCents(business);
  if (deniedBy280E(business)) return receipts;
  const expenses = Object.entries(business.expenses ?? {}).map(([key, amount]) => {
    if (key === "carAndTruck" && business.vehicles?.length) return 0;
    if (key === "depreciation" && business.depreciation) return 0;
    return cents(amount);
  });
  const other = (business.otherExpenses ?? []).map(({ amount }) => cents(amount));
  return receipts - sum(...expenses, ...other);
}

export function businessCents(businesses: BusinessFactValue[] = []): number {
  return sum(...businesses.map(businessDifference));
}

function rentalDifference({ value, passive }: RentalProperty): number {
  // A passive loss may be suspended. A home may have only part of its expenses allowed.
  const net = line21Amount(value);
  if (net === undefined || (passive && net < 0)) return 0;
  const receipts = cents(value.rentsReceived) + cents(value.royaltiesReceived);
  if (dwellingUseOf(value) !== "no_personal_use") return receipts;
  const expenses = Object.entries(value.expenses ?? {}).map(([key, amount]) => {
    if (key === "autoAndTravel" && value.vehicles?.length) return 0;
    if (key === "depreciationOrDepletion" && value.depreciation) return 0;
    return typeof amount === "number" ? cents(amount) : 0;
  });
  return receipts - sum(...expenses);
}

export function rentalCents(properties: RentalProperty[] = []): number {
  return sum(...properties.map(rentalDifference));
}
