/*
 * Coordination between Form 4562 Part I (section 179) and Schedule A (Form
 * 8936) Part V line 20. Line 20 enters "any section 179 expense deduction you
 * claimed for the vehicle from Part I of Form 4562, Depreciation and
 * Amortization" (irs-8936-inst-2025::sec::line-20::b01; cfr-26-2025::sec::s1.179-1::f-1).
 *
 * Lives under federal/4562/ with no dependency on 8936/ or 8936-schedule-a/ so
 * both 4562/creditBasis.ts and 8936/resolveInfo.ts can call it without an
 * import cycle.
 */

import type { CleanVehicleFactValue } from "../../facts/kinds/cleanVehicle.js";
import type { ActivityDepreciation, ScopedDepreciation } from "../../facts/kinds/depreciation.js";
import { isRentalFactKey } from "../../facts/kinds/rental.js";
import { roundDollars } from "../../money.js";
import { placedIn2025 } from "./assets.js";
import { section179Status, withAllowedSection179 } from "./eligibility.js";
import { listedFigures } from "./listed.js";
import { section179Figures } from "./section179.js";

export type CleanVehicleSection179Activity = {
  key: string;
  value: { depreciation?: ActivityDepreciation; tradeOrBusiness?: boolean };
};

export type CleanVehicleSection179Result =
  | { kind: "amount"; amount: number | undefined }
  | { kind: "waits"; missingKey: string }
  | { kind: "gap"; reason: string };

const UNLINKED_SECTION_179_GAP = (factKey: string) =>
  `Commercial clean vehicle ${factKey} omits section179Deduction on Schedule A (Form 8936) line 20 and does not link a depreciationAsset, while Form 4562 elects section 179 on a 2025 asset (irs-8936-inst-2025::sec::line-20::b01; cfr-26-2025::sec::s1.179-1::f-1). Link depreciationAsset (or set "none") or state section179Deduction on the vehicle fact.`;

const SECTION_179_MISMATCH_GAP = (
  factKey: string,
  asset: string,
  stated: number,
  allowed: number,
) =>
  `Commercial clean vehicle ${factKey} states a section 179 deduction of $${stated} on Schedule A (Form 8936) line 20, but linked Form 4562 asset "${asset}" takes $${allowed} under Form 4562 Part I (irs-8936-inst-2025::sec::line-20::b01).`;

const SECTION_179_LIMITED_GAP = (factKey: string, asset: string) =>
  `Commercial clean vehicle ${factKey} is linked to Form 4562 asset "${asset}" with a section 179 election, and Form 4562 Part I limits reduce the allowable section 179 deduction (irs-4562-inst-2025::sec::line-11::b01; irs-8936-inst-2025::sec::line-20::b01): the engine does not allocate a limited section 179 deduction to an individual asset for Schedule A (Form 8936) line 20.`;

function scopedDepreciationOf(
  activity: CleanVehicleSection179Activity,
): ScopedDepreciation | undefined {
  const depreciation = activity.value.depreciation;
  if (depreciation === undefined) return undefined;
  return isRentalFactKey(activity.key)
    ? { ...depreciation, rental: { tradeOrBusiness: activity.value.tradeOrBusiness } }
    : depreciation;
}

/* True when any 2025 asset across the return's activities elects a section 179 deduction. */
function anyAssetElectsSection179(activities: readonly CleanVehicleSection179Activity[]): boolean {
  return activities.some((activity) =>
    (activity.value.depreciation?.assets ?? []).some(
      (asset) => placedIn2025(asset) && (asset.section179Elected ?? 0) > 0,
    ),
  );
}

/*
 * Resolves Schedule A (Form 8936) line 20 for one commercial clean vehicle
 * against the return's Form 4562 activities: derives line 20 from the linked
 * asset's allowed Form 4562 Part I election when omitted, guards mismatches
 * and Part I reductions, and guards an unlinked vehicle omitting line 20 when
 * Form 4562 elects section 179 on a 2025 asset.
 */
export function linkedCleanVehicleSection179(
  factKey: string,
  vehicle: CleanVehicleFactValue,
  activities: readonly CleanVehicleSection179Activity[],
): CleanVehicleSection179Result {
  const stated =
    vehicle.section179Deduction === undefined
      ? undefined
      : roundDollars(vehicle.section179Deduction);
  const link = vehicle.depreciationAsset;
  if (link === "none") {
    return { kind: "amount", amount: vehicle.section179Deduction };
  }
  if (link === undefined) {
    if (stated === undefined && anyAssetElectsSection179(activities)) {
      return { kind: "gap", reason: UNLINKED_SECTION_179_GAP(factKey) };
    }
    return { kind: "amount", amount: vehicle.section179Deduction };
  }
  const activity = activities.find((each) => each.key === link.activityKey);
  const linkedDepreciation = activity ? scopedDepreciationOf(activity) : undefined;
  const asset = linkedDepreciation?.assets?.find(
    (each) => placedIn2025(each) && each.description === link.asset,
  );
  if (!activity || !linkedDepreciation || !asset) {
    if (stated === undefined && anyAssetElectsSection179(activities)) {
      return { kind: "gap", reason: UNLINKED_SECTION_179_GAP(factKey) };
    }
    return { kind: "amount", amount: vehicle.section179Deduction };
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
    return { kind: "amount", amount: stated === 0 ? 0 : undefined };
  }
  if (allowedAsset?.listedProperty) {
    const listedGap = listedFigures(allowedAsset).gap;
    if (listedGap !== undefined) return { kind: "gap", reason: listedGap };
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
