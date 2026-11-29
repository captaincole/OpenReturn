/*
 * Part V, Land Ownership: "Show all changes in land accounts"
 * (irs-t-timber-face-2025::sec::face-part-v::b01). Line 3 adds the land rows
 * (lines 9a-9c) of the Part I acquisitions that name the land account, and
 * line 4 the land rows (lines 7a-7c) of the Part III sales that name it.
 */

import type { TimberLandAccountFactValue } from "../../facts/index.js";
import { roundDollars, roundToPlaces, sum } from "../../money.js";
import { PER_UNIT_PLACES } from "./format.js";

export interface LandLine {
  acres: number;
  basis: number;
  /* Total ÷ acres; undefined with no acres. */
  ratePerAcre?: number;
}

export interface LandLines {
  name: string;
  nameContinued: string[];
  line2: LandLine;
  line3?: LandLine;
  line4?: LandLine;
  line5?: LandLine;
  line6: LandLine;
}

export const LAND_BELOW_ZERO =
  "Part V line 6 is below zero: the sales and other changes take out more acres or basis than the land account holds.";

/* The average rate per acre is in dollars and cents. */
const landLine = (acres: number, basis: number): LandLine => ({
  acres,
  basis,
  ratePerAcre: acres !== 0 ? roundToPlaces(basis / acres, PER_UNIT_PLACES) : undefined,
});

/* The acres and whole-dollar basis of some land rows; undefined with none. */
export interface LandChange {
  acres: number;
  basis: number;
}

export function combineChanges(changes: ReadonlyArray<LandChange>): LandChange | undefined {
  if (changes.length === 0) return undefined;
  return {
    acres: sum(...changes.map((change) => change.acres)),
    basis: sum(...changes.map((change) => change.basis)),
  };
}

/* One land account's Part V, or why it cannot be figured. */
export function landLines(
  value: TimberLandAccountFactValue,
  acquired: LandChange | undefined,
  sold: LandChange | undefined,
): LandLines | string {
  const line2 = landLine(value.beginning.acres, roundDollars(value.beginning.basis));
  const other =
    value.otherChanges === undefined
      ? undefined
      : landLine(value.otherChanges.acres, roundDollars(value.otherChanges.basis));
  // Line 6: "Add lines 2 and 3, subtract line 4 and add or subtract line 5."
  const acres = sum(line2.acres, acquired?.acres, -(sold?.acres ?? 0), other?.acres);
  const basis = sum(line2.basis, acquired?.basis, -(sold?.basis ?? 0), other?.basis);
  if (acres < 0 || basis < 0) return LAND_BELOW_ZERO;
  return {
    name: value.name,
    nameContinued: value.nameContinued ?? [],
    line2,
    line3: acquired === undefined ? undefined : landLine(acquired.acres, acquired.basis),
    line4: sold === undefined ? undefined : landLine(sold.acres, sold.basis),
    line5: other,
    line6: landLine(acres, basis),
  };
}
