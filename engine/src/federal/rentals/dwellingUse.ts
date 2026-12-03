/*
 * Section 280A for a rental real estate property with personal-use days, from
 * Schedule E line 2's two counts. Shared by the facts (a home rented fewer than
 * 15 days is not on the return), the passive activity tests and Schedule E.
 * The fact's days are taken as Schedule E line 2 reports them: days rented at a
 * fair rental and days of personal use, each day counted once.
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

/* The property's use, or undefined while line 2's days are unstated. */
export function dwellingUseOf(property: RentalFactValue): DwellingUse | undefined {
  if (property.propertyType === "royalties") return "no_personal_use";
  const { personalUseDays, fairRentalDays } = property;
  if (personalUseDays === 0) return "no_personal_use";
  if (personalUseDays === undefined || fairRentalDays === undefined) return undefined;
  const homeLimit = Math.max(HOME_PERSONAL_USE_DAYS, HOME_PERSONAL_USE_SHARE * fairRentalDays);
  if (personalUseDays <= homeLimit) return "personal_use";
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
