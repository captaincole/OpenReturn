/*
 * What Form 8990's limit on business interest (section 163(j)) reads of a
 * farm: "see the Instructions for Form 8990 to identify whether you are
 * required to limit your business interest expense or whether you can elect
 * not to limit your business interest expense. If you are required to limit
 * your business interest expense, include only the amount you are allowed to
 * deduct" (irs-1040sf-inst-2025::sec::lines-21a-and-21b::b01). The limit
 * itself, and the interest each farm deducts after it, are in federal/8990
 * (reduction.ts).
 */

import type { FarmFactValue } from "../../facts/kinds/farm.js";
import { roundDollars, sum } from "../../money.js";

/* Lines 21a and 21b as the farm fact states them. */
export const farmInterestOf = (value: FarmFactValue) =>
  sum(roundDollars(value.expenses?.mortgageInterest), roundDollars(value.expenses?.otherInterest));

/* Gross receipts of a farm for the section 448(c) $31 million test (without reduction for basis/COGS). */
export function farmGrossReceipts(farm: FarmFactValue): number {
  return sum(
    farm.purchasedItemSales,
    farm.productSales,
    farm.cooperativeDistributions,
    farm.agriculturalProgramPayments,
    farm.cccLoansReported,
    farm.cccLoansForfeited,
    farm.cropInsurance,
    farm.cropInsuranceFrom2024,
    farm.customHireIncome,
    Math.max(0, farm.otherIncome ?? 0),
  );
}
