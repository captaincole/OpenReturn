/*
 * Each person's traditional IRA contribution limit for Form 5329 lines 10 and
 * 15, and the Roth IRA limit before its modified AGI reduction (Worksheet 2-2
 * line 6), from the W-2s and the date of birth.
 *
 * Taxable compensation is the person's W-2 wages, as the IRA Deduction
 * Worksheet reads them (box 1 less box 11, plus nontaxable combat pay, code
 * Q), and the net earnings from the person's trade or business: the profit
 * on Schedule SE line 3 less Schedule 1 lines 15 and 16 (the worksheet's line
 * 9, as Pub. 590-A reads it; decision 5329-4). Partnership self-employment earnings (K-1 box 14 code A, which the
 * engine's Schedule SE does not take) and alimony are compensation too
 * (irs-pub-590a-2025::sec::can-you-contribute-to-a-roth::b01–b02); with one of
 * them, or a Schedule SE that is still open, a limit that the known
 * compensation does not reach is a gap.
 */

import { bornBeforeJan2Of } from "../../birthDate.js";
import {
  ADJUSTMENT_KEYS,
  OTHER_INCOME_KEYS,
  SPOUSE_KEYS,
  type IraOwner,
  type W2FactValue,
} from "../../facts/index.js";
import { atLeast, roundDollars, sum } from "../../money.js";
import {
  factsInCategory,
  filingStatusOf,
  num,
  text,
  type ResolverInputs,
} from "../../resolverInputs.js";
import { passThroughEntitiesOnReturn } from "../passThrough/items.js";
import { filersOf } from "../schedule-se/copies.js";
import type { SelfEmployedPerson } from "../schedule-se/filingInfo.js";
import { resolveScheduleSEInfo } from "../schedule-se/resolveInfo.js";
import { iraAgeLimit, jointCompensationThreshold } from "./iraLimits.js";

/* 50 or older at the end of 2025: born before January 2, 1976 (the day-before-the-birthday rule). */
const AGE_50_CUTOFF_YEAR = 1976;
const COMBAT_PAY_CODE = "Q";
/* Schedule SE lines 10, 11 and 13: 12.4% and 2.9% of line 6, and one-half of their sum. */
const SOCIAL_SECURITY_RATE = 0.124;
const MEDICARE_RATE = 0.029;
const DEDUCTIBLE_SHARE = 0.5;

export const COMPENSATION_GAP =
  "The person's known compensation is under the IRA limit and the return has partnership self-employment earnings (K-1 box 14 code A), alimony or a Schedule SE that is still open, which are compensation too (irs-pub-590a-2025::sec::can-you-contribute-to-a-roth::b02); the engine does not figure that compensation here.";
export const SPOUSAL_IRA_GAP =
  'Married filing jointly with combined compensation under the two IRA limits: the Kay Bailey Hutchison spousal IRA limit (irs-5329-inst-2025::sec::line-10::b01, "see How Much Can Be Contributed?") is not figured.';

export const DOB_KEYS: Record<IraOwner, string> = {
  taxpayer: "identity.dob",
  spouse: SPOUSE_KEYS.dob,
};

/* The limit, a gap, or the date-of-birth key the limit waits for. */
export type IraLimitRead =
  | { kind: "limit"; limit: number }
  | { kind: "gap"; reason: string }
  | { kind: "waits"; key: string };

function wagesOf(inputs: ResolverInputs, owner: IraOwner): number {
  const own = factsInCategory(inputs, "wages")
    .map((row) => row.value as W2FactValue)
    .filter((w2) => (w2.owner ?? "taxpayer") === owner);
  return sum(
    ...own.map((w2) => w2.box1 - (w2.box11 ?? 0)),
    ...own.flatMap((w2) =>
      (w2.box12 ?? [])
        .filter((entry) => entry.code === COMBAT_PAY_CODE)
        .map((entry) => entry.amount),
    ),
  );
}

const isJoint = (inputs: ResolverInputs) => filingStatusOf(inputs) === "married_filing_jointly";

/*
 * Schedule SE line 13 at its most: lines 10 and 11 on all of line 6, as when
 * no wages count against the social security wage base. Line 10 can only be
 * smaller, so the compensation below is never more than the true one. The two
 * differ only when line 6 and the social security wages pass $176,100, and
 * then the compensation is far over any IRA limit.
 */
const halfTaxAtMost = (line6: number): number =>
  roundDollars(
    sum(roundDollars(line6 * SOCIAL_SECURITY_RATE), roundDollars(line6 * MEDICARE_RATE)) *
      DEDUCTIBLE_SHARE,
  );

/*
 * DECISION (2026-12-01, by the author, 5329-4): the IRA Deduction Worksheet's
 * line 9 reads "net earnings from self-employment ... minus any deductions on
 * Schedule 1, lines 15 and 16" (irs-1040-inst-2025::sec::ira-deduction-worksheet-continued::b02),
 * the term Schedule SE uses for line 4a, 92.35% of the profit. Pub. 590-A
 * says "compensation is the net earnings from your trade or business ...
 * reduced by" the plan deduction and the deductible part of the
 * self-employment tax (irs-pub-590a-2025::sec::what-is-compensation::b02–b03),
 * and Pub. 560 defines those net earnings as "gross income from your trade or
 * business ... minus allowable business deductions"
 * (irs-pub-560-2025::sec::definitions-you-need-to::b09). The engine follows
 * Pub. 590-A: the profit (Schedule SE line 3), less line 15 and line 16. Line
 * 4a already takes the 7.65% in place of the line 15 deduction, so taking
 * line 15 off it as well would take that deduction twice.
 *
 * A loss counts as 0 (::what-is-compensation::b03, "don't subtract the loss").
 * Undefined while Schedule SE is open (a waiting Schedule C line 31 or
 * Schedule F line 34). On a joint return each spouse's Schedule SE counts
 * ("your (and your spouse's if filing jointly) net earnings", ::b02).
 */
function selfEmploymentCompensation(inputs: ResolverInputs): number | undefined {
  const info = resolveScheduleSEInfo(inputs);
  const filed = info.mustFile?.["schedule-se"]?.value;
  if (filed === undefined) return undefined;
  const filers = new Set(filersOf(info));
  const people = (info.scheduleSEPeople ?? []).map((person) =>
    personEarnings(person, filers.has(person)),
  );
  if (people.some((person) => person === undefined)) return undefined;
  const profit = sum(...people.map((person) => person?.profit));
  if (profit <= 0) return 0;
  const line16 = num(inputs, ADJUSTMENT_KEYS.selfEmployedPlanDeduction) ?? 0;
  return atLeast(0, profit - sum(...people.map((person) => person?.halfTax)) - line16);
}

/*
 * One person's profit (Schedule SE line 3, a loss as 0) and the line 13 at
 * its most; undefined while the person's line 3 or line 6 waits. Line 6
 * counts only when the person's Schedule SE files.
 */
function personEarnings(person: SelfEmployedPerson, files: boolean) {
  const line3 = person.line3;
  if (line3 === undefined) {
    const open =
      person.scheduleCNetProfitWaits || person.farmNetProfitWaits || person.farmNetProfitGap;
    return open ? undefined : { profit: 0, halfTax: 0 };
  }
  if (files && person.line6 === undefined) return undefined;
  const halfTax = files ? halfTaxAtMost(person.line6 ?? 0) : 0;
  return line3 <= 0 ? { profit: 0, halfTax: 0 } : { profit: line3, halfTax };
}

/* The return's self-employment compensation counts for the taxpayer, or for either spouse on a joint return. */
const selfEmploymentCompensationOf = (
  inputs: ResolverInputs,
  owner: IraOwner,
): number | undefined =>
  owner === "taxpayer" || isJoint(inputs) ? selfEmploymentCompensation(inputs) : 0;

/* Compensation the engine does not figure here: partnership SE earnings, alimony received. */
const hasOtherCompensation = (inputs: ResolverInputs): boolean =>
  passThroughEntitiesOnReturn(inputs.facts, isJoint(inputs)).entities.some((entity) =>
    entity.items.some(
      (item) => item.type === "self_employment_earnings" && (item.amount ?? 0) !== 0,
    ),
  ) || (num(inputs, OTHER_INCOME_KEYS.alimonyReceived) ?? 0) > 0;

const age50 = (inputs: ResolverInputs, owner: IraOwner): boolean | undefined =>
  bornBeforeJan2Of(text(inputs, DOB_KEYS[owner]), AGE_50_CUTOFF_YEAR);

const otherOwner = (owner: IraOwner): IraOwner => (owner === "taxpayer" ? "spouse" : "taxpayer");

/* The wages that count: the person's, or on a joint return the couple's. */
const countedWages = (inputs: ResolverInputs, owner: IraOwner): number =>
  isJoint(inputs)
    ? wagesOf(inputs, owner) + wagesOf(inputs, otherOwner(owner))
    : wagesOf(inputs, owner);

/*
 * The compensation that counts: the wages and the self-employment
 * compensation the engine figures (known), and whether the return has
 * compensation it does not figure here (more), which can only add to it.
 */
function countedCompensation(
  inputs: ResolverInputs,
  owner: IraOwner,
): { known: number; more: boolean } {
  const selfEmployment = selfEmploymentCompensationOf(inputs, owner);
  return {
    known: sum(countedWages(inputs, owner), selfEmployment),
    more: selfEmployment === undefined || hasOtherCompensation(inputs),
  };
}

/*
 * A joint return whose combined compensation reaches the two limits at their
 * most, $16,000: whatever the ages, each spouse has room for a full limit.
 */
export const coupleReachesBothLimits = (inputs: ResolverInputs): boolean =>
  countedCompensation(inputs, "taxpayer").known >= jointCompensationThreshold(true, true);

/*
 * An amount no limit can be under, whatever the ages: within $7,000 and the
 * compensation (or, on a joint return, combined compensation that reaches
 * $16,000). Then the date of birth changes nothing, and the caller need not
 * ask for it.
 */
export function withinEveryLimit(inputs: ResolverInputs, owner: IraOwner, amount: number): boolean {
  if (amount <= 0) return true;
  if (isJoint(inputs)) return amount <= iraAgeLimit(false) && coupleReachesBothLimits(inputs);
  return amount <= Math.min(iraAgeLimit(false), countedCompensation(inputs, owner).known);
}

/*
 * The smaller of the age limit and the compensation (irs-5329-inst-2025::sec::line-10::b01),
 * or on a joint return the age limit when the couple's compensation reaches
 * the two limits.
 */
export function iraLimitOf(inputs: ResolverInputs, owner: IraOwner): IraLimitRead {
  const joint = isJoint(inputs);
  const compensation = countedCompensation(inputs, owner);
  const older = age50(inputs, owner);
  if (older === undefined) return { kind: "waits", key: DOB_KEYS[owner] };
  const other = joint ? age50(inputs, otherOwner(owner)) : false;
  if (other === undefined) return { kind: "waits", key: DOB_KEYS[otherOwner(owner)] };
  const threshold = joint ? jointCompensationThreshold(older, other) : iraAgeLimit(older);
  if (compensation.known < threshold && compensation.more)
    return { kind: "gap", reason: COMPENSATION_GAP };
  if (joint) {
    return compensation.known < threshold
      ? { kind: "gap", reason: SPOUSAL_IRA_GAP }
      : { kind: "limit", limit: iraAgeLimit(older) };
  }
  return { kind: "limit", limit: Math.min(iraAgeLimit(older), compensation.known) };
}
