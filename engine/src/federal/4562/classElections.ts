/*
 * The elections the law makes for a whole class of property, or for the tax
 * year, and not for one asset. The answers are stated on each asset, so an
 * election stated on one asset covers the others:
 *
 * - The election out of the special allowance is made "with respect to any
 *   class of property for any taxable year" and covers "any qualified property
 *   in such class placed in service during such taxable year"
 *   (usc-26-2025::sec::s168::k-7; irs-4562-inst-2025::sec::line-14::b11).
 * - The election to take 40% (60%) instead of 100% is made "for such taxable
 *   year" and covers the qualified property placed in service in it
 *   (usc-26-2025::sec::s168::k-10-A).
 * - The election of the 150% declining balance or straight line method "once
 *   made with respect to any class shall apply to all property in such class
 *   placed in service during such taxable year" (usc-26-2025::sec::s168::b-5).
 *   A class whose assets state different methods has conflicting answers: the
 *   activity waits and its fact is asked again.
 *
 * The elections span the return: every activity (facts/kinds/activitiesOnReturn.ts
 * sets classElections) and the 2025 vehicles of Form 2106 (2106/vehicleElections.ts).
 */

import type {
  ActivityDepreciation,
  ClassElections,
  DepreciableAsset,
  RecoveryClass,
  ScopedDepreciation,
} from "../../facts/index.js";
import type { VehicleElections } from "../2106/vehicleElections.js";
import { placedIn2025 } from "./assets.js";
import { qualifiedUseOver50 } from "./listed.js";

/* A vehicle is 5-year property (Pub. 946 Table B-1, asset class 00.22). */
const VEHICLE_CLASS: RecoveryClass = "5_year";

const NOT_QUALIFIED_168K9 =
  "The activity is a regulated utility or has floor plan financing interest taken into account under section 163(j)(1)(C): its property is not qualified property (usc-26-2025::sec::s168::k-9).";

const assetsOf2025 = (depreciation: ActivityDepreciation) =>
  (depreciation.assets ?? []).filter(placedIn2025);

const unique = <T>(values: T[]): T[] => [...new Set(values)];

/* An asset under GDS: not ADS (straight line only), nor listed property used 50% or less (ADS, line 27). */
const underGds = (asset: DepreciableAsset) =>
  asset.ads === undefined && (!asset.listedProperty || qualifiedUseOver50(asset));

/* The classes whose GDS assets state more than one method. */
function classesWithMixedMethods(assets: DepreciableAsset[]): RecoveryClass[] {
  const general = assets.filter(underGds);
  return unique(general.map((asset) => asset.recoveryClass)).filter(
    (recoveryClass) =>
      new Set(
        general
          .filter((asset) => asset.recoveryClass === recoveryClass)
          .map((asset) => asset.method),
      ).size > 1,
  );
}

/* The elections over the return's 2025 assets (each activity's) and its Form 2106 vehicles. */
export function classElectionsOf(
  activities: ReadonlyArray<ActivityDepreciation | undefined>,
  vehicles?: VehicleElections,
): ClassElections {
  const assets = activities.flatMap((depreciation) =>
    depreciation ? assetsOf2025(depreciation) : [],
  );
  const statedOut = assets
    .filter((asset) => asset.electedOutOfSpecialAllowance === true)
    .map((asset) => asset.recoveryClass);
  const vehiclesOut = vehicles?.electedOutFiveYear ? [VEHICLE_CLASS] : [];
  return {
    electedOut: unique([...statedOut, ...vehiclesOut]),
    elected40Percent:
      assets.some((asset) => asset.elected40PercentAllowance === true) ||
      vehicles?.elected40Percent === true,
    mixedMethods: classesWithMixedMethods(assets),
  };
}

const electionsOf = (depreciation: ScopedDepreciation) =>
  depreciation.classElections ?? classElectionsOf([depreciation]);

/*
 * The activity's answers with the return's elections on each 2025 asset, and
 * its section 168(k)(9) answer on each asset (no special allowance).
 */
export function withClassElections<T extends ScopedDepreciation>(depreciation: T): T {
  const assets = depreciation.assets;
  if (assets === undefined) return depreciation;
  const elections = electionsOf(depreciation);
  const excluded = depreciation.section168k9Business === true;
  const scoped = assets.map((asset) => {
    if (!placedIn2025(asset)) return asset;
    const out = elections.electedOut.includes(asset.recoveryClass);
    return {
      ...asset,
      ...(out ? { electedOutOfSpecialAllowance: true } : {}),
      ...(elections.elected40Percent ? { elected40PercentAllowance: true } : {}),
      ...(excluded ? { notQualifiedProperty: NOT_QUALIFIED_168K9 } : {}),
    };
  });
  return { ...depreciation, assets: scoped };
}

/* A 2025 GDS asset of the activity is in a class whose assets state different methods: its fact is asked again. */
export function methodsConflict(depreciation: ScopedDepreciation): boolean {
  const mixed = electionsOf(depreciation).mixedMethods;
  return assetsOf2025(depreciation).some(
    (asset) => underGds(asset) && mixed.includes(asset.recoveryClass),
  );
}
