/*
 * The California Schedule K-1 (100S, 541, 565 or 568) amounts the owner states
 * on each K-1's holding fact (facts/kinds/k1Holding.ts): the K-1s whose federal
 * items reach the given routes, their stated California amounts in total, and
 * the holdings that do not state one yet (the missing inputs).
 */

import type { K1HoldingFactValue } from "../../facts/index.js";
import { passThroughEntitiesOnReturn } from "../../federal/passThrough/items.js";
import { itemsWithRoute, type Route } from "../../federal/passThrough/routing.js";
import { spousePropertiesOnReturn } from "../../federal/rentals/passive.js";
import { sum } from "../../money.js";
import { filingStatusOf, type ResolverInputs } from "../../resolverInputs.js";

export interface CaliforniaK1Amount {
  /* The stated amounts in total; undefined while one is not stated, or with no such K-1. */
  amount: number | undefined;
  /* The holding facts that do not state the amount. */
  waitingKeys: string[];
}

export function californiaK1Amount(
  inputs: ResolverInputs,
  routes: readonly Route[],
  field: keyof Pick<K1HoldingFactValue, "californiaCapitalGain" | "californiaScheduleEAdjustment">,
): CaliforniaK1Amount {
  const joint = spousePropertiesOnReturn(filingStatusOf(inputs));
  const withAmount = passThroughEntitiesOnReturn(inputs.facts, joint).entities.filter((entity) =>
    routes.some((route) =>
      itemsWithRoute(entity, route).some((item) => (item.amount ?? 0) !== 0),
    ),
  );
  const waitingKeys = [
    ...new Set(
      withAmount
        .filter((entity) => entity.holding?.[field] === undefined)
        .map((entity) => entity.holdingKey),
    ),
  ];
  const known = withAmount.length > 0 && waitingKeys.length === 0;
  return {
    amount: known ? sum(...withAmount.map((entity) => entity.holding?.[field])) : undefined,
    waitingKeys,
  };
}
