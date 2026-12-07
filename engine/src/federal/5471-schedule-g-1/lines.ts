/*
 * Schedule G-1's own arithmetic, pure: the reasonably anticipated benefits
 * (RAB) share of line 4, the intangible development costs (IDCs) of lines 7a
 * and 7b, and the platform contributions of line 5b. Amounts keep their cents
 * while they add and round once (AGENTS.md, whole-dollar rounding).
 */

import type { CostSharingArrangement, CostSharingPeriod } from "../../facts/index.js";
import { roundDollars, sum } from "../../money.js";

/* A share stated as a percentage: 40 is 40%. */
const PERCENT = 100;

/* A RAB share is a part of the whole benefit: from 0% to 100%. */
export const RAB_SHARE_MIN = 0;
export const RAB_SHARE_MAX = 100;

/* Line 1 has four rows on the paper; a row holds about 120 characters at the fill font (read on the rendered PDF). */
export const DESCRIPTION_ROWS = 4;
export const DESCRIPTION_ROW_WIDTH = 120;

const shareOf = (amount: number, percentage: number) => (amount * percentage) / PERCENT;

/* Every stated share lies between 0% and 100%. */
export function sharesAreValid(periods: readonly CostSharingPeriod[]): boolean {
  return periods.every(
    (period) =>
      period.rabSharePercentage >= RAB_SHARE_MIN && period.rabSharePercentage <= RAB_SHARE_MAX,
  );
}

/*
 * Line 4: "Enter the foreign corporation's share of reasonably anticipated
 * benefits (RAB) for the CSA during the tax year ... If the foreign
 * corporation applied more than one RAB share during the tax year in
 * determining its share of intangible development costs (IDCs), enter the RAB
 * share that was applied to IDCs incurred at the end of the year"
 * (irs-5471-inst-2025::sec::schedule-g-1::b02): the share of the last period.
 */
export function rabShareAtYearEnd(periods: readonly CostSharingPeriod[]): number | undefined {
  return periods.at(-1)?.rabSharePercentage;
}

/* Line 7a: "For the tax year, enter the total amount of IDCs for the CSA" (::schedule-g-1::b06). */
export function totalIntangibleDevelopmentCosts(periods: readonly CostSharingPeriod[]): number {
  return roundDollars(sum(...periods.map((period) => period.intangibleDevelopmentCosts)));
}

/*
 * Line 7b: "enter the amount of IDCs allocated to the foreign corporation for
 * the tax year based on the foreign corporation's RAB share" (::schedule-g-1::b06).
 * Each period's IDCs take the share applied in that period (::schedule-g-1::b02),
 * so a share updated during the year allocates each part of the year at its
 * own share. The parts keep their cents and the total rounds once.
 */
export function allocatedIntangibleDevelopmentCosts(periods: readonly CostSharingPeriod[]): number {
  const shares = periods.map((period) =>
    shareOf(period.intangibleDevelopmentCosts, period.rabSharePercentage),
  );
  return roundDollars(sum(...shares));
}

/*
 * DECISION (2026-11-29, by the author, 5471-schedule-g-1-1): line 5b is the
 * foreign corporation's RAB share of the platform contributions, not their
 * whole present value. The form face asks for "the present value of the
 * platform contributions in U.S. dollars" (irs-5471-schg1-face-2025::sec::face-page-1::b01).
 * The instructions: "Enter the foreign corporation's RAB share of the total
 * present value of all platform contributions made by the U.S. taxpayer
 * during the tax year with respect to the foreign corporation on line 5b"
 * (irs-5471-inst-2025::sec::schedule-g-1::b03). The engine follows the
 * instructions, which say how the form's line is filled, at the line 4 share,
 * the one share the form reports.
 */
export function platformContributionShare(presentValue: number, rabShare: number): number {
  return roundDollars(shareOf(presentValue, rabShare));
}

/* True when the arrangement applied more than one distinct RAB share during the tax year. */
export function hasMultipleRabShares(periods: readonly CostSharingPeriod[]): boolean {
  return new Set(periods.map((period) => period.rabSharePercentage)).size > 1;
}

/* True when any period states its own PCT-date platform contributions present value. */
export function hasPerPeriodPlatformContributions(periods: readonly CostSharingPeriod[]): boolean {
  return periods.some((period) => period.platformContributionsPresentValue !== undefined);
}

/* Line 5b from per-period platform contributions, each multiplied by its own period's RAB share (26 CFR 1.482-7(e)(1)(i)). */
export function platformContributionShareFromPeriods(
  periods: readonly CostSharingPeriod[],
): number {
  const shares = periods.map((period) =>
    shareOf(period.platformContributionsPresentValue ?? 0, period.rabSharePercentage),
  );
  return roundDollars(sum(...shares));
}

/* The answers an arrangement still needs before its schedule is complete; an empty list when none. */
export function missingAnswers(arrangement: CostSharingArrangement): string[] {
  const missing: string[] = [];
  if (!arrangement.description?.trim()) missing.push("line 1 description");
  if (typeof arrangement.becameParticipant !== "boolean") missing.push("line 2");
  if (typeof arrangement.inEffectBefore2009 !== "boolean") missing.push("line 3");
  if ((arrangement.periods ?? []).length === 0) missing.push("lines 4 and 7: RAB shares and IDCs");
  if (typeof arrangement.platformContributions !== "boolean") missing.push("line 5a");
  if (arrangement.platformContributions === true) {
    if (
      arrangement.platformContributionsPresentValue === undefined &&
      !hasPerPeriodPlatformContributions(arrangement.periods ?? [])
    ) {
      missing.push("line 5b");
    }
    if ((arrangement.pricingMethods ?? []).length === 0) missing.push("line 5c");
  }
  if (typeof arrangement.identifiedStockCompensation !== "number") missing.push("line 6b");
  if (typeof arrangement.unidentifiedStockCompensation !== "boolean") missing.push("line 6c");
  return missing;
}
