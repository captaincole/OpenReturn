/*
 * Form 4562 Part V, Section A: listed property (lines 25–29). One figure per
 * listed asset: placed in service in 2025, or earlier (Part V takes listed
 * property "regardless of the tax year the property was placed in service",
 * irs-4562-inst-2025::sec::part-v::b01). Amounts keep their cents until the
 * form's lines round them, as on line 19.
 */

import type { DepreciableAsset, ScopedAsset } from "../../facts/index.js";
import { atLeast, roundDollars } from "../../money.js";
import {
  businessBasis,
  firstYearDepreciation,
  METHOD_TEXT,
  placedIn2025,
  RECOVERY_YEARS,
  recoveryYearsOf,
  specialAllowanceRate,
  usesAds,
} from "./assets.js";
import { tableRate } from "./macrsTables.js";
import { HEAVY_SUV_SECTION_179_LIMIT, vehicleLimitIn2025 } from "./vehicleLimits.js";

/* irs-4562-inst-2025::sec::lines-26-and-27::b01: line 26 is more than 50% qualified business use. */
const QUALIFIED_USE_THRESHOLD = 50;
const FULL_USE = 100;
/* ::b07: "The ADS recovery period is 5 years for automobiles and computers." */
const AUTOMOBILE_ADS_YEARS = 5;
const TAX_YEAR = 2025;

const LIMITED_TYPES = ["passenger_automobile", "truck_or_van"];
const VEHICLE_TYPES = ["passenger_automobile", "truck_or_van", "heavy_suv", "other_vehicle"];

export const isVehicle = (asset: DepreciableAsset) =>
  VEHICLE_TYPES.includes(asset.listedPropertyType ?? "");

export interface ListedFigures {
  asset: DepreciableAsset;
  /* Line 26 (more than 50% qualified business use) or line 27. */
  line: "26" | "27";
  /* Column (c), in percent. */
  usePercent: number;
  /* Column (d): the cost or other basis. */
  cost: number;
  /* Column (e): the basis for depreciation, rounded; undefined while an answer waits. */
  basis: number | undefined;
  /* Column (f), in years. */
  years: number | undefined;
  /* Column (g): "200 DB/HY" on line 26; the convention after the printed "S/L –" on line 27. */
  methodConvention: string;
  /* This asset's share of line 25, cents kept, after the automobile limit. */
  specialAllowance: number | undefined;
  /* Column (h), rounded, after the automobile limit. */
  depreciation: number | undefined;
  /* Column (i): the elected section 179 cost (line 26, 2025 property only). */
  section179: number;
  /* An answer this row needs is missing. */
  waits: boolean;
  /* Why the engine does not figure this row. */
  gap?: string;
  /* A vehicle deducted on another form, not depreciated here: only columns (a) to (c) print (partV.ts). */
  columnsAToCOnly?: boolean;
}

const qualifiedUse = (asset: DepreciableAsset) =>
  (asset.businessUsePercent ?? FULL_USE) - (asset.investmentUsePercent ?? 0);

/* Listed property used more than 50% in a qualified business use (line 26); used 50% or less, it takes ADS (line 27). */
export const qualifiedUseOver50 = (asset: DepreciableAsset) =>
  qualifiedUse(asset) > QUALIFIED_USE_THRESHOLD;
const yearOf = (date: string) => Number(date.split("-")[0]);
const monthOf = (date: string) => Number(date.split("-")[1]);

/* Line 27 is straight line over the ADS period (::b07); an automobile's is 5 years. */
function adsYears(asset: DepreciableAsset): number | undefined {
  const stated = recoveryYearsOf({ ...asset, ads: asset.ads ?? "required" });
  if (stated !== undefined) return stated;
  return LIMITED_TYPES.includes(asset.listedPropertyType ?? "") ? AUTOMOBILE_ADS_YEARS : undefined;
}

/* The limit for this automobile in 2025, times column (c); undefined when no limit applies. */
function automobileLimit(asset: DepreciableAsset, specialAllowance: number) {
  if (!LIMITED_TYPES.includes(asset.listedPropertyType ?? "")) return { limit: undefined };
  const base = vehicleLimitIn2025(
    yearOf(asset.placedInService),
    asset.listedPropertyType === "truck_or_van",
    specialAllowance > 0,
  );
  if (base === undefined)
    return {
      limit: undefined,
      gap: "A passenger automobile placed in service before 2004 has no limit table in the 2025 instructions (Tables 1–4).",
    };
  return { limit: (base * (asset.businessUsePercent ?? FULL_USE)) / FULL_USE };
}

/* Why a row cannot be figured from its own answers; undefined when it can. */
function rowGap(asset: DepreciableAsset, over50: boolean): string | undefined {
  const elected = asset.section179Elected ?? 0;
  if (asset.convention === "MM")
    return "Listed property uses the half-year or mid-quarter convention (column (g)); mid-month is for real property.";
  if (!over50 && elected > 0 && placedIn2025(asset))
    return "Listed property used 50% or less in a qualified business use does not qualify for the section 179 expense deduction (irs-4562-inst-2025::sec::section-a-2::b01).";
  if (asset.listedPropertyType === "heavy_suv" && elected > HEAVY_SUV_SECTION_179_LIMIT)
    return "The section 179 cost elected for an SUV over 6,000 pounds is more than $31,300 (irs-4562-inst-2025::sec::then-the-3::b01).";
  if (!over50 && !placedIn2025(asset) && asset.qualifiedUseOver50InEarlierYear)
    return "Listed property used more than 50% in an earlier year and 50% or less in 2025 recaptures its excess depreciation on Form 4797 (irs-4562-inst-2025::sec::lines-26-and-27::b03), which the engine does not carry.";
  return undefined;
}

interface RawRow {
  basis: number | undefined;
  years: number | undefined;
  specialAllowance: number | undefined;
  depreciation: number | undefined;
  section179: number;
  waits: boolean;
  gap?: string;
}

/*
 * Column (h) of an asset placed in service and gone in 2025: "No depreciation
 * deduction is allowed for property placed in service and disposed of during the
 * same taxable year" (cfr-26-2025::sec::s1.168(d)-1::b-3-ii), as on line 19 (assets.ts).
 */
const leftInFirstYear = (asset: ScopedAsset) => asset.sameYearExit !== undefined;

/* A 2025 asset: section 179, credit basis reduction, special allowance, then MACRS on what is left (::section-a-2::b01, ::section-b::b08). */
function firstYearRow(asset: ScopedAsset, over50: boolean): RawRow {
  const business = businessBasis(asset);
  if (!over50) {
    const credits = Math.min(asset.creditBasisReduction ?? 0, business);
    const basis = business - credits;
    const years = adsYears(asset);
    const ads = { ...asset, ads: asset.ads ?? "required", method: "SL" } as const;
    const depreciation = leftInFirstYear(asset) ? 0 : firstYearDepreciation(ads, basis, years);
    return {
      basis: roundDollars(basis),
      years,
      specialAllowance: 0,
      depreciation,
      section179: 0,
      waits: depreciation === undefined,
    };
  }
  const section179 = asset.section179Elected ?? 0;
  const credits = Math.min(asset.creditBasisReduction ?? 0, atLeast(0, business - section179));
  const depreciableBasis = atLeast(0, business - section179 - credits);
  const rate = specialAllowanceRate(asset);
  if (rate === undefined)
    return { ...EMPTY_ROW, years: recoveryYearsOf(asset), section179, waits: true };
  const specialAllowance = depreciableBasis * rate;
  const basis = depreciableBasis - specialAllowance;
  const depreciation = leftInFirstYear(asset) ? 0 : firstYearDepreciation(asset, basis);
  return {
    basis: roundDollars(basis),
    years: recoveryYearsOf(asset),
    specialAllowance,
    depreciation,
    section179,
    waits: depreciation === undefined,
  };
}

const EMPTY_ROW: RawRow = {
  basis: undefined,
  years: undefined,
  specialAllowance: undefined,
  depreciation: undefined,
  section179: 0,
  waits: false,
};

/* The answers an asset of an earlier year needs: what it took before 2025. */
function earlierYearWaits(asset: DepreciableAsset, over50: boolean): boolean {
  if (asset.priorDepreciation === undefined) return true;
  if (over50) return asset.priorSpecialAllowance === undefined;
  return asset.qualifiedUseOver50InEarlierYear === undefined;
}

/*
 * An asset of an earlier year: column (e) is column (d) times column (c), less
 * the section 179 deduction and special allowance it took (::b06); column (h)
 * is column (e) times the table rate of its recovery year, and never more than
 * the unrecovered basis; after the recovery period, the unrecovered basis (::b08).
 *
 * DECISION (2026-11-29, by the author, 4562-2): a later recovery year reads the
 * Publication 946 percentage tables; a 2025 asset keeps the rate of line 19.
 * Pub. 946: "Once you start using the percentage tables for any item of
 * property, you must generally continue to use them for the entire recovery
 * period" (irs-pub-946-2025::sec::rules-covering-the-use-of-the-tables::b01).
 * The 4562 instructions: line 26 column (h) follows "the instructions for line
 * 19, column (g)" (irs-4562-inst-2025::sec::lines-26-and-27::b08), whose first-year
 * rate the engine figures from the method and convention (assets.ts). The
 * engine treats an older asset as one depreciated by the tables from its first
 * year, and keeps one first-year rule for lines 19, 20, 26 and 27.
 */
function laterYearRow(asset: DepreciableAsset, over50: boolean): RawRow {
  if (earlierYearWaits(asset, over50)) return { ...EMPTY_ROW, waits: true };
  const ads = !over50 || usesAds(asset);
  const years = ads ? adsYears(asset) : RECOVERY_YEARS[asset.recoveryClass];
  if (years === undefined) return { ...EMPTY_ROW, waits: true };
  const basis = roundDollars(
    businessBasis(asset) - (asset.section179Elected ?? 0) - (asset.priorSpecialAllowance ?? 0),
  );
  const unrecovered = atLeast(0, basis - (asset.priorDepreciation ?? 0));
  const recoveryYear = TAX_YEAR - yearOf(asset.placedInService) + 1;
  const method = ads ? "SL" : asset.method;
  const rate = tableRate(
    method,
    asset.convention,
    monthOf(asset.placedInService),
    years,
    recoveryYear,
  );
  if (rate.kind === "not_copied")
    return {
      ...EMPTY_ROW,
      gap: `The engine copies Publication 946 Tables A-1 to A-5 (200% DB, 3- to 10-year) and A-8 to A-12 (straight line, 3, 5, 6 and 7 years) only; this asset is ${METHOD_TEXT[method]} over ${years} years.`,
    };
  const depreciation =
    rate.kind === "after_recovery"
      ? roundDollars(unrecovered)
      : Math.min(roundDollars(basis * rate.rate), roundDollars(unrecovered));
  return { basis, years, specialAllowance: 0, depreciation, section179: 0, waits: false };
}

/* The automobile limit on the total of columns (h) and (i) and the line 25 share (::b09): 179 first, then the allowance. */
function limited(asset: DepreciableAsset, row: RawRow): RawRow {
  if (row.waits || row.gap) return row;
  const { limit, gap } = automobileLimit(asset, row.specialAllowance ?? 0);
  if (gap) return { ...row, gap };
  if (limit === undefined) return row;
  if (row.section179 > limit)
    return {
      ...row,
      gap: "The section 179 cost elected for this automobile is more than its 2025 limit (irs-4562-inst-2025::sec::lines-26-and-27::b09).",
    };
  const specialAllowance = Math.min(row.specialAllowance ?? 0, limit - row.section179);
  const room = atLeast(0, limit - row.section179 - specialAllowance);
  const depreciation = Math.min(row.depreciation ?? 0, roundDollars(room));
  return { ...row, specialAllowance, depreciation };
}

/* One listed asset's Part V row. */
export function listedFigures(asset: ScopedAsset): ListedFigures {
  const over50 = qualifiedUseOver50(asset);
  const gap = rowGap(asset, over50);
  const raw = placedIn2025(asset) ? firstYearRow(asset, over50) : laterYearRow(asset, over50);
  const row = limited(asset, gap ? { ...raw, gap } : raw);
  const waits = row.waits || asset.listedPropertyType === undefined;
  return {
    asset,
    line: over50 ? "26" : "27",
    usePercent: asset.businessUsePercent ?? FULL_USE,
    cost: roundDollars(asset.cost),
    basis: row.basis,
    years: row.years,
    methodConvention: over50
      ? `${METHOD_TEXT[usesAds(asset) ? "SL" : asset.method]}/${asset.convention}`
      : asset.convention,
    specialAllowance: row.specialAllowance,
    depreciation: row.depreciation,
    section179: placedIn2025(asset) && over50 ? row.section179 : 0,
    waits,
    gap: row.gap,
  };
}
