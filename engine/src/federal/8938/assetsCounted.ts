/*
 * Which of the return's recorded assets count for the threshold and go on the
 * form. An asset is out when its owner is a bona fide resident of a U.S.
 * possession and it is that possession's own: "Do not include the value of
 * specified foreign financial assets you are not required to report because
 * you are a bona fide resident of a U.S. possession"
 * (irs-8938-inst-2025::sec::special-rules::b01; 26 CFR 1.6038D-7(c), whose
 * value "is excluded for purposes of determining the aggregate value",
 * 1.6038D-2(a)(6)(i)).
 *
 * A child's asset counts only on a return that files Form 8814 for the
 * child: the parent then "has an interest in any specified foreign financial
 * asset held by the child" (interests-in-assets-generating::b01; 26 CFR
 * 1.6038D-2(b)(3)).
 *
 * An asset whose answer is not known is open: the threshold counts it (the
 * total can only fall without it), and the form waits for its answer only
 * when it files with it. A child's asset on the form waits for its part of
 * the child's income (childIncome), which Part III reports.
 */

import {
  getAmericanSamoaExclusionFacts,
  getGuamCnmiAllocationFact,
  readUsviIncomeAllocationFact,
  type ForeignFinancialAssetFact,
} from "../../facts/index.js";
import type { ResolverInputs } from "../../resolverInputs.js";
import { MUST_FILE_8814_KEY } from "../8814/children.js";

export interface AssetsCounted {
  /* Counted for the threshold and reported in Parts V and VI (unless on another form). */
  counted: ForeignFinancialAssetFact[];
  /* Counted for the threshold while their answers wait; not reported. */
  open: ForeignFinancialAssetFact[];
  /* The answers the open assets wait for: asked only when the form files. */
  waitsFor: string[];
}

/*
 * Someone on the return is a bona fide resident of a U.S. possession: Form
 * 4563 (American Samoa), Form 5074 (Guam or the CNMI) or Form 8689 (the U.S.
 * Virgin Islands) says so. A resident of Puerto Rico, which no fact holds,
 * answers possessionAsset on the asset itself.
 */
export function possessionResidentOnReturn(inputs: ResolverInputs): boolean {
  const samoa = getAmericanSamoaExclusionFacts(inputs.facts).facts.some(
    (fact) => fact.value.bonaFideResidentAllYear,
  );
  const guamCnmi = getGuamCnmiAllocationFact(inputs.facts).value?.bonaFideResidentAllYear === true;
  const usvi = readUsviIncomeAllocationFact(inputs.facts);
  const virginIslands = typeof usvi === "object" && usvi.bonaFideResidentAllYear;
  return samoa || guamCnmi || virginIslands;
}

const isChildAsset = (asset: ForeignFinancialAssetFact) => asset.value.owner === "child";

/* The answer an open asset waits for: the Form 8814 election, or its own possession answer. */
const openKeyOf = (asset: ForeignFinancialAssetFact, electionOpen: boolean) =>
  isChildAsset(asset) && electionOpen ? MUST_FILE_8814_KEY : asset.key;

export function assetsCounted(
  inputs: ResolverInputs,
  assets: ReadonlyArray<ForeignFinancialAssetFact>,
): AssetsCounted {
  const resident = possessionResidentOnReturn(inputs);
  const election = inputs.decisionByKey.get(MUST_FILE_8814_KEY);
  const electionOpen = typeof election !== "boolean";
  const kept = assets.filter(
    (asset) => asset.value.possessionAsset !== true && (!isChildAsset(asset) || election !== false),
  );
  const isOpen = (asset: ForeignFinancialAssetFact) =>
    (resident && typeof asset.value.possessionAsset !== "boolean") ||
    (isChildAsset(asset) && electionOpen);
  const open = kept.filter(isOpen);
  const counted = kept.filter((asset) => !isOpen(asset));
  const childIncomeWaits = counted
    .filter((asset) => isChildAsset(asset) && asset.value.childIncome === undefined)
    .map((asset) => asset.key);
  const openWaits = open.map((asset) => openKeyOf(asset, electionOpen));
  return { counted, open, waitsFor: [...new Set([...openWaits, ...childIncomeWaits])] };
}
