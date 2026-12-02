/*
 * Form 4562 Part III Sections B and C: the rows of lines 19a–19j (GDS) and
 * 20a–20e (ADS), each the assets placed in service in 2025 of one
 * classification. Listed property is in Part V instead (section-b::b03).
 */

import type { RecoveryClass } from "../../facts/index.js";
import { roundDollars, sum } from "../../money.js";
import { usesAds, type FederalAssetFigures } from "./assets.js";

/* Lines 19a–19j: one row per class; 19i and 19j have a row for each month placed in service. */
export const LINE_19_ROWS: Record<RecoveryClass, string> = {
  "3_year": "19a",
  "5_year": "19b",
  "7_year": "19c",
  "10_year": "19d",
  "15_year": "19e",
  "20_year": "19f",
  "25_year": "19g",
  "50_year": "19h",
  residential_rental: "19i",
  nonresidential_real: "19j",
};

/*
 * irs-4562-inst-2025::sec::section-c::b03: "Use line 20a for all property
 * depreciated under ADS, except property that does not have a class life,
 * residential rental and nonresidential real property, water utility property,
 * and railroad gradings and tunnel bores. Use line 20b for property that does
 * not have a class life. Use line 20c for residential rental property. Use
 * line 20d for nonresidential real property." Water utility property and
 * railroad gradings go on line 20e.
 *
 * DECISION (2026-11-29, by the author, 4562-1): water utility property on line
 * 20e keeps its half-year or mid-quarter convention. The form prints "MM" in
 * line 20e column (e) (irs-4562-face-2025::sec::face-part-iii), and the
 * instructions say "Under ADS, the applicable conventions are the same as those
 * used under GDS" (irs-4562-inst-2025::sec::section-c::b04), where 25-year
 * property prints no MM on line 19g. The engine follows the instruction: the
 * statute gives the mid-month convention to real property and railroad gradings
 * only (usc-26-2025::sec::s168::d-2).
 */
const ADS_FIXED_ROWS: Partial<Record<RecoveryClass, string>> = {
  residential_rental: "20c",
  nonresidential_real: "20d",
  "25_year": "20e",
  "50_year": "20e",
};

export function rowOf(figures: FederalAssetFigures): string {
  const asset = figures.asset;
  if (!usesAds(asset)) return LINE_19_ROWS[asset.recoveryClass];
  const fixed = ADS_FIXED_ROWS[asset.recoveryClass];
  if (fixed !== undefined) return fixed;
  return asset.adsRecoveryPeriod === "no_class_life" ? "20b" : "20a";
}

export interface Line19Row {
  row: string;
  assets: FederalAssetFigures[];
  /* Column (c), rounded; undefined while an asset waits. */
  basis: number | undefined;
  /* Column (g), rounded. */
  deduction: number | undefined;
}

/* The rows of lines 19a–19j and 20a–20e, in the form's order. */
export function tableRows(assets: FederalAssetFigures[]): Line19Row[] {
  const groups = new Map<string, FederalAssetFigures[]>();
  for (const figures of assets) {
    const row = rowOf(figures);
    groups.set(row, [...(groups.get(row) ?? []), figures]);
  }
  return [...groups.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([row, members]) => {
      const basisWaits = members.some((member) => member.macrsBasis === undefined);
      const deductionWaits = members.some((member) => member.depreciation === undefined);
      return {
        row,
        assets: members,
        basis: basisWaits
          ? undefined
          : roundDollars(sum(...members.map((member) => member.macrsBasis))),
        // Each asset's deduction is already rounded (assets.ts firstYearDepreciation).
        deduction: deductionWaits
          ? undefined
          : sum(...members.map((member) => member.depreciation)),
      };
    });
}

/* Lines 23a and 23b: the section 263A costs in the basis of the Part III assets; blank with none. */
export function section263aBasis(
  assets: FederalAssetFigures[],
  part: "section263aInterest" | "section263aOther",
) {
  const amounts = assets
    .map((figures) => figures.asset[part])
    .filter((amount) => (amount ?? 0) > 0);
  return amounts.length > 0 ? roundDollars(sum(...amounts)) : undefined;
}
