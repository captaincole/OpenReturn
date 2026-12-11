/*
 * What Form 8990's limit on business interest (section 163(j)) reads of a
 * rental and of a Form 4835 farm rental. "Interest you paid as part of your
 * rental real estate activity is not subject to the limitation on business
 * interest unless your rental real estate activity is a trade or business. If
 * your rental real estate activity is a trade or business, you must file Form
 * 8990 to deduct any interest expenses of that rental real estate activity
 * unless you meet one of the filing exceptions"
 * (irs-1040se-inst-2025::sec::lines-12-and-13::b02). A farm rental: "Your
 * interest expense could be limited. See the Instructions for Form 8990"
 * (irs-4835-inst-2025::sec::lines-19a-and-19b::b01). The limit itself, and the
 * interest each activity deducts after it, are in federal/8990 (reduction.ts).
 */

import { getFarmRentalFacts, type FarmRentalFactValue } from "../../facts/kinds/farmRental.js";
import type { RentalFactValue } from "../../facts/kinds/rental.js";
import { roundDollars, sum } from "../../money.js";

type FactRow = { key: string; value: unknown; category: string };

/* Lines 12 and 13 as the fact states them. */
export const rentalInterestOf = (value: RentalFactValue) =>
  sum(roundDollars(value.expenses?.mortgageInterest), roundDollars(value.expenses?.otherInterest));

/* Real estate whose interest may be business interest: not stated to be outside a trade or business. */
export const mayBeBusiness = (value: RentalFactValue) =>
  value.propertyType !== "royalties" && value.tradeOrBusiness !== false;

/* Form 4835 lines 19a and 19b as the fact states them. */
export const farmRentalInterestOf = (farm: FarmRentalFactValue) =>
  sum(roundDollars(farm.expenses?.mortgageInterest), roundDollars(farm.expenses?.otherInterest));

/* The Form 4835 farm rentals of this return (a spouse's only on a joint return). */
export const farmRentalsOnReturn = (facts: ReadonlyArray<FactRow>, joint: boolean) =>
  getFarmRentalFacts(facts).filter((farm) => joint || farm.value.owner !== "spouse");

/*
 * A farm rental's gross receipts for the section 448(c) test: the amounts of
 * Part I as received, before any expense (the farm's farmGrossReceipts).
 */
export function farmRentalGrossReceipts(farm: FarmRentalFactValue): number {
  return sum(
    farm.productionIncome,
    farm.cooperativeDistributions,
    farm.agriculturalProgramPayments,
    farm.cccLoansReportedUnderElection,
    farm.cccLoansForfeited,
    farm.cropInsuranceReceived,
    farm.cropInsuranceDeferredFrom2024,
    Math.max(0, farm.otherIncome ?? 0),
  );
}
