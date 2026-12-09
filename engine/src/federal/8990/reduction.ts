/*
 * The limit's effect on the return: each Schedule C business deducts on lines
 * 16a and 16b the interest Form 8990 allows. "If you must file Form 8990,
 * figure the limit on your business interest expenses on Form 8990 before
 * completing lines 16a and 16b ... report the reduced interest on lines 16a
 * and 16b" (irs-1040sc-inst-2025::sec::lines-16a-and-16b::b02). The disallowed
 * interest comes off each line in proportion (irs-8990-inst-2025::sec::line-30::b02),
 * and the part of last year's carryforward allowed this year goes on line 16b
 * of the business the answers name (QUESTIONS.md). A small business taxpayer
 * this year deducts all of the carryforward: it "is no longer required to
 * limit their business interest expense for section 163(j) purposes"
 * (irs-8990-inst-2025::sec::revenue-procedure-2021-9-revenue-procedure::b27).
 * While the limit waits on an answer or cannot be figured, each business it
 * reaches carries a hold, and Schedule C's lines 16a, 16b and 28 to 31 wait or
 * carry the gap (receivers.ts). Every form reads the businesses through
 * businessesOnReturn, so they all see the same interest.
 */

import type { BusinessFactValue, BusinessInterestHold } from "../../facts/kinds/business.js";
import { BUSINESS_INTEREST_LIMIT_KEY } from "../../facts/kinds/businessInterestLimit.js";
import { roundDollars, sum } from "../../money.js";
import {
  businessInterestFigures,
  largeBusinessKeys,
  partnershipExcessKeys,
  type BusinessInterestFigures,
} from "./figures.js";
import { GROSS_RECEIPTS_TEST_2025 } from "./lines.js";

type FactRow = { key: string; value: unknown; category: string };
type Business = { key: string; value: BusinessFactValue };

/* The interest one business deducts after the limit (lines 16a and 16b). */
export interface AllowedInterest {
  mortgageInterest: number;
  otherInterest: number;
}

/* What the limit does to one business: lowers or raises its interest, or holds its lines. */
export type InterestEffect =
  { kind: "allowed"; interest: AllowedInterest } | { kind: "hold"; hold: BusinessInterestHold };

const holdEach = (keys: string[], hold: BusinessInterestHold): Map<string, InterestEffect> =>
  new Map(keys.map((key) => [key, { kind: "hold", hold }]));

const statedInterest = (business: BusinessFactValue): AllowedInterest => ({
  mortgageInterest: roundDollars(business.expenses?.mortgageInterest) ?? 0,
  otherInterest: roundDollars(business.expenses?.otherInterest) ?? 0,
});

/* A small business taxpayer: all of last year's carryforward on line 16b of the business the answers name. */
function smallBusinessEffects(
  figures: BusinessInterestFigures,
  businesses: readonly Business[],
): Map<string, InterestEffect> {
  if (figures.line2 === 0) return new Map();
  const all = businesses.map((business) => business.key);
  const named = businesses.find(
    (business) => business.key === figures.answers?.carryforwardBusinessKey,
  );
  if (figures.answers?.carryforwardBusinessKey === undefined)
    return holdEach(all, { kind: "waits", answer: true });
  if (named === undefined)
    return holdEach(all, {
      kind: "gap",
      reason: `The carryforward is deducted with ${figures.answers.carryforwardBusinessKey}, which is not a Schedule C business on this return.`,
    });
  const stated = statedInterest(named.value);
  const interest = { ...stated, otherInterest: sum(stated.otherInterest, figures.line2) };
  return new Map([[named.key, { kind: "allowed", interest }]]);
}

/* Each business's lines 16a and 16b after the limit, or its hold; empty when the limit changes nothing. */
export function interestLimitEffects(
  facts: ReadonlyArray<FactRow>,
  joint: boolean,
  businesses: readonly Business[],
): Map<string, InterestEffect> {
  // With no answers only a business with interest can be held, and only while the form files for it.
  if (!facts.some((fact) => fact.key === BUSINESS_INTEREST_LIMIT_KEY)) {
    const withInterest = businesses.filter(
      ({ value }) => sum(value.expenses?.mortgageInterest, value.expenses?.otherInterest) > 0,
    );
    // The gross receipts test counts every business of the taxpayer, with interest or not (figures.ts).
    const large =
      sum(...businesses.map(({ value }) => value.grossReceipts)) > GROSS_RECEIPTS_TEST_2025;
    const k1s = facts.some((fact) => fact.category === "k1");
    if (withInterest.length === 0 || (!large && !k1s)) return new Map();
  }
  const figures = businessInterestFigures(facts, joint, [...businesses]);
  /*
   * The businesses the limit reaches: those with interest, and every one when a
   * carryforward can land on it. An excepted business's interest is not business
   * interest (8990-F11): the limit never reaches it.
   */
  const excepted = figures.answers?.exceptedBusinessKeys ?? [];
  const reached =
    figures.line2 > 0
      ? businesses.map((business) => business.key).filter((key) => !excepted.includes(key))
      : figures.businessesWithInterest;
  if (figures.small === true) return smallBusinessEffects(figures, businesses);
  if (figures.small === undefined) {
    // The answers decide whether the limit applies; hold while the form files for them (resolveInfo.ts).
    const mayApply =
      partnershipExcessKeys(figures).length > 0 ||
      largeBusinessKeys(figures, [...businesses]).length > 0 ||
      figures.line2 > 0;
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

/* The businesses with lines 16a and 16b after the limit, or with the hold that stops them. */
export function withBusinessInterestLimit<T extends Business>(
  businesses: T[],
  facts: ReadonlyArray<FactRow>,
  joint: boolean,
): T[] {
  const effects = interestLimitEffects(facts, joint, businesses);
  if (effects.size === 0) return businesses;
  return businesses.map((business) => {
    const effect = effects.get(business.key);
    if (effect === undefined) return business;
    if (effect.kind === "hold")
      return { ...business, value: { ...business.value, interestLimitHold: effect.hold } };
    const stated = business.value.expenses ?? {};
    // A line the business left blank stays blank unless the limit puts an amount on it.
    const line = (before: number | undefined, after: number) =>
      before === undefined && after === 0 ? undefined : after;
    return {
      ...business,
      value: {
        ...business.value,
        expenses: {
          ...stated,
          mortgageInterest: line(stated.mortgageInterest, effect.interest.mortgageInterest),
          otherInterest: line(stated.otherInterest, effect.interest.otherInterest),
        },
      },
    };
  });
}
