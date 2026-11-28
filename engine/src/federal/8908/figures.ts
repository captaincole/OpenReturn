/*
 * Form 8908 from the home facts (facts/kinds/energyEfficientHome.ts): which
 * homes the return claims, each home's credit, and the cost each credit
 * lowers. "Generally, you must reduce the expenses incurred in the
 * construction of each new home by the amount of the credit when figuring your
 * basis in the property" (irs-8908-inst-2025::sec::part-i-information-about-your::b01;
 * usc-26-2025::sec::s45l::e). This file reads only facts, so the facts layer
 * (facts/kinds/activitiesOnReturn.ts) can call it.
 */

import type { BusinessCreditReduction } from "../../facts/kinds/activitiesOnReturn.js";
import { statedBusinessesOnReturn } from "../../facts/kinds/business.js";
import type { DepreciableAsset } from "../../facts/kinds/depreciation.js";
import {
  readEnergyEfficientHomeFacts,
  type EnergyEfficientHomeFact,
  type HomeCostIn,
} from "../../facts/kinds/energyEfficientHome.js";
import { statedRentalsOnReturn } from "../../facts/kinds/rental.js";
import { sum } from "../../money.js";
import { creditOfHome, itemAnswersOf, type Item } from "./lines.js";

type FactRow = { key: string; value: unknown; category: string };

export interface HomeOnReturn extends EnergyEfficientHomeFact {
  /* The home's answer to items A to C (lines.ts itemAnswersOf). */
  items: Record<Item, boolean>;
  /* Every item is Yes: the return claims the home. */
  claimed: boolean;
  /* The home's credit; undefined when it is not claimed or waits on its prevailing wage answer. */
  credit?: number;
}

export function energyEfficientHomes(facts: ReadonlyArray<FactRow>): {
  homes: HomeOnReturn[];
  malformedKeys: string[];
} {
  const { homes, malformedKeys } = readEnergyEfficientHomeFacts(facts);
  return {
    homes: homes.map((home) => {
      const items = itemAnswersOf(home.value);
      const claimed = items.A && items.B && items.C;
      return { ...home, items, claimed, credit: claimed ? creditOfHome(home.value) : undefined };
    }),
    malformedKeys,
  };
}

/* One cost a home's credit lowers: an asset of a business or a rental, by its description. */
interface AssetReduction {
  activityKey: string;
  asset: string;
  amount: number;
}

type AssetCostIn = Exclude<HomeCostIn, { kind: "inventory" }>;

const activityKeyOf = (costIn: AssetCostIn) =>
  costIn.kind === "rental" ? costIn.rentalKey : costIn.businessKey;

/* The asset reductions of the claimed homes held as kind, added by asset. */
function assetReductions(facts: ReadonlyArray<FactRow>, kind: AssetCostIn["kind"]) {
  const reductions: AssetReduction[] = [];
  for (const home of energyEfficientHomes(facts).homes) {
    const { costIn } = home.value;
    if (home.credit === undefined || costIn.kind !== kind) continue;
    const activityKey = activityKeyOf(costIn);
    const same = reductions.find(
      (each) => each.activityKey === activityKey && each.asset === costIn.asset,
    );
    if (same) same.amount += home.credit;
    else reductions.push({ activityKey, asset: costIn.asset, amount: home.credit });
  }
  return reductions;
}

function byActivity(reductions: AssetReduction[]) {
  const map = new Map<string, Array<{ asset: string; amount: number }>>();
  for (const { activityKey, asset, amount } of reductions) {
    map.set(activityKey, [...(map.get(activityKey) ?? []), { asset, amount }]);
  }
  return map;
}

/* Each Schedule C business's assets that hold a leased home, less the home's credit (activitiesOnReturn.ts). */
export function energyEfficientHomeBusinessReductions(
  facts: ReadonlyArray<FactRow>,
): ReadonlyMap<string, ReadonlyArray<BusinessCreditReduction>> {
  return byActivity(assetReductions(facts, "business_asset"));
}

/* Each Schedule E property's assets that hold a leased home, less the home's credit (activitiesOnReturn.ts). */
export function energyEfficientHomeRentalReductions(
  facts: ReadonlyArray<FactRow>,
): ReadonlyMap<string, ReadonlyArray<{ asset: string; amount: number }>> {
  return byActivity(assetReductions(facts, "rental"));
}

export const INVENTORY_GAP = (key: string, businessKey: string) =>
  `The home ${key} was sold by ${businessKey}, so its cost is in the cost of goods sold (Schedule C Part III), which the credit lowers (irs-8908-inst-2025::sec::part-i-information-about-your::b01), and the engine does not model Part III.`;

const NOT_ON_RETURN_GAP = (key: string, activityKey: string) =>
  `The home ${key} names ${activityKey}, which is not a business or rental on this return: the credit lowers the cost of the home in that activity (irs-8908-inst-2025::sec::part-i-information-about-your::b01).`;

const NO_ASSET_GAP = (key: string, activityKey: string, asset: string) =>
  `The home ${key} names the asset "${asset}" of ${activityKey}, which has no 2025 asset with that description: the credit lowers the cost of the home, its basis for depreciation (irs-8908-inst-2025::sec::part-i-information-about-your::b01).`;

const ABOVE_COST_GAP = (activityKey: string, asset: string, amount: number) =>
  `The credits of the homes in the asset "${asset}" of ${activityKey} ($${amount}) are more than its stated cost: the credit lowers the construction cost of each home (irs-8908-inst-2025::sec::part-i-information-about-your::b01).`;

/* The activity's 2025 assets, by the activity key; undefined when it is not on the return. */
function assetsOf(facts: ReadonlyArray<FactRow>, joint: boolean, costIn: AssetCostIn) {
  const activities =
    costIn.kind === "rental"
      ? statedRentalsOnReturn(facts, joint).properties
      : statedBusinessesOnReturn(facts, joint).businesses;
  const activity = activities.find((each) => each.key === activityKeyOf(costIn));
  return activity === undefined ? undefined : (activity.value.depreciation?.assets ?? []);
}

/* The first asset with the description, the one the reduction lowers (activitiesOnReturn.ts lessOnAsset). */
const namedAsset = (assets: ReadonlyArray<DepreciableAsset>, description: string) =>
  assets.find((asset) => asset.description === description);

/*
 * Why the credit of a claimed home cannot lower its cost on this return;
 * undefined when it can. The engine places a reduction only on a 2025 asset
 * of a business or rental on the return.
 */
export function costPlacementGap(
  home: HomeOnReturn,
  facts: ReadonlyArray<FactRow>,
  joint: boolean,
): string | undefined {
  const { costIn } = home.value;
  if (costIn.kind === "inventory") return INVENTORY_GAP(home.key, costIn.businessKey);
  const activityKey = activityKeyOf(costIn);
  const assets = assetsOf(facts, joint, costIn);
  if (assets === undefined) return NOT_ON_RETURN_GAP(home.key, activityKey);
  const asset = namedAsset(assets, costIn.asset);
  if (asset === undefined) return NO_ASSET_GAP(home.key, activityKey, costIn.asset);
  const onAsset = assetReductions(facts, costIn.kind).find(
    (each) => each.activityKey === activityKey && each.asset === costIn.asset,
  );
  const amount = sum(onAsset?.amount);
  return amount > asset.cost ? ABOVE_COST_GAP(activityKey, costIn.asset, amount) : undefined;
}
