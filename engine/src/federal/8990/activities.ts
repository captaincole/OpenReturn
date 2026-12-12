/*
 * The activities Form 8990 reads, before the limit: the Schedule C
 * businesses, the Schedule E rentals, the Schedule F farms and the Form 4835
 * farm rentals. The facts layer hands them in (facts/kinds/interestLimitOnReturn.ts),
 * so nothing here reads the return.
 *
 * Which ones are under the limit. Line 1 is the interest of every trade or
 * business under it: "Interest expense that is allocable to an excepted trade
 * or business is not treated as business interest expense"
 * (irs-8990-inst-2025::sec::who-must-file::b16). The excepted ones include "An
 * electing real property trade or business, • An electing farming business"
 * (::who-must-file::b02). A rental's interest is business interest only when
 * the rental is a trade or business (irs-1040se-inst-2025::sec::lines-12-and-13::b02).
 * A Form 4835 farm rental is a farming business: crop-share rent puts the owner
 * in the business of farming (irs-pub-225-2025::sec::business-of-farming::b01).
 * The answers say it (businessInterestLimit.ts): rentalsAndFarmsOutsideLimit
 * true puts every rental and farm outside; false puts each one under the
 * limit unless its fact says it is not a trade or business or the answers name
 * it in exceptedBusinessKeys (an election, made activity by activity).
 */

import type { BusinessFactValue } from "../../facts/kinds/business.js";
import type { BusinessInterestLimitFactValue } from "../../facts/kinds/businessInterestLimit.js";
import type { FarmFactValue } from "../../facts/kinds/farm.js";
import type { FarmRentalFactValue } from "../../facts/kinds/farmRental.js";
import type { RentalFactValue } from "../../facts/kinds/rental.js";
import { roundDollars, sum } from "../../money.js";
import {
  farmRentalGrossReceipts,
  farmRentalInterestOf,
  mayBeBusiness,
  rentalInterestOf,
} from "../rentals/interestLimit.js";
import { farmGrossReceipts, farmInterestOf } from "../schedule-f/interestLimit.js";

export type Business = { key: string; value: BusinessFactValue };
export type Rental = { key: string; value: RentalFactValue };
export type Farm = { key: string; value: FarmFactValue };
export type FarmRental = { key: string; value: FarmRentalFactValue };

/* Every activity of the return, before the limit. */
export interface LimitActivities {
  businesses: Business[];
  rentals: Rental[];
  farms: Farm[];
  farmRentals: FarmRental[];
}

/* The rentals, farms and farm rentals of one group (under the limit, or that may be). */
export interface OtherActivities {
  rentals: Rental[];
  farms: Farm[];
  farmRentals: FarmRental[];
}

export const NO_OTHERS: OtherActivities = { rentals: [], farms: [], farmRentals: [] };

/* Lines 16a and 16b of a Schedule C business as printed. */
export const businessInterestOf = (business: BusinessFactValue) =>
  sum(
    roundDollars(business.expenses?.mortgageInterest),
    roundDollars(business.expenses?.otherInterest),
  );

/* The interest lines of any activity as its fact states them. */
export const interestOfOthers = (others: OtherActivities) => [
  ...others.rentals.map(({ key, value }) => ({ key, interest: rentalInterestOf(value) })),
  ...others.farms.map(({ key, value }) => ({ key, interest: farmInterestOf(value) })),
  ...others.farmRentals.map(({ key, value }) => ({ key, interest: farmRentalInterestOf(value) })),
];

/*
 * The rentals, farms and farm rentals that may be trades or businesses under
 * the limit: real estate not stated to be outside a trade or business, every
 * farm and farm rental, none named excepted; none when the answers put every
 * rental and farm outside.
 */
export function mayBeUnderLimit(
  activities: LimitActivities,
  answers: BusinessInterestLimitFactValue | undefined,
): OtherActivities {
  if (answers?.rentalsAndFarmsOutsideLimit === true) return NO_OTHERS;
  const excepted = new Set(answers?.exceptedBusinessKeys ?? []);
  const kept = <T extends { key: string }>(list: T[]) =>
    list.filter(({ key }) => !excepted.has(key));
  return {
    rentals: kept(activities.rentals.filter(({ value }) => mayBeBusiness(value))),
    farms: kept(activities.farms),
    farmRentals: kept(activities.farmRentals),
  };
}

const isEmpty = (others: OtherActivities) =>
  others.rentals.length + others.farms.length + others.farmRentals.length === 0;

/* Those under the limit; "waits" while the answers do not say for one that may be. */
export function underLimit(
  activities: LimitActivities,
  answers: BusinessInterestLimitFactValue | undefined,
): OtherActivities | "waits" {
  const candidates = mayBeUnderLimit(activities, answers);
  if (isEmpty(candidates)) return NO_OTHERS;
  return answers?.rentalsAndFarmsOutsideLimit === false ? candidates : "waits";
}

/*
 * The 2025 gross receipts of every trade or business of the return together:
 * the test takes "all trades or businesses of the taxpayer" (section 448(c)).
 * A business with no interest still counts.
 */
export function receiptsOfAll(activities: LimitActivities): number {
  return sum(
    ...activities.businesses.map(({ value }) => value.grossReceipts),
    ...activities.rentals
      .filter(({ value }) => mayBeBusiness(value))
      .map(({ value }) => value.rentsReceived),
    ...activities.farms.map(({ value }) => farmGrossReceipts(value)),
    ...activities.farmRentals.map(({ value }) => farmRentalGrossReceipts(value)),
  );
}

/* The fact keys of the activities of a group. */
export const keysOf = (others: OtherActivities): string[] => [
  ...others.rentals.map(({ key }) => key),
  ...others.farms.map(({ key }) => key),
  ...others.farmRentals.map(({ key }) => key),
];
