/*
 * The part of one person's Schedule SE line 13 that each of the person's
 * trades or businesses carries, for the QBI deduction. QBI takes off "the
 * deductible part of self-employment tax" (irs-8995-inst-2025::sec::determining-your-qualified-business::b01),
 * and such a deduction is "considered attributable to a trade or business to
 * the extent that the individual's gross income from the trade or business is
 * taken into account in calculating the allowable deduction, on a
 * proportionate basis to the gross income received from the trade or
 * business" (cfr-26-2025::sec::s1.199a-3::b-1-vi). The businesses are those
 * on line 2 (Schedule C line 7, gross income) and the farms on line 1a
 * (Schedule F line 9, gross income). A business Form 4361 exempts is not on
 * Schedule SE and carries none. One business alone carries all of line 13.
 */

import { atLeast, sum } from "../../money.js";
import { grossIncome as scheduleCGrossIncome } from "../schedule-c/lines.js";
import { grossIncome as farmGrossIncome } from "../schedule-f/income.js";
import type { ActivityShare } from "./filingInfo.js";
import type { Parts } from "./person.js";

export const NO_GROSS_INCOME =
  "The person's businesses on Schedule SE have no gross income above 0 together, so the deductible part of self-employment tax cannot be shared out in proportion to gross income (cfr-26-2025::sec::s1.199a-3::b-1-vi).";

export function activityShares(parts: Parts): ActivityShare[] {
  const activities = [
    ...parts.line2Businesses.map((business) => ({
      key: business.key,
      grossIncome: scheduleCGrossIncome(business.value),
    })),
    ...parts.farm.own.map((farm) => ({ key: farm.key, grossIncome: farmGrossIncome(farm.value) })),
  ];
  if (activities.length === 1) return [{ key: activities[0].key, share: 1 }];
  if (activities.some((activity) => activity.grossIncome === undefined)) {
    return activities.map((activity) => ({ key: activity.key }));
  }
  // A gross income below 0 is no gross income received.
  const total = sum(...activities.map((activity) => atLeast(0, activity.grossIncome)));
  if (total <= 0)
    return activities.map((activity) => ({ key: activity.key, gap: NO_GROSS_INCOME }));
  return activities.map((activity) => ({
    key: activity.key,
    share: atLeast(0, activity.grossIncome) / total,
  }));
}
