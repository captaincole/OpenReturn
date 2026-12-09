/*
 * The arithmetic of Form 8933 Part III, as pure functions on stated amounts.
 * Each rule cites the line it applies (irs-8933-face-2025::sec::face-part-iii::b01
 * to face-part-iii-2::b03). The instructions print no example with numbers
 * (QUESTIONS.md).
 */

import type { CarbonOxideTonnage } from "../../facts/index.js";
import { roundDollars, roundToPlaces, sum, sumOrBlank } from "../../money.js";
import { RATIO_PLACES } from "./cells.js";

/* Lines 1i, 2i and 3k: "If you answered 'Yes' to Part I, line 33, multiply ... by 5.0". */
export const INCREASED_CREDIT_MULTIPLIER = 5;
/* Line 5c: "Multiply line 4 by 15% (0.15)". */
export const BOND_REDUCTION_CAP = 0.15;
/* Line 3h keeps the tons to this many decimals (line 3g has two). */
export const DISPLACED_TON_PLACES = 3;
/* Line 7: "Provide basic information for the three largest elections (in dollars) on lines 7a, 7b, and 7c". */
export const LARGEST_ELECTIONS = 3;

export interface PathLines {
  a: number;
  b: number;
  c: number;
  d: number;
  /* Undefined: the taxpayer allows no one else the credit of this path. */
  e: number | undefined;
  f: number;
  rate: number;
  /* The product of lines f and g (1h, 2h) or of h and i (3j). */
  credit: number;
  /* Line 1i, 2i or 3k. */
  increased: number;
}

/*
 * Lines 1a to 1i (or 2a to 2i): "d Add lines 1b and 1c", "f Subtract line 1e
 * from line 1d", "h Multiply line 1f by line 1g", "i ... multiply the amount
 * on line 1h by 5.0. Otherwise, enter the amount from line 1h".
 */
export function storagePathLines(
  tons: CarbonOxideTonnage,
  tonsAllowedToOthers: number | undefined,
  rate: number,
  increased: boolean,
): PathLines {
  const total = sum(tons.byYou, tons.byAnother);
  const net = Math.max(0, total - (tonsAllowedToOthers ?? 0));
  const credit = roundDollars(net * rate);
  return {
    a: tons.measured,
    b: tons.byYou,
    c: tons.byAnother,
    d: total,
    e: tonsAllowedToOthers,
    f: net,
    rate,
    credit,
    increased: increased ? credit * INCREASED_CREDIT_MULTIPLIER : credit,
  };
}

/* Line 3g: "The displacement factor (DF) is limited to the range between zero (0.00) and one (1.00) rounded to the nearest one hundredth" (irs-8933-inst-2025::sec::line-3g::b01). */
export const DISPLACEMENT_FACTOR_PLACES = 2;
export const limitedDisplacementFactor = (factor: number) =>
  roundToPlaces(Math.min(1, Math.max(0, factor)), DISPLACEMENT_FACTOR_PLACES);

export interface UtilizationLines extends PathLines {
  /* Line 3g. */
  displacementFactor: number;
  /* Line 3h: "Multiply line 3f by line 3g". */
  displacedTons: number;
}

/*
 * Lines 3a to 3k: as line 1, with the displacement factor between: "h
 * Multiply line 3f by line 3g", "j Multiply line 3h by line 3i" (the DF
 * adjusted tons times the rate, irs-8933-inst-2025::sec::line-3j::b01).
 */
export function utilizationLines(
  tons: CarbonOxideTonnage,
  tonsAllowedToOthers: number | undefined,
  displacementFactor: number,
  rate: number,
  increased: boolean,
  capturedCap?: number,
): UtilizationLines {
  const base = storagePathLines(tons, tonsAllowedToOthers, rate, increased);
  const factor = limitedDisplacementFactor(displacementFactor);
  const rawDisplaced = roundToPlaces(base.f * factor, DISPLACED_TON_PLACES);
  const displacedTons =
    capturedCap !== undefined
      ? Math.min(rawDisplaced, roundToPlaces(capturedCap, DISPLACED_TON_PLACES))
      : rawDisplaced;
  const credit = roundDollars(displacedTons * rate);
  return {
    ...base,
    displacementFactor: factor,
    displacedTons,
    credit,
    increased: increased ? credit * INCREASED_CREDIT_MULTIPLIER : credit,
  };
}

export interface BondReduction {
  ratio: number;
  line5b: number;
  line5c: number;
  line5d: number;
}

/*
 * Lines 5a to 5d: the credit "is reduced by an amount that is the product of
 * the credit amount otherwise determined for the tax year and the lesser of
 * 15% or a fraction" (irs-8933-inst-2025::sec::credit-reduced-for-tax-exempt-bond::b01).
 * Line 5a prints the fraction to four places, and line 5b multiplies by it.
 */
export function bondReduction(
  line4: number,
  bondProceeds: number,
  capitalAccountAdditions: number,
): BondReduction {
  const ratio =
    capitalAccountAdditions > 0
      ? roundToPlaces(bondProceeds / capitalAccountAdditions, RATIO_PLACES)
      : 0;
  const line5b = roundDollars(line4 * ratio);
  const line5c = roundDollars(line4 * BOND_REDUCTION_CAP);
  return { ratio, line5b, line5c, line5d: Math.min(line5b, line5c) };
}

/* Line 4: "Credit before reduction. Add lines 1i, 2i, and 3k". */
export const creditBeforeReduction = (...increased: Array<number | undefined>) =>
  sumOrBlank(...increased);

export interface ElectionRow {
  ein: string;
  tons: number;
  rate: number;
  /* Column (iv): "Multiply column (ii) by column (iii)". */
  credit: number;
}

export interface ElectedCreditLines {
  rows: ElectionRow[];
  line7d: number;
  /* "Subtract line 7d from the total credit reported to you on Schedule E (Form 8933), Part II, line 6" (line-7e::b01). */
  line7e: number;
  line7f: number;
}

/* Lines 7a to 7f: the three largest elections by credit, the rest on line 7e. */
export function electedCreditLines(elections: ElectionRow[]): ElectedCreditLines {
  const ordered = [...elections].sort((first, second) => second.credit - first.credit);
  const rows = ordered.slice(0, LARGEST_ELECTIONS);
  const line7d = sum(...rows.map((row) => row.credit));
  const total = sum(...ordered.map((row) => row.credit));
  return { rows, line7d, line7e: total - line7d, line7f: total };
}

/* One election's credit: tons times the rate, in whole dollars (Schedule E Part II line 6). */
export const electionCredit = (tons: number, rate: number) => roundDollars(tons * rate);
