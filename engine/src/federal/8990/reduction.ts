/*
 * The limit's effect on the return: each activity under the limit deducts on
 * its interest lines the interest Form 8990 allows. "If you must file Form
 * 8990, figure the limit on your business interest expenses on Form 8990
 * before completing lines 16a and 16b ... report the reduced interest on lines
 * 16a and 16b" (irs-1040sc-inst-2025::sec::lines-16a-and-16b::b02); Schedule E
 * lines 12 and 13 the same (irs-1040se-inst-2025::sec::lines-12-and-13::b02);
 * Schedule F: "include only the amount you are allowed to deduct"
 * (irs-1040sf-inst-2025::sec::lines-21a-and-21b::b01); Form 4835 lines 19a and
 * 19b (irs-4835-inst-2025::sec::lines-19a-and-19b::b01). The disallowed
 * interest comes off each line in proportion (irs-8990-inst-2025::sec::line-30::b02),
 * and the part of last year's carryforward allowed this year goes on the
 * other interest line of the activity the answers name (QUESTIONS.md). A small
 * business taxpayer this year deducts all of the carryforward: it "is no
 * longer required to limit their business interest expense for section 163(j)
 * purposes" (irs-8990-inst-2025::sec::revenue-procedure-2021-9-revenue-procedure::b27).
 * While the limit waits on an answer or cannot be figured, each activity it
 * reaches carries a hold, and its interest lines and every line that adds
 * them wait or carry the gap (receivers.ts). Every form reads the activities
 * through the facts layer (facts/kinds/interestLimitOnReturn.ts), so they all
 * see the same interest.
 */

import type { BusinessInterestHold } from "../../facts/kinds/business.js";
import { BUSINESS_INTEREST_LIMIT_KEY } from "../../facts/kinds/businessInterestLimit.js";
import { roundDollars, sum } from "../../money.js";
import {
  businessInterestOf,
  interestOfOthers,
  keysOf,
  mayBeUnderLimit,
  receiptsOfAll,
  type LimitActivities,
} from "./activities.js";
import {
  businessInterestFigures,
  largeActivityKeys,
  partnershipExcessKeys,
  type BusinessInterestFigures,
} from "./figures.js";
import { GROSS_RECEIPTS_TEST_2025 } from "./lines.js";

type FactRow = { key: string; value: unknown; category: string };

/* The interest one activity deducts after the limit (its two interest lines). */
export interface AllowedInterest {
  mortgageInterest: number;
  otherInterest: number;
}

/* What the limit does to one activity: lowers or raises its interest, or holds its lines. */
export type InterestEffect =
  { kind: "allowed"; interest: AllowedInterest } | { kind: "hold"; hold: BusinessInterestHold };

/* An activity's two interest lines as its fact states them. */
type Interested = {
  key: string;
  value: { expenses?: { mortgageInterest?: number; otherInterest?: number } };
};

const holdEach = (keys: string[], hold: BusinessInterestHold): Map<string, InterestEffect> =>
  new Map(keys.map((key) => [key, { kind: "hold", hold }]));

const statedInterest = (value: Interested["value"]): AllowedInterest => ({
  mortgageInterest: roundDollars(value.expenses?.mortgageInterest) ?? 0,
  otherInterest: roundDollars(value.expenses?.otherInterest) ?? 0,
});

/* Every activity of the return, by fact key. */
const everyActivity = (activities: LimitActivities): Interested[] => [
  ...activities.businesses,
  ...activities.rentals,
  ...activities.farms,
  ...activities.farmRentals,
];

/*
 * The activities whose interest the limit may reach: the Schedule C
 * businesses and the rentals, farms and farm rentals that may be under it,
 * none excepted (8990-F11: an excepted activity's interest is not business
 * interest).
 */
function candidateKeys(figures: BusinessInterestFigures, activities: LimitActivities): string[] {
  const excepted = new Set(figures.answers?.exceptedBusinessKeys ?? []);
  const businesses = activities.businesses
    .map(({ key }) => key)
    .filter((key) => !excepted.has(key));
  return [...businesses, ...keysOf(figures.othersMayBeUnderLimit)];
}

/*
 * A small business taxpayer: all of last year's carryforward on the other
 * interest line of the activity the answers name.
 *
 * DECISION (2026-12-11, by the author, 8990-3): where an individual deducts
 * the part of line 2 allowed this year. Text A: the carryforward "shall be
 * treated as business interest paid or accrued in the succeeding taxable
 * year" (usc-26-2025::sec::s163::j-2), and "the carryforwards continue to be
 * treated as allocable to a non-excepted trade or business"
 * (cfr-26-2025::sec::s1.163(j)-2::c-1).
 * Text B: the instructions name no line for it (irs-8990-inst-2025::sec::line-2::b01)
 * and ask only for "the amount and line item on the tax return where the
 * business interest expense is being deducted" (::line-30::b02). The engine
 * deducts it on the other interest line (Schedule C 16b, Schedule E 13,
 * Schedule F 21b, Form 4835 19b) of the activity the answers name
 * (carryforwardBusinessKey), the trade or business it came from, whatever its
 * form; with none on the return that is not excepted, line 2 is a gap. The
 * same holds for the part line 31 leaves of it (interestLimitEffects).
 */
function smallBusinessEffects(
  figures: BusinessInterestFigures,
  activities: LimitActivities,
): Map<string, InterestEffect> {
  if (figures.line2 === 0) return new Map();
  const all = candidateKeys(figures, activities);
  const namedKey = figures.answers?.carryforwardBusinessKey;
  if (namedKey === undefined) return holdEach(all, { kind: "waits", answer: true });
  const named = everyActivity(activities).find(({ key }) => key === namedKey);
  if (named === undefined || !all.includes(namedKey))
    return holdEach(all, {
      kind: "gap",
      reason: `The carryforward is deducted with ${namedKey}, which is not a business, rental, farm or farm rental on this return that is not excepted.`,
    });
  const stated = statedInterest(named.value);
  const interest = { ...stated, otherInterest: sum(stated.otherInterest, figures.line2) };
  return new Map([[named.key, { kind: "allowed", interest }]]);
}

/* With no answers, the limit may reach an activity only with interest, and only while the form files for it. */
function mayReachWithoutAnswers(facts: ReadonlyArray<FactRow>, activities: LimitActivities) {
  const withInterest =
    activities.businesses.some(({ value }) => businessInterestOf(value) > 0) ||
    interestOfOthers(mayBeUnderLimit(activities, undefined)).some(({ interest }) => interest > 0);
  if (!withInterest) return false;
  // The gross receipts test counts every trade or business of the taxpayer, with interest or not (activities.ts).
  const large = receiptsOfAll(activities) > GROSS_RECEIPTS_TEST_2025;
  return large || facts.some((fact) => fact.category === "k1");
}

/*
 * Whether the limit may reach any activity: the answers are stated, or one has
 * interest while the form may file without them. The stated activities give
 * the same interest and receipts, so the facts layer checks this before it
 * figures the activities.
 */
export function limitMayReach(facts: ReadonlyArray<FactRow>, activities: LimitActivities) {
  return (
    facts.some((fact) => fact.key === BUSINESS_INTEREST_LIMIT_KEY) ||
    mayReachWithoutAnswers(facts, activities)
  );
}

/* Each activity's interest lines after the limit, or its hold; empty when the limit changes nothing. */
export function interestLimitEffects(
  facts: ReadonlyArray<FactRow>,
  joint: boolean,
  activities: LimitActivities,
): Map<string, InterestEffect> {
  if (!limitMayReach(facts, activities)) return new Map();
  const stated = facts.some((fact) => fact.key === BUSINESS_INTEREST_LIMIT_KEY);
  const figures = businessInterestFigures(facts, joint, activities);
  /*
   * The activities the limit reaches: those with interest, and every one when
   * a carryforward can land on it.
   */
  const withInterest = [...figures.businessesWithInterest, ...figures.rentalsAndFarmsWithInterest];
  const reached = figures.line2 > 0 ? candidateKeys(figures, activities) : withInterest;
  if (figures.small === true) return smallBusinessEffects(figures, activities);
  if (figures.small === undefined) {
    // The answers decide whether the limit applies; hold while the form files for them (resolveInfo.ts).
    const mayApply =
      partnershipExcessKeys(figures).length > 0 ||
      largeActivityKeys(figures, activities).length > 0 ||
      figures.line2 > 0 ||
      (stated && figures.rentalsAndFarmsWithInterest.length > 0);
    return mayApply ? holdEach(reached, { kind: "waits", answer: true }) : new Map();
  }
  const partI = figures.partI;
  if (partI === undefined) return new Map();
  if (partI.kind === "waits") return holdEach(reached, { kind: "waits", answer: partI.answer });
  if (partI.kind === "gap") return holdEach(reached, { kind: "gap", reason: partI.reason });
  // Nothing disallowed and no carryforward: the stated interest stands.
  if (partI.lines.line31 === 0 && figures.line2 === 0) return new Map();
  const { split, parts } = partI;
  const carryforwardKey = figures.answers?.carryforwardBusinessKey;
  return new Map(
    parts.map((part, index) => [
      part.key,
      {
        kind: "allowed",
        interest: {
          mortgageInterest: part.mortgageInterest - split.currentDisallowed[2 * index],
          otherInterest: sum(
            part.otherInterest,
            -split.currentDisallowed[2 * index + 1],
            part.key === carryforwardKey ? split.carryforwardAllowed : 0,
          ),
        },
      },
    ]),
  );
}

/* What the hold's gap says on the activity's own lines: the form and the reason. */
export type HoldLabel = (reason: string) => string;

/*
 * The activities of one kind with their interest lines after the limit, or
 * with the hold that stops them. A line the activity left blank stays blank
 * unless the limit puts an amount on it.
 */
export function withInterestEffects<T extends Interested>(
  list: T[],
  effects: ReadonlyMap<string, InterestEffect>,
  label?: HoldLabel,
): T[] {
  if (effects.size === 0) return list;
  return list.map((activity) => {
    const effect = effects.get(activity.key);
    if (effect === undefined) return activity;
    if (effect.kind === "hold") {
      const hold =
        effect.hold.kind === "gap" && label
          ? { kind: "gap" as const, reason: label(effect.hold.reason) }
          : effect.hold;
      return { ...activity, value: { ...activity.value, interestLimitHold: hold } } as T;
    }
    const stated = activity.value.expenses ?? {};
    const line = (before: number | undefined, after: number) =>
      before === undefined && after === 0 ? undefined : after;
    return {
      ...activity,
      value: {
        ...activity.value,
        expenses: {
          ...stated,
          mortgageInterest: line(stated.mortgageInterest, effect.interest.mortgageInterest),
          otherInterest: line(stated.otherInterest, effect.interest.otherInterest),
        },
      },
    } as T;
  });
}
