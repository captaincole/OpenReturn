/*
 * The credits of Form 3468 and Form 8911 that lower the basis of a Form 4562
 * asset. "From that result, subtract any credits and deductions allocable to
 * the property ... Credit for alternative fuel vehicle refueling property ...
 * Any basis adjustment for investment credit property. See section 50(c). Any
 * basis adjustment for advanced manufacturing investment credit property. See
 * section 48D(d)(5)" (irs-4562-inst-2025::sec::section-b::b08, ::b09).
 *
 * - Form 3468: the basis goes down by the credit determined
 *   (usc-26-2025::sec::s50::c-1), by half of an energy credit or clean
 *   electricity investment credit (::c-3; irs-3468-inst-2025::sec::part-vi-energy-credit-under-section::b03),
 *   and by the advanced manufacturing investment credit (usc-26-2025::sec::s48d::d-5).
 * - Form 8911: "You must reduce the basis of the property by the sum of the
 *   amounts entered on lines 16 and 21" (irs-8911-inst-2025::sec::basis-reduction::b01);
 *   the asset depreciates the business part, so its basis goes down by line 16
 *   (usc-26-2025::sec::s30c::e-1: the credit "determined without regard to
 *   subsection (d)", before the tax limit).
 *
 * The property fact names its asset (depreciationAsset). A property that names
 * none while the return has a 2025 asset it could be makes those activities
 * wait, and the property fact is asked: the full basis is never depreciated in
 * silence. A property of a pass-through entity, a lessee's, or one owned by
 * another person is not the taxpayer's asset. The activity scope reads this
 * (facts/kinds/activitiesOnReturn.ts), so it imports no module that reads the
 * return's facts through facts/index.js.
 */

import type {
  ActivityDepreciation,
  DepreciationAssetLink,
  InvestmentCreditPropertyFact,
  RefuelingPropertyFact,
} from "../../facts/index.js";
import { getInvestmentCreditPropertyFacts } from "../../facts/kinds/investmentCredit.js";
import { isRentalFactKey } from "../../facts/kinds/rental.js";
import { atLeast } from "../../money.js";
import { placedIn2025 as facilityPlacedIn2025, WAITING } from "../3468/lines.js";
import { electionGap, partResult } from "../3468/propertyResult.js";
import {
  hasBusinessPart,
  isThirdPartyOwned,
  line9Of,
  propertiesClaiming,
  scheduleAOf,
} from "../8911-schedule-a/properties.js";
import { businessBasis, placedIn2025 } from "./assets.js";
import { withAllowedSection179 } from "./eligibility.js";
import { linkedRefuelingSection179 } from "./refuelingSection179.js";

type FactRow = { key: string; value: unknown; category: string };
type Activity = {
  key: string;
  value: { depreciation?: ActivityDepreciation; tradeOrBusiness?: boolean };
};

/* The credit one property takes off its asset: dollars, waiting for an answer, or a gap. */
type CreditAmount = number | typeof WAITING | { gap: string };

interface PropertyCredit {
  factKey: string;
  link: DepreciationAssetLink | undefined;
  amount: CreditAmount;
}

/* usc-26-2025::sec::s50::c-3: "only 50 percent of such credit shall be taken into account". */
const HALF_BASIS_PARTS: ReadonlyArray<string> = ["energy", "clean_electricity"];
const HALF = 0.5;

/* A Form 3468 property placed in service in 2025 that the taxpayer owns and depreciates. */
const ownedInvestmentProperty = (fact: InvestmentCreditPropertyFact) =>
  fact.value.passThroughEin === undefined &&
  fact.value.facility.lessee === undefined &&
  facilityPlacedIn2025(fact.value.facility);

function investmentCredit(fact: InvestmentCreditPropertyFact): PropertyCredit {
  const result = partResult(fact);
  const link = fact.value.depreciationAsset;
  if (result === WAITING) return { factKey: fact.key, link, amount: WAITING };
  const gap = electionGap(fact) ?? result.gap;
  if (gap !== undefined) return { factKey: fact.key, link, amount: { gap } };
  const share = HALF_BASIS_PARTS.includes(fact.value.credit.part) ? HALF : 1;
  return { factKey: fact.key, link, amount: result.total * share };
}

/* A Schedule A's line 16 after Form 4562 section 179 coordination; waiting while line 13 or Part I waits. */
function refuelingCredit(
  fact: RefuelingPropertyFact,
  activities: readonly Activity[],
): PropertyCredit {
  const section179 = linkedRefuelingSection179(
    fact.key,
    fact.value,
    line9Of(fact.value),
    activities,
  );
  const link = fact.value.depreciationAsset;
  if (section179.kind === "gap")
    return { factKey: fact.key, link, amount: { gap: section179.reason } };
  if (section179.kind === "waits") return { factKey: fact.key, link, amount: WAITING };
  const scheduleA = scheduleAOf(fact, section179);
  const line16 = scheduleA.lines.line16;
  const amount = line16 ?? (scheduleA.amountsWait ? WAITING : 0);
  return { factKey: fact.key, link, amount };
}

/* The return's credit properties that lower the basis of the taxpayer's own depreciable property. */
function propertyCredits(
  facts: ReadonlyArray<FactRow>,
  activities: readonly Activity[],
): PropertyCredit[] {
  const investment = getInvestmentCreditPropertyFacts(facts)
    .filter(ownedInvestmentProperty)
    .map(investmentCredit);
  const refueling = propertiesClaiming(facts)
    .filter((fact) => hasBusinessPart(fact.value) && !isThirdPartyOwned(fact.value))
    .map((fact) => refuelingCredit(fact, activities));
  return [...investment, ...refueling].filter((credit) => credit.amount !== 0);
}

/* Each activity's credits on its assets (by description), the facts it waits for, and its gap. */
export interface CreditBasisScope {
  reductions: Map<string, Map<string, number>>;
  waiting: Map<string, string[]>;
  gaps: Map<string, string>;
}

const assetsOf2025 = (activity: Activity) =>
  (activity.value.depreciation?.assets ?? []).filter(placedIn2025);

const ABOVE_BASIS_GAP = (factKey: string, asset: string) =>
  `The credit of ${factKey} that lowers the basis of the asset "${asset}" is more than its business-use basis: the credit lowers the basis of that property (irs-4562-inst-2025::sec::section-b::b08).`;

function addTo<V>(map: Map<string, V[]>, key: string, value: V) {
  map.set(key, [...(map.get(key) ?? []), value]);
}

/* The named activity and asset, when the return has them. */
function linkedAsset(activities: readonly Activity[], link: DepreciationAssetLink | undefined) {
  if (link === undefined || link === "none") return undefined;
  const activity = activities.find((each) => each.key === link.activityKey);
  const asset = activity && assetsOf2025(activity).find((each) => each.description === link.asset);
  return activity && asset ? { activity, asset } : undefined;
}

/* The allowed section 179 election on one linked 2025 asset (eligibility.ts). */
function allowedSection179OnAsset(activity: Activity, description: string): number {
  const depreciation = activity.value.depreciation;
  if (depreciation === undefined) return 0;
  const scoped = isRentalFactKey(activity.key)
    ? { ...depreciation, rental: { tradeOrBusiness: activity.value.tradeOrBusiness } }
    : depreciation;
  const asset = withAllowedSection179(scoped).assets?.find(
    (each) => placedIn2025(each) && each.description === description,
  );
  return asset?.section179Elected ?? 0;
}

/* Where each credit of the return lowers a basis, over the return's businesses and rentals. */
export function creditBasisScope(
  facts: ReadonlyArray<FactRow>,
  activities: readonly Activity[],
): CreditBasisScope {
  const scope: CreditBasisScope = { reductions: new Map(), waiting: new Map(), gaps: new Map() };
  const candidates = activities.filter((activity) => assetsOf2025(activity).length > 0);
  for (const credit of propertyCredits(facts, activities)) {
    if (credit.link === "none") continue;
    const linked = linkedAsset(activities, credit.link);
    if (linked === undefined) {
      // No link, or one to no 2025 asset: every activity that could hold the property asks for it.
      candidates.forEach((activity) => addTo(scope.waiting, activity.key, credit.factKey));
      continue;
    }
    const key = linked.activity.key;
    const description = linked.asset.description;
    if (credit.amount === WAITING) addTo(scope.waiting, key, credit.factKey);
    else if (typeof credit.amount !== "number") scope.gaps.set(key, credit.amount.gap);
    else {
      const onAsset = scope.reductions.get(key) ?? new Map<string, number>();
      const total = (onAsset.get(description) ?? 0) + credit.amount;
      const basisAfter179 = atLeast(
        0,
        businessBasis(linked.asset) - allowedSection179OnAsset(linked.activity, description),
      );
      if (total > basisAfter179) scope.gaps.set(key, ABOVE_BASIS_GAP(credit.factKey, description));
      scope.reductions.set(key, onAsset.set(description, total));
    }
  }
  return scope;
}

/* The activity's depreciation with the credits on its assets (the first asset of each description) and what it waits for. */
export function withCreditBasis<V extends { depreciation?: ActivityDepreciation }>(
  activity: { key: string; value: V },
  scope: CreditBasisScope,
): { key: string; value: V } {
  const depreciation = activity.value.depreciation;
  const reductions = scope.reductions.get(activity.key);
  const waiting = scope.waiting.get(activity.key) ?? [];
  const gap = scope.gaps.get(activity.key);
  if (depreciation === undefined || (!reductions && waiting.length === 0 && !gap)) return activity;
  const placed = new Set<string>();
  const assets = (depreciation.assets ?? []).map((asset) => {
    const amount = reductions?.get(asset.description);
    if (amount === undefined || placed.has(asset.description) || !placedIn2025(asset)) return asset;
    placed.add(asset.description);
    return { ...asset, creditBasisReduction: amount };
  });
  const creditBasis = { waiting: [...new Set(waiting)], ...(gap ? { gap } : {}) };
  return {
    ...activity,
    value: { ...activity.value, depreciation: { ...depreciation, assets, creditBasis } },
  };
}
