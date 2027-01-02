import {
  FEDERAL_RETURN_KEYS,
  OTHER_INCOME_KEYS,
  QUALIFYING_RELATIVE_GROSS_INCOME_LIMIT,
} from "../../facts/index.js";
import { atLeast, roundDollars, roundToPlaces, sum } from "../../money.js";
import { num, type ResolverInputs } from "../../resolverInputs.js";
import { resolveRetirementSlots } from "../1040/retirementSlots.js";
import { w2WagesForLine1a } from "../1040/wageLines.js";
import { resolve2106Info } from "../2106/resolveInfo.js";
import { resolve2441Info } from "../2441/resolveInfo.js";
import { resolve3903Info } from "../3903/resolveInfo.js";
import { resolve8839Info } from "../8839/resolveInfo.js";
import { resolve8919Info } from "../8919/resolveInfo.js";
import { NIIT_THRESHOLDS } from "./lines.js";

/* Form 8919 line 6 rounds separately for each spouse (Form 1040 line 1g). */
function form8919Wages(inputs: ResolverInputs): number[] {
  const info = resolve8919Info(inputs);
  if (info.mustFile?.["form-8919"]?.value !== true) return [];
  if (info.form8919Filers === undefined) return [info.uncollectedWagesTotal ?? 0];
  return info.form8919Filers.map((filer) => sum(...filer.rows.map((row) => row.wages)));
}

/*
 * Add only the missing pay. The bound already counts W-2 box 1, tips (1c)
 * and the Forms 1099-R on 1h. Include those pensions and distributions
 * only to round the complete line (irs-1040-inst-2025::sec::rounding-off-to-whole::b01).
 * Form 8960 line 13 starts with reported AGI, while the qualifying-relative
 * question needs the gross pay before rounding (IRC §152(d)(1)(B)).
 */
export function otherPay(inputs: ResolverInputs) {
  const excess = resolve2106Info(inputs).form2106Totals?.excessReimbursement;
  const household = atLeast(0, num(inputs, FEDERAL_RETURN_KEYS.householdEmployeeWages));
  const waiver = atLeast(0, num(inputs, FEDERAL_RETURN_KEYS.medicaidWaiverPayments));
  const firms = form8919Wages(inputs);
  const { slots } = resolveRetirementSlots(inputs);
  const moving = resolve3903Info(inputs).movingReimbursementExcess;
  const reimbursements = sum(excess, moving);
  const extra1h = sum(slots.excessDeferralWages, moving);
  const additional = sum(excess, household, waiver, ...firms, extra1h);
  const benefits = benefitsBeforeExclusions(inputs);
  if (!additional && !benefits) return { additional, benefits, reimbursements, rounding: 0 };

  // Schedule 1 lines 8t and 8u are already in box 1 but do not round with line 1a.
  const line1a = sum(
    w2WagesForLine1a(inputs),
    -(num(inputs, OTHER_INCOME_KEYS.nonqualifiedPensionInW2Box1) ?? 0),
    -(num(inputs, OTHER_INCOME_KEYS.inmateWagesInW2Box1) ?? 0),
    excess,
  );
  const line1h = sum(slots.disabilityPensionWages, slots.correctiveDistributionWages, extra1h);
  const lines = [line1a, household, waiver, ...firms, line1h];
  const rounding = sum(...lines.map((line) => roundDollars(line) - line));
  return { additional, benefits, reimbursements, rounding };
}

/*
 * Lines 1e and 1f: earned income and MAGI aren't known yet. Use Form 2441
 * line 23 (12 + 13 − 14 − 22) and Form 8839 line 23 before exclusions.
 * Line 22 of Form 2441 takes out own-business benefits. Each adoption row
 * already takes its share of W-2 code T (or the child's stated amount).
 */
function benefitsBeforeExclusions(inputs: ResolverInputs): number {
  const care = resolve2441Info(inputs);
  const adoption = resolve8839Info(inputs);
  const careBenefits = sum(
    roundDollars(care.dependentCareBenefits),
    roundDollars(care.dependentCareGracePeriodCarryover),
    -roundDollars(care.dependentCareBenefitsForfeited ?? 0),
    -roundDollars(care.dependentCareOwnBusinessBenefits ?? 0),
  );
  return sum(
    atLeast(0, careBenefits),
    ...(adoption.adoptionChildren ?? []).map((child) => child.line22),
  );
}

/*
 * Claimable-1 also uses this screen. When neither Form 8960 nor Form 8995-A
 * can reach its threshold even with all benefits, don't let an uncertain
 * exclusion hide the dependent question. The lowest NIIT threshold is below
 * every QBI threshold.
 */
export function withPossibleBenefits(income: number, pay: ReturnType<typeof otherPay>): number {
  if (!pay.additional && !pay.benefits) return income;
  /*
   * Keep the higher of gross and reported pay. Rounding wages down could
   * drop the form when interest and dividends round up on separate lines.
   */
  const upper = roundToPlaces(sum(income, atLeast(0, pay.rounding), pay.benefits), 2);
  /*
   * Forms 2106 and 3903 subtract rounded lines. Their printed excess alone
   * cannot rule out a qualifying relative (26 CFR § 301.6102-1(c)). If neither
   * tax threshold is in reach, keep the existing question in that case.
   */
  const known = roundToPlaces(income - pay.reimbursements, 2);
  return known < QUALIFYING_RELATIVE_GROSS_INCOME_LIMIT &&
    upper <= Math.min(...Object.values(NIIT_THRESHOLDS))
    ? known
    : upper;
}
