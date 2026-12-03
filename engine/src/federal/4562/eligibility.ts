/*
 * Which 2025 assets are section 179 property, and how much of a stated
 * election the law allows. Part I (line 2, line 6, line 7 through Part V
 * column (i)) and the basis for depreciation read the allowed election, so an
 * election on property that does not qualify is depreciated in full instead.
 */

import type { DepreciableAsset, ScopedDepreciation } from "../../facts/index.js";
import { businessBasis, placedIn2025, RECOVERY_YEARS } from "./assets.js";

/* Whether an asset is section 179 property: yes, no, or an answer waits. */
export type Section179Status = "eligible" | "not_eligible" | "waits";

/* Tangible personal property: the classes of 20 years or less (the real property classes are not). */
const PERSONAL_PROPERTY_MAX_YEARS = 20;
/* irs-4562-inst-2025::sec::specific-instructions::b01: "used predominantly (more than 50%) in your trade or business". */
const PREDOMINANT_USE_PERCENT = 50;
const FULL_USE = 100;

const elects = (asset: DepreciableAsset) => (asset.section179Elected ?? 0) > 0;

/*
 * Pub. 946 (irs-pub-946-2025::sec::excepted-property-2::b01): "you cannot elect
 * the section 179 deduction for ... Property used predominantly outside the
 * United States ... Property used by certain tax-exempt organizations ...
 * Property used by governmental units or foreign persons". Each of these must
 * use ADS, so an asset with required ADS and no election is left out of line 2.
 * An election on it is the taxpayer's statement that it is section 179 property
 * (tax-exempt bond financing also requires ADS and does not exclude it).
 */
const excludedByAds = (asset: DepreciableAsset) => asset.ads === "required" && !elects(asset);

/*
 * The class: personal property, or qualified real property the taxpayer elects
 * to treat as section 179 property. Line 2 counts "the total cost of qualified
 * real property that you elect to treat as section 179 property"
 * (irs-4562-inst-2025::sec::line-2::b01): roofs, heating, ventilation and
 * air-conditioning property, fire protection and alarm systems and security
 * systems added to nonresidential real property (::section-179-property::b03).
 * Qualified improvement property is 15-year property, a personal class here.
 */
function classStatus(asset: DepreciableAsset): Section179Status {
  if (RECOVERY_YEARS[asset.recoveryClass] <= PERSONAL_PROPERTY_MAX_YEARS) return "eligible";
  if (asset.recoveryClass !== "nonresidential_real" || !elects(asset)) return "not_eligible";
  if (asset.qualifiedRealProperty === undefined) return "waits";
  return asset.qualifiedRealProperty ? "eligible" : "not_eligible";
}

/*
 * A Schedule E rental. "Section 179 property does not include ... Property held
 * for investment (section 212 property)" (irs-4562-inst-2025::sec::section-179-property::b02),
 * and for a lessor that is not a corporation "this election does not apply to
 * any section 179 property you purchased and leased to others unless" one of
 * the two exceptions applies (::specific-instructions::b01, section 179(d)(5)).
 * A rental that elects waits for both answers; one that does not elect has no
 * section 179 property on line 2 until both answers are yes.
 */
function activityStatus(
  asset: DepreciableAsset,
  depreciation: ScopedDepreciation,
): Section179Status {
  const rental = depreciation.rental;
  if (rental === undefined) return "eligible";
  const answers = [rental.tradeOrBusiness, depreciation.lessorSection179Exception];
  if (answers.includes(false)) return "not_eligible";
  if (answers.includes(undefined)) return elects(asset) ? "waits" : "not_eligible";
  return "eligible";
}

/*
 * More than 50% business use (cfr-26-2025::sec::s1.179-1::d-1). Listed
 * property is tested on its qualified business use in Part V (listed.ts).
 */
const predominantBusinessUse = (asset: DepreciableAsset) =>
  asset.listedProperty || (asset.businessUsePercent ?? FULL_USE) > PREDOMINANT_USE_PERCENT;

/* Whether a 2025 asset of this activity is section 179 property. */
export function section179Status(
  asset: DepreciableAsset,
  depreciation: ScopedDepreciation,
): Section179Status {
  if (!placedIn2025(asset) || !predominantBusinessUse(asset) || excludedByAds(asset))
    return "not_eligible";
  const statuses = [classStatus(asset), activityStatus(asset, depreciation)];
  if (statuses.includes("not_eligible")) return "not_eligible";
  return statuses.includes("waits") ? "waits" : "eligible";
}

/*
 * The asset with the election the law allows: none on property that is not
 * section 179 property, and never more than the business-use cost, line 6
 * column (b) (Pub. 946, irs-pub-946-2025::sec::property-acquired-for-business-use::b01:
 * "Use the resulting business cost to figure your section 179 deduction"). An
 * election that waits for an answer is kept; the activity waits (section179Waits).
 */
function allowedElection(asset: DepreciableAsset, depreciation: ScopedDepreciation) {
  // Listed property of an earlier year keeps the election it took then (Part V column (e), listed.ts).
  if (!elects(asset) || !placedIn2025(asset)) return asset;
  const status = section179Status(asset, depreciation);
  if (status === "not_eligible") return { ...asset, section179Elected: undefined };
  const cap = businessBasis(asset);
  return (asset.section179Elected ?? 0) > cap ? { ...asset, section179Elected: cap } : asset;
}

/* The activity's answers with each asset's allowed election. */
export function withAllowedSection179<T extends ScopedDepreciation>(depreciation: T): T {
  const assets = depreciation.assets;
  if (assets === undefined) return depreciation;
  return { ...depreciation, assets: assets.map((asset) => allowedElection(asset, depreciation)) };
}

/* An election waits for an answer that decides whether the asset is section 179 property. */
export function section179Waits(depreciation: ScopedDepreciation | undefined): boolean {
  return (depreciation?.assets ?? []).some(
    (asset) => elects(asset) && section179Status(asset, depreciation ?? {}) === "waits",
  );
}
