/*
 * Form 8883 arithmetic: line 5d (ADSP for the old target, AGUB for the new
 * target) and the residual method for Part V and Part VI. Pure: it reads
 * amounts, never facts. Each amount keeps its cents; each printed line rounds,
 * and a total rounds once.
 *
 * The allocation is Form 8594's (federal/8594/lines.ts), reused as it is: the
 * Form 8883 instructions give the same seven classes, the same order and the
 * same fair market value cap (irs-8883-inst-2025::sec::part-v::b01, ::b02),
 * the same increase and decrease order (::part-vi::b01, ::b02), and the same
 * rows, Classes VI and VII on one (::line-9::b01).
 */

import type { AssetClassAmounts } from "../../facts/kinds/assetAcquisition.js";
import { ASSET_CLASSES } from "../../facts/kinds/assetAcquisition.js";
import { roundDollars, sum } from "../../money.js";
import {
  originalStatementLines,
  supplementalStatementLines,
  type OriginalStatementLines,
  type SupplementalStatementLines,
} from "../8594/lines.js";

export { FORM_ROWS, reasonRows, type FormRow } from "../8594/lines.js";

/* Percent: the regulations' fractions are written in hundredths ("100 minus the number that is the percentage", cfr-26-2025::sec::s1.338-5::c). */
const WHOLE = 100;

/* Line 12: its two rows; more goes on an attached sheet (the form: "Attach additional sheets if more space is needed"). */
export const REASON_ROWS = 2;

export const DEEMED_PRICE_BELOW_CLASS_I =
  "Line 5d is less than the Class I assets: the allocation first reduces it by them (irs-8883-inst-2025::sec::part-v::b01, step 1), and the instructions give no rule for a remainder below 0.";
export const DECREASE_BELOW_ZERO =
  "The decrease is more than the amounts allocated to Classes II to VII: no class goes below zero, and Class I is not in the decrease order (irs-8883-inst-2025::sec::part-vi::b02).";

export interface DeemedPriceInputs {
  /* Line 5a. */
  stockPrice: number;
  /* Line 5b. */
  costs: number;
  /* Line 5c. */
  liabilities: number;
  /* The recently purchased stock's percent of the target's stock by value. */
  recentlyPurchasedPercent: number;
}

/*
 * The old target's ADSP, the instructions' worksheet (irs-8883-inst-2025::sec::line-5d::b02, ::b03):
 * 1. line 5a; 2. line 1 divided by the recently purchased percent; 3. line 5b;
 * 4. line 2 less line 3, the grossed-up amount realized; 5. line 5c; 6. line 4 plus line 5.
 * Line 2 multiplies by 100 before it divides, so a whole-number percent divides exactly.
 */
export function aggregateDeemedSalesPrice(inputs: DeemedPriceInputs): number {
  const worksheetLine1 = inputs.stockPrice;
  const worksheetLine2 = (worksheetLine1 * WHOLE) / inputs.recentlyPurchasedPercent;
  const worksheetLine3 = inputs.costs;
  const worksheetLine4 = worksheetLine2 - worksheetLine3;
  const worksheetLine5 = inputs.liabilities;
  return worksheetLine4 + worksheetLine5;
}

export interface AgubInputs extends DeemedPriceInputs {
  /* The nonrecently purchased stock's percent of the target's stock by value; 0 when there is none. */
  nonrecentlyPurchasedPercent: number;
  /* The purchaser's basis in that stock. */
  nonrecentlyPurchasedBasis: number;
}

/*
 * The new target's AGUB (irs-8883-inst-2025::sec::line-5d::b01, ::b02): the
 * grossed-up basis in the recently purchased stock, plus the basis in the
 * nonrecently purchased stock, plus line 5c. The grossed-up basis is line 5a
 * times (100 − nonrecent percent) / recent percent, plus the acquisition costs
 * of line 5b (cfr-26-2025::sec::s1.338-5::c, which the instructions cite).
 */
export function adjustedGrossedUpBasis(inputs: AgubInputs): number {
  const grossUp =
    (inputs.stockPrice * (WHOLE - inputs.nonrecentlyPurchasedPercent)) /
    inputs.recentlyPurchasedPercent;
  const grossedUpBasis = grossUp + inputs.costs;
  return grossedUpBasis + inputs.nonrecentlyPurchasedBasis + inputs.liabilities;
}

export interface PartIVLines {
  line5a: number;
  line5b: number;
  line5c: number;
  line5d: number;
}

/* Lines 5a to 5d, each rounded; `deemedPrice` is line 5d with its cents. */
export function partIVLines(inputs: DeemedPriceInputs, deemedPrice: number): PartIVLines {
  return {
    line5a: roundDollars(inputs.stockPrice),
    line5b: roundDollars(inputs.costs),
    line5c: roundDollars(inputs.liabilities),
    line5d: roundDollars(deemedPrice),
  };
}

/*
 * DECISION (2026-11-29, by the author, 8883-1): Part V allocates line 5d by the
 * residual method of the instructions, also when the new target's purchaser
 * holds nonrecently purchased stock without a gain recognition election. Text
 * A, the instructions: "Use the residual method for making the allocation ...
 * 1. Reduce the consideration by the amount of Class I assets. 2. Allocate the
 * remaining consideration to Class II assets, then to Classes III, IV, V, and
 * VI ... 3. Allocate consideration to Class VII assets"
 * (irs-8883-inst-2025::sec::part-v::b01). Text B, the regulations: when that
 * stock has no gain recognition election and the hypothetical purchase price
 * exceeds AGUB, each Class II to VII amount is the allocation of the
 * hypothetical price times "a fraction, the numerator of which is actual AGUB
 * (after reduction by the amount of Class I assets) and the denominator of
 * which is the hypothetical purchase price" (cfr-26-2025::sec::s1.338-6::c-3-iii).
 * The engine follows text A, the form's own instructions, which name no such
 * rule; QUESTIONS.md item 1 holds both texts for a person.
 *
 * Part V, line 9 (irs-8883-inst-2025::sec::line-9::b01): each class's fair
 * market value and its allocation of line 5d. Undefined when line 5d does not
 * cover Class I.
 */
export function partVLines(
  deemedPrice: number,
  fairMarketValues: AssetClassAmounts,
): OriginalStatementLines | undefined {
  return originalStatementLines(deemedPrice, fairMarketValues);
}

/*
 * Part VI, line 11 (irs-8883-inst-2025::sec::part-vi::b01, ::b02): the
 * allocation as previously reported, its increase or (decrease), and the
 * redetermined allocation. The change is the redetermined line 5d less the
 * allocation previously reported (QUESTIONS.md item 3). Undefined when a
 * decrease does not fit.
 */
export function partVILines(
  redeterminedPrice: number,
  previouslyReported: AssetClassAmounts,
  fairMarketValues: AssetClassAmounts,
): SupplementalStatementLines | undefined {
  const reported = sum(...ASSET_CLASSES.map((each) => previouslyReported[each]));
  const change = redeterminedPrice - reported;
  return supplementalStatementLines(change, previouslyReported, fairMarketValues);
}
