/*
 * Net income that a partnership K-1's passive activity turns into nonpassive
 * income. "Certain income from passive activities must be recharacterized and
 * excluded from passive activity income ... (either directly or through a
 * partnership or an S corporation)" (irs-8582-inst-2025::sec::recharacterization-of-passive-income::b01).
 * "Combine the income and losses from the activity to determine if you have a
 * net loss or net income from that activity. If the result is a net loss,
 * treat the income and losses the same as any other income or losses from that
 * type of passive activity ... If the result is net income, don't enter any of
 * the income or losses from the activity or property on Form 8582 or its
 * separate parts, as they are recharacterized as nonpassive"
 * (irs-pub-925-2025::sec::disclosure-requirement::b05). The holding's
 * netIncomeSource says which source, if any, the activity is.
 *
 * The decision reads the K-1's own items (entity.items), so the passive stage,
 * Form 8582's rows and Schedule E's columns (isPassiveItem) all see the same
 * answer.
 */

import type { K1NetIncomeSource } from "../../facts/index.js";
import { isPartnershipK1Form } from "../../facts/kinds/scheduleK1.js";
import { roundDollars, sum } from "../../money.js";
import type { PassThroughEntity, PassThroughItem } from "./items.js";
import { RENTAL_TYPES } from "./itemTypes.js";

export type Recharacterization =
  | { kind: "passive" }
  | { kind: "nonpassive" }
  | { kind: "waiting" }
  | { kind: "unsupported"; reason: string };

const PASSIVE: Recharacterization = { kind: "passive" };

/*
 * The sources whose net income is nonpassive in full, by the kind of activity
 * they belong to: a rental (rental-of-property-to::b01,
 * rental-of-nondepreciable-property::b01, rental-of-property-incidental::b01)
 * or a trade or business (significant-participation::b01: with one such
 * activity, Worksheet B's ratio is 1 and its column (c) is all of the net income).
 */
const RENTAL_SOURCES: ReadonlyArray<K1NetIncomeSource> = [
  "rental_to_nonpassive_activity",
  "nondepreciable_rental",
  "development_rental",
];
const BUSINESS_SOURCES: ReadonlyArray<K1NetIncomeSource> = ["significant_participation"];

const LENDING_GAP =
  "an equity-financed lending activity's nonpassive income is the lesser of its net passive income or its equity-financed interest income (irs-pub-925-2025::sec::totals-1-000::b01), which the K-1 does not show.";

const SPLIT_GAP =
  "the activity has a carried passive loss or a gain on the sale of the interest: only the net income above the carried loss is nonpassive, and the income up to it stays passive and frees it on Form 8582 (irs-pub-925-2025::sec::totals::b01); the engine does not split one K-1's income between Schedule E's passive and nonpassive columns.";

const mismatchGap = (source: K1NetIncomeSource, rental: boolean) =>
  `the net income source "${source}" belongs to ${rental ? "a trade or business" : "a rental"}, and this K-1's passive activity is ${rental ? "a rental" : "a trade or business"}: the answer does not fit the K-1.`;

/* One activity: every candidate a rental of one kind, or every one a business item. */
const kindOf = (item: PassThroughItem) =>
  RENTAL_TYPES.includes(item.type) ? item.type : "business";

/*
 * Whether the K-1's passive candidates (passiveActivity.ts: the rentals, and
 * the business items of a partner who did not materially participate) are
 * nonpassive. Passive with a net loss after the carried loss, with no
 * candidate, or with two activities (the passive stage reports those); waiting
 * while the answer is missing.
 */
export function recharacterizationOf(
  entity: PassThroughEntity,
  candidates: ReadonlyArray<PassThroughItem>,
): Recharacterization {
  if (!isPartnershipK1Form(entity.form) || candidates.length === 0) return PASSIVE;
  if (new Set(candidates.map(kindOf)).size > 1) return PASSIVE;
  const holding = entity.holding;
  const carried = roundDollars(holding?.carriedLosses?.passive ?? 0);
  const gain = holding?.disposedOfEntirely === true ? roundDollars(holding.gainOnDisposition) : 0;
  const current = roundDollars(sum(...candidates.map((item) => item.amount)));
  if (current + (gain ?? 0) - carried <= 0) return PASSIVE;
  const source = holding?.netIncomeSource;
  if (source === undefined) return { kind: "waiting" };
  if (source === "none") return PASSIVE;
  if (source === "equity_financed_lending") return { kind: "unsupported", reason: LENDING_GAP };
  const rental = RENTAL_TYPES.includes(candidates[0].type);
  const fits = rental ? RENTAL_SOURCES.includes(source) : BUSINESS_SOURCES.includes(source);
  if (!fits) return { kind: "unsupported", reason: mismatchGap(source, rental) };
  if (carried > 0 || (gain ?? 0) !== 0) return { kind: "unsupported", reason: SPLIT_GAP };
  return { kind: "nonpassive" };
}
