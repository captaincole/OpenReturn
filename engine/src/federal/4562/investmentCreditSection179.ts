/*
 * Coordination between Form 4562 Part I (section 179) and Form 3468
 * investment credit basis. "Investment credit property does not include ...
 * Certain MACRS business property to the extent it has been expensed under
 * section 179" (irs-3468-inst-2025::sec::investment-credit-property::b01;
 * IRC § 179(a); 26 CFR § 1.179-1(f)(1)).
 *
 * Lives under federal/4562/ with no dependency on 3468/ so both
 * 4562/creditBasis.ts and 3468/copies.ts can call it without an import cycle.
 */

import type {
  ActivityDepreciation,
  DepreciableAsset,
  ScopedDepreciation,
} from "../../facts/kinds/depreciation.js";
import type { InvestmentCreditPropertyFact } from "../../facts/kinds/investmentCredit.js";
import { isRentalFactKey } from "../../facts/kinds/rental.js";
import { atLeast } from "../../money.js";
import { businessBasis, placedIn2025 } from "./assets.js";
import { withAllowedSection179 } from "./eligibility.js";

export type InvestmentCreditSection179Activity = {
  key: string;
  value: { depreciation?: ActivityDepreciation; tradeOrBusiness?: boolean };
};

function scopedDepreciationOf(
  activity: InvestmentCreditSection179Activity,
): ScopedDepreciation | undefined {
  const depreciation = activity.value.depreciation;
  if (depreciation === undefined) return undefined;
  return isRentalFactKey(activity.key)
    ? { ...depreciation, rental: { tradeOrBusiness: activity.value.tradeOrBusiness } }
    : depreciation;
}

/*
 * The business basis left on the property's linked 2025 Form 4562 asset after
 * its allowed section 179 election; undefined when the property names no such
 * asset or the asset has no section 179 deduction. Form 3468 figures the
 * credit within it (3468/qualifiedBasis.ts).
 */
export function linkedBasisAfterSection179(
  fact: InvestmentCreditPropertyFact,
  activities: readonly InvestmentCreditSection179Activity[],
): number | undefined {
  const link = fact.value.depreciationAsset;
  if (link === undefined || link === "none") return undefined;
  const activity = activities.find((each) => each.key === link.activityKey);
  const scoped = activity ? scopedDepreciationOf(activity) : undefined;
  if (!scoped) return undefined;
  const isLinked = (asset: DepreciableAsset) =>
    placedIn2025(asset) && asset.description === link.asset;
  const asset = scoped.assets?.find(isLinked);
  if (!asset) return undefined;
  const allowedAsset = withAllowedSection179(scoped).assets?.find(isLinked);
  const section179 = allowedAsset?.section179Elected ?? 0;
  if (section179 <= 0) return undefined;
  return atLeast(0, businessBasis(asset) - section179);
}
