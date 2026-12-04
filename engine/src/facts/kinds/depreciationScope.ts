/*
 * The parts of the activity scope (activitiesOnReturn.ts) that lower an
 * asset's basis or carry an election across the return's activities.
 */

import { vehicleElections } from "../../federal/2106/vehicleElections.js";
import { classElectionsOf } from "../../federal/4562/classElections.js";
import { creditBasisScope, withCreditBasis } from "../../federal/4562/creditBasis.js";
import { energyEfficientHomeRentalReductions } from "../../federal/8908/figures.js";
import { atLeast } from "../../money.js";
import { statedBusinessesOnReturn, type BusinessFactValue } from "./business.js";
import type { ScopedDepreciation } from "./depreciation.js";
import { statedRentalsOnReturn, type RentalFactValue } from "./rental.js";

type FactRow = { key: string; value: unknown; category: string };
type Activity = { key: string; value: BusinessFactValue | RentalFactValue };

/* The stated businesses and rentals of the return, before any scope. */
const statedActivities = (facts: ReadonlyArray<FactRow>, joint: boolean): Activity[] => [
  ...statedBusinessesOnReturn(facts, joint).businesses,
  ...statedRentalsOnReturn(facts, joint).properties,
];

/* The class and year elections over every activity and Form 2106 vehicle of the return. */
export const classElectionsOfReturn = (facts: ReadonlyArray<FactRow>, joint: boolean) =>
  classElectionsOf(
    statedActivities(facts, joint).map((activity) => activity.value.depreciation),
    vehicleElections(facts),
  );

/* The Form 3468 and Form 8911 credits on each activity's assets (federal/4562/creditBasis.ts). */
export function withCredits3468And8911<T extends Activity>(
  activities: T[],
  facts: ReadonlyArray<FactRow>,
  joint: boolean,
): T[] {
  const scope = creditBasisScope(facts, statedActivities(facts, joint));
  return activities.map((activity) => withCreditBasis(activity, scope) as T);
}

/*
 * The business or rental with the basis of its first 2025 asset of the
 * description lowered, and the dollars taken. The reduction comes off the
 * business-use basis, after the business-use percentage: "subtract from the
 * business/investment portion of the cost or other basis of the property any
 * credits and deductions allocable to the property"
 * (irs-4562-inst-2025::sec::line-14::b10; federal/4562/assets.ts businessBasis).
 */
export function lessOnAsset<T extends { depreciation?: ScopedDepreciation }>(
  value: T,
  reduction: { asset: string; amount: number },
): { value: T; taken: number } {
  const assets = value.depreciation?.assets ?? [];
  const at = assets.findIndex((asset) => asset.description === reduction.asset);
  if (value.depreciation === undefined || at < 0) return { value, taken: 0 };
  const asset = assets[at];
  const before = asset.basisReduction ?? 0;
  const left = atLeast(0, (asset.cost * (asset.businessUsePercent ?? 100)) / 100 - before);
  const taken = Math.min(left, reduction.amount);
  const lowered = assets.map((each, index) =>
    index === at ? { ...each, basisReduction: before + taken } : each,
  );
  const depreciation = { ...value.depreciation, assets: lowered };
  return { value: { ...value, depreciation }, taken };
}

/*
 * Form 8908: the credit of a home the taxpayer leased lowers the cost of the
 * property's 2025 asset that holds it (federal/8908/figures.ts), its basis for
 * depreciation on Form 4562.
 */
export function withHomeCredits<T extends { key: string; value: RentalFactValue }>(
  properties: T[],
  facts: ReadonlyArray<FactRow>,
): T[] {
  const reductions = energyEfficientHomeRentalReductions(facts);
  if (reductions.size === 0) return properties;
  return properties.map((property) => ({
    ...property,
    value: (reductions.get(property.key) ?? []).reduce(
      (value, reduction) => lessOnAsset(value, reduction).value,
      property.value,
    ),
  }));
}
