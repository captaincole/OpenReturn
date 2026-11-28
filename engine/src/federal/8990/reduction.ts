/*
 * The limit's effect on the return: each Schedule C business deducts on lines
 * 16a and 16b the interest Form 8990 allows. "If you must file Form 8990,
 * figure the limit on your business interest expenses on Form 8990 before
 * completing lines 16a and 16b ... report the reduced interest on lines 16a
 * and 16b" (irs-1040sc-inst-2025::sec::lines-16a-and-16b::b02). The disallowed
 * interest comes off each line in proportion (irs-8990-inst-2025::sec::line-30::b02),
 * and the part of last year's carryforward allowed this year goes on line 16b
 * of the business the answers name (QUESTIONS.md). Every form reads the
 * businesses through businessesOnReturn, so they all see the same interest.
 */

import type { BusinessFactValue } from "../../facts/kinds/business.js";
import { BUSINESS_INTEREST_LIMIT_KEY } from "../../facts/kinds/businessInterestLimit.js";
import { sum } from "../../money.js";
import { businessInterestFigures } from "./figures.js";

type FactRow = { key: string; value: unknown; category: string };

/* The interest one business deducts after the limit (lines 16a and 16b). */
export interface AllowedInterest {
  mortgageInterest: number;
  otherInterest: number;
}

/* Each business's lines 16a and 16b after the limit; empty when the limit changes nothing or cannot be figured. */
export function allowedInterestByBusiness(
  facts: ReadonlyArray<FactRow>,
  joint: boolean,
  businesses: ReadonlyArray<{ key: string; value: BusinessFactValue }>,
): Map<string, AllowedInterest> {
  if (!facts.some((fact) => fact.key === BUSINESS_INTEREST_LIMIT_KEY)) return new Map();
  const figures = businessInterestFigures(facts, joint, [...businesses]);
  const partI = figures.partI;
  if (partI?.kind !== "figured") return new Map();
  const { split, parts } = partI;
  // Nothing disallowed and no carryforward: the stated interest stands.
  if (partI.lines.line31 === 0 && figures.line2 === 0) return new Map();
  const carryforwardKey = figures.answers?.carryforwardBusinessKey;
  return new Map(
    parts.map((part, index) => [
      part.key,
      {
        mortgageInterest: part.mortgageInterest - split.currentDisallowed[2 * index],
        otherInterest: sum(
          part.otherInterest,
          -split.currentDisallowed[2 * index + 1],
          part.key === carryforwardKey ? split.carryforwardAllowed : 0,
        ),
      },
    ]),
  );
}

/* The businesses with lines 16a and 16b after the limit. */
export function withBusinessInterestLimit<T extends { key: string; value: BusinessFactValue }>(
  businesses: T[],
  facts: ReadonlyArray<FactRow>,
  joint: boolean,
): T[] {
  const allowed = allowedInterestByBusiness(facts, joint, businesses);
  if (allowed.size === 0) return businesses;
  return businesses.map((business) => {
    const interest = allowed.get(business.key);
    if (interest === undefined) return business;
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
          mortgageInterest: line(stated.mortgageInterest, interest.mortgageInterest),
          otherInterest: line(stated.otherInterest, interest.otherInterest),
        },
      },
    };
  });
}
