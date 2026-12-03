/*
 * First-year depreciation of one asset placed in service in 2025 (Form 4562
 * Parts I–III). Amounts keep their cents; the form's lines round them.
 * California uses the same MACRS rules with its own basis and no special
 * allowance (state/ca/3885a), so the rate functions take the basis as input.
 */

import type {
  DepreciableAsset,
  DepreciationConvention,
  DepreciationMethod,
  RecoveryClass,
} from "../../facts/index.js";
import { roundDollars, stepsOf } from "../../money.js";

export const TAX_YEAR_PREFIX = "2025-";
/* The asset was placed in service in 2025 (listed property of an earlier year is on Part V only). */
export const placedIn2025 = (asset: DepreciableAsset) =>
  asset.placedInService.startsWith(TAX_YEAR_PREFIX);

/*
 * irs-4562-inst-2025::sec::recovery-period-for-most-property::b01: the recovery
 * period of each class.
 */
export const RECOVERY_YEARS: Record<RecoveryClass, number> = {
  "3_year": 3,
  "5_year": 5,
  "7_year": 7,
  "10_year": 10,
  "15_year": 15,
  "20_year": 20,
  "25_year": 25,
  residential_rental: 27.5,
  nonresidential_real: 39,
  "50_year": 50,
};

/* ::b02–b03: the mid-month convention is for real property and railroad gradings; the others use HY or MQ. */
const MID_MONTH_CLASSES: readonly RecoveryClass[] = [
  "residential_rental",
  "nonresidential_real",
  "50_year",
];

/* ::b03: column (f) prints "200 DB", "150 DB" or "S/L". FTB 3885A column (d) uses the same text. */
export const METHOD_TEXT: Record<DepreciationMethod, string> = {
  "200DB": "200 DB",
  "150DB": "150 DB",
  SL: "S/L",
};

/* ::b05: water utility, residential rental, nonresidential real and railroad gradings take straight line only. */
const STRAIGHT_LINE_CLASSES: readonly RecoveryClass[] = [
  "25_year",
  "residential_rental",
  "nonresidential_real",
  "50_year",
];

/* ::b04–b05: 150% DB is for 15- and 20-year property, or by election for 3- to 10-year property. */
const DECLINING_BALANCE_FACTOR = { "200DB": 2, "150DB": 1.5 } as const;
const NO_200DB_CLASSES: readonly RecoveryClass[] = ["15_year", "20_year"];

/* ::b07: the Step 3 decimal for the half-year and mid-quarter conventions. */
const HALF_YEAR = 0.5;
const MID_QUARTER_PLACED_IN_SERVICE = [0.875, 0.625, 0.375, 0.125];
const MONTHS = 12;
const MONTHS_PER_QUARTER = 3;
const MID_MONTH_OFFSET = 0.5;

/* irs-4562-inst-2025::sec::line-14::b02: qualified property has a recovery period of 20 years or less, or is water utility property. */
const SPECIAL_ALLOWANCE_MAX_YEARS = 25;
/* ::b02–b03: 100% for property acquired after January 19, 2025; 40% for earlier property or by election. */
export const SPECIAL_ALLOWANCE_FULL = 1;
export const SPECIAL_ALLOWANCE_PHASED_DOWN = 0.4;
/* The first day an asset can have been acquired after January 19, 2025. */
const FULL_ALLOWANCE_FROM = "2025-01-20";

const monthOf = (date: string): number => Number(date.split("-")[1]);

/*
 * irs-4562-inst-2025::sec::section-c::b03: under ADS, residential rental
 * property placed in service after 2017 is 30 years (line 20c), nonresidential
 * real property 40 years (line 20d), and water utility property and railroad
 * gradings 50 years (line 20e). Property with no class life is 12 years (line 20b).
 */
const ADS_FIXED_YEARS: Partial<Record<RecoveryClass, number>> = {
  residential_rental: 30,
  nonresidential_real: 40,
  "25_year": 50,
  "50_year": 50,
};
const NO_CLASS_LIFE_YEARS = 12;

/* The asset is depreciated under ADS (line 20, or line 27 for listed property). */
export const usesAds = (asset: DepreciableAsset) => asset.ads !== undefined;

/*
 * The recovery period the asset is depreciated over: its GDS class, or under
 * ADS the fixed period or the stated ADS period (line 20a column (d), "enter
 * the property's class life", section-c::b04). Undefined while an ADS period waits.
 */
export function recoveryYearsOf(asset: DepreciableAsset): number | undefined {
  if (!usesAds(asset)) return RECOVERY_YEARS[asset.recoveryClass];
  const fixed = ADS_FIXED_YEARS[asset.recoveryClass];
  if (fixed !== undefined) return fixed;
  if (asset.adsRecoveryPeriod === "no_class_life") return NO_CLASS_LIFE_YEARS;
  return asset.adsRecoveryPeriod;
}

/* Why the engine does not figure this asset, or undefined when it does. */
export function assetGap(asset: DepreciableAsset): string | undefined {
  // Listed property (Part V) has its own checks (listed.ts).
  if (asset.listedProperty) return undefined;
  if (!placedIn2025(asset))
    return "An asset in the assets list was not placed in service in 2025; older assets belong in the line 17 amount.";
  if (usesAds(asset) && asset.method !== "SL")
    return "ADS uses the straight line method only (Form 4562 line 20, column (f) prints S/L; irs-4562-inst-2025::sec::section-c::b04).";
  const midMonth = MID_MONTH_CLASSES.includes(asset.recoveryClass);
  if (midMonth !== (asset.convention === "MM"))
    return "The convention does not fit the class: mid-month is for real property and railroad gradings only (Form 4562 column (e)).";
  if (asset.method !== "SL" && STRAIGHT_LINE_CLASSES.includes(asset.recoveryClass))
    return "This class takes the straight line method only (Form 4562 column (f)).";
  if (asset.method === "200DB" && NO_200DB_CLASSES.includes(asset.recoveryClass))
    return "15- and 20-year property takes 150% declining balance or straight line, not 200% (Form 4562 column (f)).";
  return undefined;
}

/* Column (c) before any deduction: the cost times the business or investment use. */
export function businessBasis(asset: DepreciableAsset): number {
  return (asset.cost * (asset.businessUsePercent ?? 100)) / 100;
}

/*
 * The special allowance rate (line 14), or undefined while the answer it needs
 * is missing: an asset placed in service after January 19 needs whether it was
 * acquired after that date.
 */
export function specialAllowanceRate(asset: DepreciableAsset): number | undefined {
  if (asset.electedOutOfSpecialAllowance) return 0;
  /*
   * Qualified property is property "the original use of which begins with the
   * taxpayer or the acquisition of which by the taxpayer meets the requirements
   * of clause (i) of subparagraph (E)" (usc-26-2025::sec::s168::k-2-A-ii): used
   * property qualifies only when the taxpayer had not used it and bought it
   * from an unrelated seller with a cost basis (::k-2-E-i).
   */
  if (asset.usedAcquisition === "not_qualifying") return 0;
  // ::line-14::b09: property required to be depreciated under ADS is not qualified property; elected ADS is.
  if (asset.ads === "required") return 0;
  if (RECOVERY_YEARS[asset.recoveryClass] > SPECIAL_ALLOWANCE_MAX_YEARS) return 0;
  if (asset.placedInService < FULL_ALLOWANCE_FROM) return SPECIAL_ALLOWANCE_PHASED_DOWN;
  if (asset.acquiredAfterJanuary19 === undefined) return undefined;
  if (!asset.acquiredAfterJanuary19 || asset.elected40PercentAllowance)
    return SPECIAL_ALLOWANCE_PHASED_DOWN;
  return SPECIAL_ALLOWANCE_FULL;
}

/* irs-4562-inst-2025::sec::recovery-period-for-most-property::b07: the placed-in-service decimal. */
export function conventionDecimal(convention: DepreciationConvention, placedInService: string) {
  const month = monthOf(placedInService);
  if (convention === "HY") return HALF_YEAR;
  if (convention === "MQ")
    return MID_QUARTER_PLACED_IN_SERVICE[stepsOf(month, MONTHS_PER_QUARTER) - 1] ?? 0;
  return (MONTHS - month + MID_MONTH_OFFSET) / MONTHS;
}

/*
 * ::b06–b07: Step 1 rate (the declining balance factor, or 1.00, over the
 * recovery period; a first year has the whole period left), times the Step 3
 * decimal. In a first year the declining balance rate is always the larger.
 * ADS takes the straight line method over the ADS period (section-c::b04:
 * "use the straight line method over the ADS recovery period and use the
 * applicable convention"). Undefined while an ADS period waits.
 */
export function firstYearRate(asset: DepreciableAsset, years = recoveryYearsOf(asset)) {
  if (years === undefined) return undefined;
  const factor =
    asset.method === "SL" || usesAds(asset) ? 1 : DECLINING_BALANCE_FACTOR[asset.method];
  return (factor / years) * conventionDecimal(asset.convention, asset.placedInService);
}

export interface FederalAssetFigures {
  asset: DepreciableAsset;
  /* Line 6 column (b): the business-use cost. */
  cost: number;
  /* Line 6 column (c). */
  section179: number;
  /* Line 14's share; undefined while the acquisition answer is missing. */
  specialAllowance: number | undefined;
  /* Line 19 column (c): the basis left after section 179 and the special allowance. */
  macrsBasis: number | undefined;
  /* Line 19 column (g)'s share. */
  depreciation: number | undefined;
}

/*
 * irs-4562-inst-2025::sec::line-14::b10 and ::section-b::b08–b09: the special
 * allowance is figured after section 179, and both come off the basis for
 * depreciation.
 */
export function federalAssetFigures(asset: DepreciableAsset): FederalAssetFigures {
  const cost = businessBasis(asset);
  // Never more than the business-use cost (eligibility.ts allows no more), so the basis left is not below 0.
  const section179 = Math.min(asset.section179Elected ?? 0, cost);
  const rate = specialAllowanceRate(asset);
  const specialAllowance = rate === undefined ? undefined : (cost - section179) * rate;
  const macrsBasis =
    specialAllowance === undefined ? undefined : cost - section179 - specialAllowance;
  return {
    asset,
    cost,
    section179,
    specialAllowance,
    macrsBasis,
    depreciation: macrsBasis === undefined ? undefined : firstYearDepreciation(asset, macrsBasis),
  };
}

/*
 * One asset's first-year deduction, the one rounding rule for it: column (c),
 * the basis rounded to the dollar, times the rate, rounded ("Multiply column (c)
 * by the applicable rate", irs-4562-inst-2025::sec::recovery-period-for-most-property::b05).
 * Line 19's rows, their month cells and FTB 3885A's column (f) add these.
 */
export function firstYearDepreciation(
  asset: DepreciableAsset,
  basis: number,
  years = recoveryYearsOf(asset),
): number | undefined {
  const rate = firstYearRate(asset, years);
  return rate === undefined ? undefined : roundDollars(roundDollars(basis) * rate);
}
