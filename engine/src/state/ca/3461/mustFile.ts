/*
 * Who files FTB 3461 (ca-3461-inst-2025::sec::b-who-must-file::b01): a
 * noncorporate taxpayer whose "net losses from all of your trades or
 * businesses are more than $313,000 ($626,000 for married/RDP taxpayers
 * filing a joint return)". The resolver cannot read the lines, so it bounds
 * the California net loss with the return's business losses added without
 * any income: federal Form 461's bound (the K-1s, Schedule C, the rentals and
 * their carried losses, Form 4835, a Form 4797 or Form 4684 ordinary loss, the
 * farms; federal/461/resolveInfo.ts and otherLosses.ts), plus what makes a
 * California loss larger than the federal one:
 * - a business capital loss, which California keeps as a business loss
 *   (::line-11::b01 note), up to the $3,000 line 3 can hold;
 * - the Schedule CA column B amounts of lines 3 to 6 (each line is "column A
 *   minus column B, plus column C", the form): FTB 3885A's larger California
 *   depreciation, or the larger stated California depreciation of an activity
 *   whose depreciation is one amount (schedule-ca-F3), the expenses the federal credits took off, the federal
 *   research credit, the farm labor credits and the farm's Form 8881 credit, Schedule D-1's larger California
 *   loss (line 21a) and its recapture difference;
 * - a California passive loss carried from 2024 above the federal one (FTB
 *   3801), "included in figuring the amount, if any, of your excess business
 *   loss" (::e-transition-rules::b01);
 * - California's line 8 loss when it is larger than the federal one.
 * Column C amounts only lower a California loss, so the bound leaves them
 * out. A bound can file the form with line 16 at 0 or more (QUESTIONS.md
 * item 1), never miss one.
 */

import {
  BUSINESS_LOSS_LIMIT_KEYS,
  CA_BUSINESS_LOSS_LIMIT_KEYS,
  businessCreditAddBack,
  caPassiveCarryoverOf,
  figuredLaborCreditReduction,
  rentalsOnReturn,
  researchCreditDeductionReduction,
} from "../../../facts/index.js";
import { form461OtherLosses } from "../../../federal/461/otherLosses.js";
import { businessLossesWithoutIncome } from "../../../federal/461/resolveInfo.js";
import { totalBusinessLosses } from "../../../federal/passThrough/excessBusinessLoss.js";
import { spousePropertiesOnReturn } from "../../../federal/rentals/passive.js";
import { atLeast, roundDollars, sum } from "../../../money.js";
import { filingStatusOf, num, type ResolverInputs } from "../../../resolverInputs.js";
import { californiaAdjustment } from "../3885a/lines.js";
import { caDepreciationActivities } from "../3885a/resolveInfo.js";
import { farmPlanCreditReduction } from "../schedule-ca/farmPlanCredit.js";
import {
  statedDepreciationActivities,
  statedDifference,
} from "../schedule-ca/statedDepreciation.js";
import { resolveScheduleD1Info } from "../schedule-d-1/resolveInfo.js";

/* The most capital loss line 3 can hold: Schedule D line 21's $3,000 (a separate return's $1,500 is less). */
const CAPITAL_LOSS_LIMIT = 3_000;

const lossOf = (amount: number | undefined) => atLeast(0, 0 - (amount ?? 0));

/* Line 3: the business capital loss, California's answer when stated, else the federal one. */
function capitalLoss(inputs: ResolverInputs): number {
  const california = num(inputs, CA_BUSINESS_LOSS_LIMIT_KEYS.businessCapitalGain);
  const federal = num(inputs, BUSINESS_LOSS_LIMIT_KEYS.businessCapitalGain);
  return Math.min(CAPITAL_LOSS_LIMIT, lossOf(california ?? federal));
}

/*
 * California's larger depreciation of an activity whose depreciation is one
 * stated amount (Schedule CA lines 3, 5 and 6 column B, schedule-ca/statedDepreciation.ts).
 */
function statedDepreciationSubtractions(inputs: ResolverInputs, joint: boolean): number[] {
  return statedDepreciationActivities(inputs.facts, joint).map((activity) =>
    activity.california === undefined
      ? 0
      : statedDifference({ ...activity, california: activity.california }).subtraction,
  );
}

/* Lines 3 to 6, column B: the California deductions the federal return does not take. */
function columnBAmounts(inputs: ResolverInputs, joint: boolean): number {
  const depreciation = caDepreciationActivities(inputs).map(
    (activity) => californiaAdjustment(activity.depreciation)?.subtraction ?? 0,
  );
  const statedDepreciation = statedDepreciationSubtractions(inputs, joint);
  const scheduleD1 = resolveScheduleD1Info(inputs);
  return sum(
    ...depreciation,
    ...statedDepreciation,
    businessCreditAddBack(inputs.facts, joint),
    researchCreditDeductionReduction(inputs.facts, joint),
    figuredLaborCreditReduction(inputs.facts, joint).reduction,
    farmPlanCreditReduction(inputs.facts, joint),
    scheduleD1.scheduleD1?.line21a,
    scheduleD1.scheduleD1Recapture?.subtraction,
  );
}

/* Line 5: each rental's California carried passive loss above its federal one (FTB 3801). */
function carriedPassiveLosses(inputs: ResolverInputs, joint: boolean): number {
  const { properties } = rentalsOnReturn(inputs.facts, joint);
  return sum(
    ...properties.map(({ key, value }) =>
      atLeast(
        0,
        (caPassiveCarryoverOf(inputs.facts, key) ?? 0) - (value.priorYearUnallowedLoss ?? 0),
      ),
    ),
  );
}

/*
 * The California business losses added without any income, positive, and the
 * K-1 keys that reach them; undefined while a business amount is unknown.
 */
export function californiaBusinessLosses(inputs: ResolverInputs) {
  const { k1Losses, other, line8Loss, entityKeys } = businessLossesWithoutIncome(inputs);
  if (other === undefined) return undefined;
  const more = form461OtherLosses(inputs);
  const federal = totalBusinessLosses(k1Losses, {
    ...other,
    ordinaryLosses: more.ordinaryLosses,
    otherScheduleELosses: more.otherScheduleELosses,
  });
  const joint = spousePropertiesOnReturn(filingStatusOf(inputs));
  const californiaLine8 = lossOf(num(inputs, CA_BUSINESS_LOSS_LIMIT_KEYS.otherBusinessIncome));
  const losses = sum(
    federal,
    Math.max(line8Loss, californiaLine8),
    capitalLoss(inputs),
    columnBAmounts(inputs, joint),
    carriedPassiveLosses(inputs, joint),
  );
  return { losses: roundDollars(losses), entityKeys };
}
