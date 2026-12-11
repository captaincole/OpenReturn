/*
 * Who is an eligible individual, and for how many months (Form 8889 line 3).
 * Block ids are in irs-8889-inst-2025 unless named.
 */

import { atLeast } from "../../money.js";
import type { HsaHolder } from "./filingInfo.js";
import { partYear } from "./lines.js";

const MONTHS_IN_YEAR = 12;

/*
 * The Medicare months are asked of a person 65 or older at the end of 2025:
 * "You cannot deduct any contributions for any month in which you were
 * enrolled in Medicare" (::figuring-your-hsa-deduction::b01). Younger
 * enrollment (a disability) is rare; a stated answer still counts.
 */
export const asksMedicare = (holder: HsaHolder): boolean =>
  (holder.coverageMonths ?? 0) > 0 &&
  (holder.age65 === "before_year" || holder.age65 === "during_year");

/*
 * The months as an eligible individual on the 1st: the coverage months less
 * those enrolled in Medicare; none for a person someone can claim as a
 * dependent. Undefined while an answer waits.
 *
 * DECISION (2026-12-03, by the author, 8889-3): the instructions say "To be
 * eligible to have contributions made to your HSA ... you cannot be enrolled
 * in Medicare or be another person's dependent" (::who-must-file::b02, and
 * Pub. 969, irs-pub-969-2025::sec::qualifying-for-an-hsa-contribution::b01);
 * the statute only denies a dependent the deduction, "No deduction shall be
 * allowed under this section to any individual with respect to whom a
 * deduction under section 151 is allowable to another taxpayer"
 * (usc-26-2025::sec::s223::b-6). The engine follows the form's instructions:
 * a dependent has no eligible month, so line 3 is 0, own contributions are
 * excess, and employer contributions are excess employer contributions.
 */
export function eligibleMonthsOf(holder: HsaHolder): number | undefined {
  const months = holder.coverageMonths;
  if (months === undefined) return undefined;
  if (holder.claimableAsDependent === true) return 0;
  // The answer is asked and not stated yet (claimable-1).
  if (Object.keys(holder.claimableQuestion ?? {}).length > 0) return undefined;
  const medicare = holder.medicareMonths;
  if (asksMedicare(holder) && medicare === undefined) return undefined;
  return atLeast(0, Math.min(months, MONTHS_IN_YEAR) - atLeast(0, medicare ?? 0));
}

/*
 * Medicare, once begun, holds "for the first month such individual is
 * entitled to benefits ... and for each month thereafter"
 * (usc-26-2025::sec::s223::b-7): a person with a Medicare month in 2025 was
 * not eligible on December 1, and neither was a dependent.
 */
const ineligibleOnDecember1 = (holder: HsaHolder): boolean =>
  holder.claimableAsDependent === true || (holder.medicareMonths ?? 0) > 0;

/* The last-month rule is asked: eligible for some months and not all 12, and possibly on December 1. */
export const asksLastMonthRule = (holder: HsaHolder): boolean =>
  !ineligibleOnDecember1(holder) && partYear(eligibleMonthsOf(holder));

/*
 * Whether the last-month rule applies: eligible all 12 months, the person was
 * eligible on December 1 (::line-3::b01, rules 3 and 4); with fewer months,
 * the stated answer; undefined while it is missing (missing.ts asks).
 *
 * DECISION (2026-12-02, by the author, 8889-2): the instructions make the
 * last-month rule the person's choice, "You may consider yourself an
 * 'eligible individual' for the entire year if you are an eligible individual
 * on the 1st day of the last month of the tax year" (::who-must-file::b02);
 * the statute says the person "shall be treated" as eligible for every month
 * (usc-26-2025::sec::s223::b-8-A). The engine follows the form's
 * instructions: hsa.eligible_on_december_1 is true when the person was
 * eligible on December 1 and uses the rule, and it is asked, never assumed,
 * because the rule brings the testing period (::who-must-file::b02).
 */
export function lastMonthRuleOf(holder: HsaHolder): boolean | undefined {
  const months = eligibleMonthsOf(holder);
  if (months === undefined) return undefined;
  if (ineligibleOnDecember1(holder)) return false;
  return partYear(months) ? holder.eligibleOnDecember1 : months >= MONTHS_IN_YEAR;
}

/* Of the eligible months, the family months: all of line 1's type unless the coverage changed. */
export function familyMonthsOf(holder: HsaHolder, months: number): number {
  const allOfType = holder.coverageType === "family" ? months : 0;
  return Math.min(months, atLeast(0, holder.familyCoverageMonths ?? allOfType));
}

/*
 * The December 1 coverage must be asked: the rule applies, the coverage
 * changed, and line 1 is family, which is either the December 1 coverage or
 * the plan in effect longer (::line-1::b01). Line 1 self-only means no family
 * coverage on December 1.
 */
export function asksDecemberCoverage(holder: HsaHolder): boolean {
  const months = eligibleMonthsOf(holder);
  if (months === undefined || holder.coverageType !== "family") return false;
  const familyMonths = familyMonthsOf(holder, months);
  return lastMonthRuleOf(holder) === true && familyMonths > 0 && familyMonths < months;
}
