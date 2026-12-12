/*
 * The activities on this return as the forms read them: each one's interest
 * lines after Form 8990's limit on business interest (federal/8990/reduction.ts).
 * The limit reads every activity before it (businessesBeforeInterestLimit,
 * rentalsBeforeInterestLimit, farmsBeforeInterestLimit and the Form 4835 farm
 * rentals), because adjusted taxable income adds the income of every trade or
 * business under the limit, and the disallowed interest is split among them in
 * proportion (irs-8990-inst-2025::sec::line-30::b02).
 */

import type { LimitActivities } from "../../federal/8990/activities.js";
import {
  interestLimitEffects,
  limitMayReach,
  withInterestEffects,
} from "../../federal/8990/reduction.js";
import { farmRentalsOnReturn as statedFarmRentals } from "../../federal/rentals/interestLimit.js";
import { businessesBeforeInterestLimit, rentalsBeforeInterestLimit } from "./activitiesOnReturn.js";
import { statedBusinessesOnReturn } from "./business.js";
import { farmsBeforeInterestLimit, statedFarmsOnReturn } from "./farm.js";
import { statedRentalsOnReturn } from "./rental.js";

type FactRow = { key: string; value: unknown; category: string };

/* Every activity of the return before the limit: what Form 8990 reads (resolveInfo.ts, reduction.ts). */
export function activitiesBeforeInterestLimit(
  facts: ReadonlyArray<FactRow>,
  joint: boolean,
): LimitActivities {
  return {
    businesses: businessesBeforeInterestLimit(facts, joint).businesses,
    rentals: rentalsBeforeInterestLimit(facts, joint).properties,
    farms: farmsBeforeInterestLimit(facts, joint).farms,
    farmRentals: statedFarmRentals(facts, joint),
  };
}

/* The activities as stated: enough to see whether the limit may reach one (reduction.ts limitMayReach). */
const statedActivities = (facts: ReadonlyArray<FactRow>, joint: boolean): LimitActivities => ({
  businesses: statedBusinessesOnReturn(facts, joint).businesses,
  rentals: statedRentalsOnReturn(facts, joint).properties,
  farms: statedFarmsOnReturn(facts, joint).farms,
  farmRentals: statedFarmRentals(facts, joint),
});

type Effects = ReturnType<typeof interestLimitEffects>;

/*
 * The effects of one facts list, figured once: every form reads the
 * activities many times, and the facts of an evaluation never change (a
 * changed list is a new array, so it is figured again).
 */
const effectsByFacts = new WeakMap<ReadonlyArray<FactRow>, Map<boolean, Effects>>();

function effectsOn(facts: ReadonlyArray<FactRow>, joint: boolean): Effects {
  const known = effectsByFacts.get(facts)?.get(joint);
  if (known !== undefined) return known;
  const effects = limitMayReach(facts, statedActivities(facts, joint))
    ? interestLimitEffects(facts, joint, activitiesBeforeInterestLimit(facts, joint))
    : new Map();
  const byJoint = effectsByFacts.get(facts) ?? new Map<boolean, Effects>();
  byJoint.set(joint, effects);
  effectsByFacts.set(facts, byJoint);
  return effects;
}

/* businessesBeforeInterestLimit, with lines 16a and 16b after Form 8990's limit (federal/8990/receivers.ts reads the hold). */
export function businessesOnReturn(facts: ReadonlyArray<FactRow>, joint: boolean) {
  const result = businessesBeforeInterestLimit(facts, joint);
  return { ...result, businesses: withInterestEffects(result.businesses, effectsOn(facts, joint)) };
}

const label =
  (form: string) =>
  (reason: string): string =>
    `Form 8990 limits this ${form}'s interest, and the limit cannot be figured: ${reason}`;

/* rentalsBeforeInterestLimit, with lines 12 and 13 after Form 8990's limit. */
export function rentalsOnReturn(facts: ReadonlyArray<FactRow>, joint: boolean) {
  const result = rentalsBeforeInterestLimit(facts, joint);
  const properties = withInterestEffects(
    result.properties,
    effectsOn(facts, joint),
    label("rental"),
  );
  return { ...result, properties };
}

/* farmsBeforeInterestLimit, with lines 21a and 21b after Form 8990's limit. */
export function farmsOnReturn(facts: ReadonlyArray<FactRow>, joint: boolean) {
  const result = farmsBeforeInterestLimit(facts, joint);
  return {
    ...result,
    farms: withInterestEffects(result.farms, effectsOn(facts, joint), label("farm")),
  };
}

/* The Form 4835 farm rentals of this return, with lines 19a and 19b after Form 8990's limit. */
export function farmRentalsWithInterestLimit(facts: ReadonlyArray<FactRow>, joint: boolean) {
  return withInterestEffects(
    statedFarmRentals(facts, joint),
    effectsOn(facts, joint),
    label("farm rental"),
  );
}
