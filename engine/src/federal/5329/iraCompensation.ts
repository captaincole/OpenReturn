/*
 * Each person's traditional IRA contribution limit for Form 5329 lines 10 and
 * 15, and the Roth IRA limit before its modified AGI reduction (Worksheet 2-2
 * line 6), from the W-2s and the date of birth.
 *
 * Taxable compensation is the person's W-2 wages, as the IRA Deduction
 * Worksheet reads them (box 1 less box 11, plus nontaxable combat pay, code
 * Q). Self-employment earnings, a K-1 and alimony are compensation too
 * (irs-pub-590a-2025::sec::can-you-contribute-to-a-roth::b01–b02), and the
 * engine figures them only on the forms. When wages alone are under the age
 * limit and the return has one of them, the limit is a gap.
 */

import { bornBeforeJan2Of } from "../../birthDate.js";
import {
  OTHER_INCOME_KEYS,
  SPOUSE_KEYS,
  type IraOwner,
  type W2FactValue,
} from "../../facts/index.js";
import { sum } from "../../money.js";
import {
  factsInCategory,
  filingStatusOf,
  num,
  text,
  type ResolverInputs,
} from "../../resolverInputs.js";
import { iraAgeLimit, jointCompensationThreshold } from "./iraLimits.js";

/* 50 or older at the end of 2025: born before January 2, 1976 (the day-before-the-birthday rule). */
const AGE_50_CUTOFF_YEAR = 1976;
const COMBAT_PAY_CODE = "Q";
const OTHER_COMPENSATION_CATEGORIES = ["self_employment", "k1"];

export const COMPENSATION_GAP =
  "The person's W-2 wages are under the IRA limit and the return has self-employment, K-1 or alimony income, which is compensation too (irs-pub-590a-2025::sec::can-you-contribute-to-a-roth::b02); the engine figures that compensation only on the forms.";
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

const hasOtherCompensation = (inputs: ResolverInputs): boolean =>
  OTHER_COMPENSATION_CATEGORIES.some((category) => factsInCategory(inputs, category).length > 0) ||
  (num(inputs, OTHER_INCOME_KEYS.alimonyReceived) ?? 0) > 0;

const age50 = (inputs: ResolverInputs, owner: IraOwner): boolean | undefined =>
  bornBeforeJan2Of(text(inputs, DOB_KEYS[owner]), AGE_50_CUTOFF_YEAR);

const otherOwner = (owner: IraOwner): IraOwner => (owner === "taxpayer" ? "spouse" : "taxpayer");
const isJoint = (inputs: ResolverInputs) => filingStatusOf(inputs) === "married_filing_jointly";

/* The wages that count: the person's, or on a joint return the couple's. */
const countedWages = (inputs: ResolverInputs, owner: IraOwner): number =>
  isJoint(inputs)
    ? wagesOf(inputs, owner) + wagesOf(inputs, otherOwner(owner))
    : wagesOf(inputs, owner);

/*
 * An amount no limit can be under, whatever the ages: within $7,000 and the
 * wages (or, on a joint return, combined wages that reach $16,000). Then the
 * date of birth changes nothing, and the caller need not ask for it.
 */
export function withinEveryLimit(inputs: ResolverInputs, owner: IraOwner, amount: number): boolean {
  if (amount <= 0) return true;
  const wages = countedWages(inputs, owner);
  if (isJoint(inputs))
    return amount <= iraAgeLimit(false) && wages >= jointCompensationThreshold(true, true);
  return amount <= Math.min(iraAgeLimit(false), wages);
}

/*
 * The smaller of the age limit and the compensation (irs-5329-inst-2025::sec::line-10::b01),
 * or on a joint return the age limit when the couple's compensation reaches
 * the two limits.
 */
export function iraLimitOf(inputs: ResolverInputs, owner: IraOwner): IraLimitRead {
  const joint = isJoint(inputs);
  const wages = countedWages(inputs, owner);
  const older = age50(inputs, owner);
  if (older === undefined) return { kind: "waits", key: DOB_KEYS[owner] };
  const other = joint ? age50(inputs, otherOwner(owner)) : false;
  if (other === undefined) return { kind: "waits", key: DOB_KEYS[otherOwner(owner)] };
  const threshold = joint ? jointCompensationThreshold(older, other) : iraAgeLimit(older);
  if (wages < threshold && hasOtherCompensation(inputs))
    return { kind: "gap", reason: COMPENSATION_GAP };
  if (joint) {
    return wages < threshold
      ? { kind: "gap", reason: SPOUSAL_IRA_GAP }
      : { kind: "limit", limit: iraAgeLimit(older) };
  }
  return { kind: "limit", limit: Math.min(iraAgeLimit(older), wages) };
}
