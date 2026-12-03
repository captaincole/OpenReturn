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
 * An asset whose answer is not known is open: the threshold counts it (the
 * total can only fall without it), and the form waits for its answer only
 * when it files with it.
 */

import {
  getAmericanSamoaExclusionFacts,
  getGuamCnmiAllocationFact,
  readUsviIncomeAllocationFact,
  type ForeignFinancialAssetFact,
} from "../../facts/index.js";
import type { ResolverInputs } from "../../resolverInputs.js";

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

export function assetsCounted(
  inputs: ResolverInputs,
  assets: ReadonlyArray<ForeignFinancialAssetFact>,
): AssetsCounted {
  const resident = possessionResidentOnReturn(inputs);
  const kept = assets.filter((asset) => asset.value.possessionAsset !== true);
  const isOpen = (asset: ForeignFinancialAssetFact) =>
    resident && typeof asset.value.possessionAsset !== "boolean";
  const open = kept.filter(isOpen);
  return {
    counted: kept.filter((asset) => !isOpen(asset)),
    open,
    waitsFor: open.map((asset) => asset.key),
  };
}
