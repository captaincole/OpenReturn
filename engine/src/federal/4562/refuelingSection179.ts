/*
 * Coordination between Form 4562 Part I (section 179) and Schedule A (Form
 * 8911) line 11. Under IRC § 30C(e)(3), no credit is allowable for the portion
 * of a refueling property's cost taken into account under section 179, and
 * Schedule A line 11 takes "any section 179 expense deduction you took for the
 * property from Part I of Form 4562" (irs-8911-inst-2025::sec::line-11::b01).
 *
 * Lives under federal/4562/ with no dependency on 8911-schedule-a/ so both
 * 4562/creditBasis.ts and 8911-schedule-a/schedules.ts can call it without an
 * import cycle.
 */

import type { ActivityDepreciation, ScopedDepreciation } from "../../facts/kinds/depreciation.js";
import type { RefuelingPropertyFactValue } from "../../facts/kinds/refuelingProperty.js";
import { isRentalFactKey } from "../../facts/kinds/rental.js";
import { roundDollars } from "../../money.js";
import { placedIn2025 } from "./assets.js";
import { section179Status, withAllowedSection179 } from "./eligibility.js";
import { section179Figures } from "./section179.js";

/* Predominant business use required for section 179 (IRC § 179(d)(1); cfr-26-2025::sec::s1.179-1::d-1). */
const PREDOMINANT_USE_PERCENT = 50;

export type RefuelingSection179Activity = {
  key: string;
  value: { depreciation?: ActivityDepreciation; tradeOrBusiness?: boolean };
};

export type RefuelingSection179Result =
  | { kind: "amount"; amount: number | undefined }
  | { kind: "waits"; missingKey: string }
  | { kind: "gap"; reason: string };

export const SECTION_179_USE_GAP = (factKey: string, line9: number) =>
  `Refueling property ${factKey} states a section 179 deduction on Schedule A (Form 8911) line 11, but its business/investment use (${line9}%) is not more than 50% (IRC § 179(d)(1); cfr-26-2025::sec::s1.179-1::d-1).`;

const SECTION_179_MISMATCH_GAP = (
  factKey: string,
  asset: string,
  stated: number,
  allowed: number,
) =>
  `Refueling property ${factKey} states a section 179 deduction of $${stated} on Schedule A (Form 8911) line 11, but linked Form 4562 asset "${asset}" takes $${allowed} under Form 4562 Part I (irs-8911-inst-2025::sec::line-11::b01; IRC § 30C(e)(3)).`;

const SECTION_179_LIMITED_GAP = (factKey: string, asset: string) =>
  `Refueling property ${factKey} is linked to Form 4562 asset "${asset}" with a section 179 election, and Form 4562 Part I limits reduce the allowable section 179 deduction (irs-4562-inst-2025::sec::line-11::b01; irs-8911-inst-2025::sec::line-11::b01): the engine does not allocate a limited section 179 deduction to an individual asset for Schedule A (Form 8911) line 11 (IRC § 30C(e)(3)).`;

function scopedDepreciationOf(
  activity: RefuelingSection179Activity,
): ScopedDepreciation | undefined {
  const depreciation = activity.value.depreciation;
  if (depreciation === undefined) return undefined;
  return isRentalFactKey(activity.key)
    ? { ...depreciation, rental: { tradeOrBusiness: activity.value.tradeOrBusiness } }
    : depreciation;
}

/*
 * Resolves Schedule A line 11 for one refueling property against the return's
 * Form 4562 activities: guards >50% business use, derives line 11 from the
 * linked asset's allowed Form 4562 Part I election when omitted, and reports a
 * gap when the stated deduction disagrees or Part I limits cut the deduction.
 */
export function linkedRefuelingSection179(
  factKey: string,
  property: RefuelingPropertyFactValue,
  line9: number,
  activities: readonly RefuelingSection179Activity[],
): RefuelingSection179Result {
  const stated =
    property.section179Deduction === undefined
      ? undefined
      : roundDollars(property.section179Deduction);
  if ((stated ?? 0) > 0 && line9 <= PREDOMINANT_USE_PERCENT) {
    return { kind: "gap", reason: SECTION_179_USE_GAP(factKey, line9) };
  }
  const link = property.depreciationAsset;
  if (link === undefined || link === "none") {
    return { kind: "amount", amount: property.section179Deduction };
  }
  const activity = activities.find((each) => each.key === link.activityKey);
  const linkedDepreciation = activity ? scopedDepreciationOf(activity) : undefined;
  const asset = linkedDepreciation?.assets?.find(
    (each) => placedIn2025(each) && each.description === link.asset,
  );
  if (!activity || !linkedDepreciation || !asset) {
    return { kind: "amount", amount: property.section179Deduction };
  }
  if (
    (asset.section179Elected ?? 0) > 0 &&
    section179Status(asset, linkedDepreciation) === "waits"
  ) {
    return { kind: "waits", missingKey: activity.key };
  }
  const allowedAsset = withAllowedSection179(linkedDepreciation).assets?.find(
    (each) => placedIn2025(each) && each.description === link.asset,
  );
  const allowedElected = roundDollars(allowedAsset?.section179Elected ?? 0);
  if (allowedElected === 0) {
    if (stated !== undefined && stated > 0) {
      return { kind: "gap", reason: SECTION_179_MISMATCH_GAP(factKey, link.asset, stated, 0) };
    }
    return { kind: "amount", amount: 0 };
  }
  const allDepreciations = activities
    .map(scopedDepreciationOf)
    .filter((each): each is ScopedDepreciation => each !== undefined);
  const partI = section179Figures(allDepreciations);
  const partIGap = partI.gap ?? partI.line7Gap;
  if (partIGap !== undefined) return { kind: "gap", reason: partIGap };
  if (partI.waits) return { kind: "waits", missingKey: activity.key };
  const limited =
    partI.line5 === 0 ||
    (partI.line8 !== undefined && (partI.line9 ?? 0) < partI.line8) ||
    (partI.line13 ?? 0) > 0;
  if (limited) {
    return { kind: "gap", reason: SECTION_179_LIMITED_GAP(factKey, link.asset) };
  }
  if (stated !== undefined && stated !== allowedElected) {
    return {
      kind: "gap",
      reason: SECTION_179_MISMATCH_GAP(factKey, link.asset, stated, allowedElected),
    };
  }
  return { kind: "amount", amount: allowedElected };
}
