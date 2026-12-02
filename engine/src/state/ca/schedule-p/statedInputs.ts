/*
 * The answers Schedule P (540) reads that no other form holds: the stated
 * Part I adjustments, the AMTI exclusion and the AMT NOL carryover
 * (facts/kinds/caAmtAdjustments.ts), the household credits
 * (facts/kinds/caHouseholdCredits.ts), the renter's credit record
 * (facts/kinds/caRentersCredit.ts) and the answers that decide the child's
 * exemption limit (facts/kinds/childUnearnedIncome.ts).
 */

import {
  CA_AMT_ADJUSTMENT_KEYS,
  CA_AMT_KEYS,
  CA_DEPENDENT_OF_ANOTHER_KEYS,
  CA_ENTERPRISE_ZONE_KEYS,
  CA_HOUSEHOLD_CREDITS_KEY,
  CA_LAMBRA_KEYS,
  CA_NOL_KEYS,
  CA_RENTERS_CREDIT_KEY,
  CA_TTA_KEYS,
  CHILD_UNEARNED_INCOME_KEYS,
  isCaAmtiExclusion,
  isCaHouseholdCredits,
  type CaAmtAdjustmentName,
  type CaRentersCreditFactValue,
} from "../../../facts/index.js";
import { ageGroup, answer, meetsAgeCondition } from "../../../federal/8615/resolveInfo.js";
import { filingStatusOf, num, text, type ResolverInputs } from "../../../resolverInputs.js";
import { rentersRecordComplete } from "../540-2ez/rentersCredit.js";
import type { SchedulePFilingInfo } from "./filingInfo.js";

const ADJUSTMENT_NAMES = Object.keys(CA_AMT_ADJUSTMENT_KEYS) as CaAmtAdjustmentName[];

/* The stated Part I adjustments, by name; only those stated. */
function statedAdjustments(inputs: ResolverInputs): Partial<Record<CaAmtAdjustmentName, number>> {
  const stated = ADJUSTMENT_NAMES.map((name) => [name, num(inputs, CA_AMT_ADJUSTMENT_KEYS[name])]);
  return Object.fromEntries(stated.filter(([, amount]) => amount !== undefined));
}

/* The keys of the stated Part I answers that complete the schedule (an amount other than 0). */
export function statedAdjustmentFactKeys(inputs: ResolverInputs): string[] {
  const adjustments = ADJUSTMENT_NAMES.map((name) => CA_AMT_ADJUSTMENT_KEYS[name]).filter(
    (key) => (num(inputs, key) ?? 0) !== 0,
  );
  const exclusion = inputs.factByKey.get(CA_AMT_KEYS.amtiExclusion);
  return isCaAmtiExclusion(exclusion) ? [...adjustments, CA_AMT_KEYS.amtiExclusion] : adjustments;
}

/* A row list (FTB 3805V) or a { rows } fact (FTB 3805Z, 3807, 3809) with at least one row. */
function hasRows(value: unknown): boolean {
  if (Array.isArray(value)) return value.length > 0;
  const rows = (value as { rows?: unknown } | null)?.rows;
  return Array.isArray(rows) && rows.length > 0;
}

/* The NOL carryovers that can put a deduction on Part I line 16. */
const NOL_CARRYOVER_KEYS = [
  CA_NOL_KEYS.priorYearCarryovers,
  CA_ENTERPRISE_ZONE_KEYS.nolCarryovers,
  CA_LAMBRA_KEYS.nolCarryovers,
  CA_TTA_KEYS.nolCarryovers,
];

export const hasNolCarryover = (inputs: ResolverInputs) =>
  NOL_CARRYOVER_KEYS.some((key) => hasRows(inputs.factByKey.get(key)));

/*
 * "Your exemption amount is limited ... if condition 1, 2, or 3 below applies
 * to you ... Do not complete this worksheet if the child filed a joint tax
 * return for 2025 or if both parents were deceased at the end of 2025"
 * (ca-540-sched-p-inst-2025::sec::certain-children-under-age-24::b01). The
 * three conditions are Form 8615's age groups and answers (FTB 3800 reads the
 * same). Undefined while an answer is missing.
 */
function childExemptionLimited(inputs: ResolverInputs): boolean | undefined {
  if (filingStatusOf(inputs) === "married_filing_jointly") return false;
  const condition = meetsAgeCondition(inputs, ageGroup(text(inputs, "identity.dob")));
  if (condition !== true) return condition;
  const parentAlive = answer(inputs, CHILD_UNEARNED_INCOME_KEYS.parentAlive);
  return parentAlive === undefined ? undefined : parentAlive;
}

/* The answers line 22 needs while the limit is undecided, for the age group. */
function childExemptionAnswers(inputs: ResolverInputs): Record<string, unknown> {
  const group = ageGroup(text(inputs, "identity.dob"));
  if (group === undefined || group === "age_24_or_older") return {};
  if (filingStatusOf(inputs) === "married_filing_jointly") return {};
  const keys = CHILD_UNEARNED_INCOME_KEYS;
  return {
    ...(group === "under_18"
      ? {}
      : {
          [keys.earnedIncomeOverHalfOfSupport]: answer(inputs, keys.earnedIncomeOverHalfOfSupport),
        }),
    ...(group === "age_19_to_23"
      ? { [keys.fullTimeStudent]: answer(inputs, keys.fullTimeStudent) }
      : {}),
    ...(meetsAgeCondition(inputs, group) === true
      ? { [keys.parentAlive]: answer(inputs, keys.parentAlive) }
      : {}),
  };
}

function rentersRecord(inputs: ResolverInputs): CaRentersCreditFactValue | undefined {
  const record = inputs.factByKey.get(CA_RENTERS_CREDIT_KEY);
  return typeof record === "object" && record !== null
    ? (record as CaRentersCreditFactValue)
    : undefined;
}

function rentersClaimable(inputs: ResolverInputs): boolean {
  const joint = filingStatusOf(inputs) === "married_filing_jointly";
  const taxpayer = inputs.factByKey.get(CA_DEPENDENT_OF_ANOTHER_KEYS.taxpayer) === true;
  const spouse = inputs.factByKey.get(CA_DEPENDENT_OF_ANOTHER_KEYS.spouse) === true;
  return taxpayer || (joint && spouse);
}

/* The slots the stated answers fill. */
export function statedSchedulePInfo(inputs: ResolverInputs): Partial<SchedulePFilingInfo> {
  const exclusion = inputs.factByKey.get(CA_AMT_KEYS.amtiExclusion);
  const household = inputs.factByKey.get(CA_HOUSEHOLD_CREDITS_KEY);
  return {
    caAmtAdjustments: statedAdjustments(inputs),
    caAmtiExclusion: isCaAmtiExclusion(exclusion) ? exclusion : undefined,
    caAmtNolCarryover: num(inputs, CA_AMT_KEYS.nolCarryover),
    childExemptionLimited: childExemptionLimited(inputs) === true,
    childExemptionWaits: childExemptionLimited(inputs) === undefined,
    caHouseholdCredits: isCaHouseholdCredits(household) ? household : undefined,
    caRentersCreditRecord: rentersRecord(inputs),
    caRentersClaimable: rentersClaimable(inputs),
  };
}

/*
 * The stated answers the schedule asks for once it is completed: the AMT NOL
 * carryover when the return carries a regular NOL (line 20, read against line
 * 16), the child's answers (line 22), and a renter's record that stops short
 * (line 15, as Form 540 2EZ asks it).
 */
export function statedAnswersRequired(inputs: ResolverInputs): Record<string, unknown> {
  const record = rentersRecord(inputs);
  const joint = filingStatusOf(inputs) === "married_filing_jointly";
  return {
    ...(hasNolCarryover(inputs)
      ? { [CA_AMT_KEYS.nolCarryover]: num(inputs, CA_AMT_KEYS.nolCarryover) }
      : {}),
    ...childExemptionAnswers(inputs),
    ...(record !== undefined && !rentersRecordComplete(record, joint, rentersClaimable(inputs))
      ? { [CA_RENTERS_CREDIT_KEY]: undefined }
      : {}),
  };
}
