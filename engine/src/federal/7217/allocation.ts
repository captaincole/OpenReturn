/*
 * Form 7217 Part II column (e): the partner's basis in each distributed
 * property after section 732 (irs-7217-inst-2025::sec::part-ii-allocation-of-basis-of::b03).
 * The rules are data (the groups and the steps below) and one function,
 * allocateBasis, applies them. The source is the instructions and Pub. 541
 * ("For property distributed after August 5, 1997, allocate the basis using
 * the following rules", irs-pub-541-2025::sec::partner-s-basis-for-distributed::b02
 * to ::b05):
 *
 * 1. Unrealized receivables and inventory items first, each at the
 *    partnership's basis; a decrease when the basis to allocate is less.
 * 2. The rest to every other property, each at the partnership's basis; an
 *    increase when the rest is more, a decrease when it is less.
 *
 * An increase goes first to unrealized appreciation, then by fair market
 * value; a decrease first to unrealized depreciation, then by the bases as
 * decreased (irs-7217-inst-2025::sec::calculating-the-amounts-in-column::b03,
 * ::b04 and the table in ::cash-and::b01). Amounts are whole dollars; a
 * share in proportion uses prorateDollars, so the shares add to the amount.
 */

import type { DistributedPropertyKind } from "../../facts/index.js";
import { atLeast, prorateDollars, roundDollars, sum } from "../../money.js";

export interface AllocationProperty {
  kind: DistributedPropertyKind;
  partnershipBasis: number;
  fairMarketValue: number;
}

/* What a step shares the amount by. */
type Weight =
  "unrealized_appreciation" | "unrealized_depreciation" | "fair_market_value" | "assigned_basis";

interface Step {
  weight: Weight;
  /* True: each property takes at most its weight ("to the extent of"); false: the whole rest, in proportion. */
  upToWeight: boolean;
}

interface Group {
  kinds: ReadonlyArray<DistributedPropertyKind>;
  /* Rule 1 has no increase: a hot asset never takes more than the partnership's basis. */
  mayIncrease: boolean;
}

/* The groups in the order basis goes to them (::b02 rule 1, ::b03 rule 2; section 732(c)(1)). */
const GROUPS: ReadonlyArray<Group> = [
  { kinds: ["unrealized_receivable", "inventory"], mayIncrease: false },
  { kinds: ["marketable_security", "other"], mayIncrease: true },
];

/* "Allocating a basis increase" (::b03; section 732(c)(2)). */
const INCREASE_STEPS: ReadonlyArray<Step> = [
  { weight: "unrealized_appreciation", upToWeight: true },
  { weight: "fair_market_value", upToWeight: false },
];

/* "Allocating a basis decrease" (::b04, ::b05; section 732(c)(3)). */
const DECREASE_STEPS: ReadonlyArray<Step> = [
  { weight: "unrealized_depreciation", upToWeight: true },
  { weight: "assigned_basis", upToWeight: false },
];

export type AllocationOutcome =
  { kind: "allocated"; bases: number[] } | { kind: "unsupported"; reason: string };

const NO_WEIGHT: Record<"increase" | "decrease", string> = {
  increase:
    "the rest of the basis increase goes to the properties in proportion to their fair market values (irs-pub-541-2025::sec::partner-s-basis-for-distributed::b03), and every property's value is $0, so no proportion exists.",
  decrease:
    "the rest of the basis decrease goes in proportion to the properties' bases (irs-pub-541-2025::sec::partner-s-basis-for-distributed::b05), and every basis is $0, so no proportion exists.",
};

const LEFT_OVER =
  "the basis to allocate is more than the partnership's basis in the unrealized receivables and inventory, and no other property was distributed: the rest is a capital loss (irs-pub-541-2025::sec::partner-s-basis-for-distributed::b07, \"Partner's interest more than partnership basis\"), which the engine does not report.";

function weightOf(weight: Weight, property: AllocationProperty, assigned: number): number {
  if (weight === "unrealized_appreciation") {
    return atLeast(0, property.fairMarketValue - property.partnershipBasis);
  }
  if (weight === "unrealized_depreciation") {
    return atLeast(0, property.partnershipBasis - property.fairMarketValue);
  }
  return weight === "fair_market_value" ? property.fairMarketValue : assigned;
}

/* One group's bases moved by `amount` (an increase or a decrease), step by step. */
function adjust(
  properties: AllocationProperty[],
  assigned: number[],
  amount: number,
  direction: "increase" | "decrease",
): number[] | string {
  const steps = direction === "increase" ? INCREASE_STEPS : DECREASE_STEPS;
  const sign = direction === "increase" ? 1 : -1;
  let current = assigned;
  let left = amount;
  for (const step of steps) {
    if (left <= 0) break;
    const weights = properties.map((property, index) =>
      weightOf(step.weight, property, current[index]),
    );
    const total = sum(...weights);
    if (total <= 0) continue;
    const shares = step.upToWeight && left >= total ? weights : prorateDollars(left, weights);
    current = current.map((basis, index) => basis + sign * shares[index]);
    left -= sum(...shares);
  }
  return left > 0 ? NO_WEIGHT[direction] : current;
}

/*
 * The partner's basis in each property (column (e)), in the order given, from
 * the aggregate basis to allocate (line 10); or why it cannot be figured.
 */
export function allocateBasis(
  basisToAllocate: number,
  properties: ReadonlyArray<AllocationProperty>,
): AllocationOutcome {
  const rounded = properties.map((property) => ({
    ...property,
    partnershipBasis: roundDollars(property.partnershipBasis),
    fairMarketValue: roundDollars(property.fairMarketValue),
  }));
  const bases = rounded.map(() => 0);
  let remaining = roundDollars(basisToAllocate);
  for (const group of GROUPS) {
    const members = rounded
      .map((property, index) => ({ property, index }))
      .filter((entry) => group.kinds.includes(entry.property.kind));
    if (members.length === 0) continue;
    const groupProperties = members.map((entry) => entry.property);
    const assigned = groupProperties.map((property) => property.partnershipBasis);
    const total = sum(...assigned);
    const moved =
      remaining < total
        ? adjust(groupProperties, assigned, total - remaining, "decrease")
        : remaining > total && group.mayIncrease
          ? adjust(groupProperties, assigned, remaining - total, "increase")
          : assigned;
    if (typeof moved === "string") return { kind: "unsupported", reason: moved };
    members.forEach((entry, position) => (bases[entry.index] = moved[position]));
    remaining -= sum(...moved);
  }
  return remaining > 0 ? { kind: "unsupported", reason: LEFT_OVER } : { kind: "allocated", bases };
}
