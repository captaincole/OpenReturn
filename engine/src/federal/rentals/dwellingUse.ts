/*
 * Section 280A for a rental real estate property with personal-use days, from
 * Schedule E line 2's two counts. Shared by the facts (a home rented fewer than
 * 15 days is not on the return), the passive activity tests and Schedule E.
 * The fact's days are taken as Schedule E line 2 reports them: days rented at a
 * fair rental and days of personal use, each day counted once. Two more counts
 * move days for the home test only: a rented day the owner also used, and a
 * day as the main home before or after renting.
 */

import type { RentalFactValue } from "../../facts/index.js";

/* irs-1040se-inst-2025::sec::line-2::b02: used as a home above the greater of 14 days or 10% of fair rental days. */
const HOME_PERSONAL_USE_DAYS = 14;
const HOME_PERSONAL_USE_SHARE = 0.1;
/* A home rented fewer than 15 days reports no rent and no expenses (line-2::b02; section 280A(g)). */
const MIN_HOME_RENTAL_DAYS = 15;

/*
 * How section 280A treats the property:
 * - no_personal_use: a royalty, or real estate with 0 personal-use days.
 * - personal_use: some personal use, not a home; the expenses are divided by days
 *   (irs-1040se-inst-2025::sec::line-2::b03; section 280A(e)).
 * - home: used as a home and rented 15 days or more; the expenses are divided and
 *   limited to the rents (irs-pub-527-2025::sec::reporting-income-and::b02; section 280A(c)(5)).
 * - excluded: used as a home and rented fewer than 15 days; no rent and no rental
 *   expenses are reported (line-2::b02; section 280A(g)).
 */
export type DwellingUse = "no_personal_use" | "personal_use" | "home" | "excluded";

/*
 * The days of personal use for the home test: a rented day the owner also used
 * counts ("This rule doesn't apply when determining whether you used the unit
 * as a home", irs-pub-527-2025::sec::dividing-expenses::b02), and a day as the
 * main home before or after renting does not
 * (::dwelling-unit-used-as-a-home::b05).
 */
function homeTestDays(property: RentalFactValue, personalUseDays: number): number {
  const counted = personalUseDays + (property.personalUseOnRentalDays ?? 0);
  return Math.max(0, counted - (property.mainHomeDays ?? 0));
}

/* The property's use, or undefined while line 2's days are unstated. */
export function dwellingUseOf(property: RentalFactValue): DwellingUse | undefined {
  if (property.propertyType === "royalties") return "no_personal_use";
  const { personalUseDays, fairRentalDays } = property;
  const alsoUsed = (property.personalUseOnRentalDays ?? 0) > 0;
  if (personalUseDays === 0 && !alsoUsed) return "no_personal_use";
  if (personalUseDays === undefined || fairRentalDays === undefined) return undefined;
  const homeLimit = Math.max(HOME_PERSONAL_USE_DAYS, HOME_PERSONAL_USE_SHARE * fairRentalDays);
  if (homeTestDays(property, personalUseDays) <= homeLimit)
    return personalUseDays > 0 ? "personal_use" : "no_personal_use";
  return fairRentalDays < MIN_HOME_RENTAL_DAYS ? "excluded" : "home";
}

/* A home rented fewer than 15 days: off Schedule E and off the return's rental activities. */
export const isExcludedHome = (property: RentalFactValue) => dwellingUseOf(property) === "excluded";

/*
 * The part of an expense that is rental: days rented at a fair rental over all
 * days of use (Pub. 527 Worksheet 5-1 Part I, line F;
 * irs-pub-527-2025::sec::personal-use-of-dwelling::b01). 1 without personal use.
 */
export function rentalShare(property: RentalFactValue): number {
  const rental = property.fairRentalDays ?? 0;
  const personal = property.personalUseDays ?? 0;
  const total = rental + personal;
  return personal === 0 || total === 0 ? 1 : rental / total;
}

const PERCENT = 100;

/*
 * A unit with personal-use days: its depreciation answers cover the whole unit,
 * as its expenses do, and only "the part of the property used for rental
 * purposes" is depreciated (Pub. 527 Worksheet 5-1 line 6b, the rental portion;
 * irs-pub-527-2025::sec::personal-use-of-dwelling::b01). Form 4562 column (c)
 * is the "basis for depreciation (business/investment use only)", so each 2025
 * asset takes the rental share as its business use, and the older MACRS (line
 * 17) and other depreciation (lines 15 and 16) take the rental share too. Listed
 * property, or an asset that states its own use, keeps its own percentage:
 * a vehicle's use is by miles (Part V). Line 18 then holds the rental part,
 * and Schedule E does not divide it again (schedule-e/personalUse.ts).
 */
export function withRentalShareOfDepreciation(property: RentalFactValue): RentalFactValue {
  const share = rentalShare(property);
  const depreciation = property.depreciation;
  if (share === 1 || depreciation === undefined) return property;
  const part = (amount: number | undefined) => (amount === undefined ? undefined : amount * share);
  return {
    ...property,
    depreciation: {
      ...depreciation,
      assets: depreciation.assets?.map((asset) =>
        asset.listedProperty || asset.businessUsePercent !== undefined
          ? asset
          : { ...asset, businessUsePercent: share * PERCENT },
      ),
      priorYearMacrs: part(depreciation.priorYearMacrs),
      otherDepreciation: part(depreciation.otherDepreciation),
      section168f1Depreciation: part(depreciation.section168f1Depreciation),
      californiaPriorYearDepreciation: part(depreciation.californiaPriorYearDepreciation),
    },
  };
}

/* Each property with the rental share of its depreciation (withRentalShareOfDepreciation). */
export const withRentalShares = <T extends { value: RentalFactValue }>(properties: T[]): T[] =>
  properties.map((property) => ({
    ...property,
    value: withRentalShareOfDepreciation(property.value),
  }));
