/*
 * The arithmetic of Form T (Timber), Rev. December 2013, for 2025: the Part II
 * depletion schedule and the Part IV reforestation limits. Pure functions of
 * stated amounts; the money lines are whole dollars (money.ts).
 */

import { atLeast, roundDollars, sum } from "../../money.js";

/*
 * Part IV line 4a: "The aggregate amount of reforestation expenses which can
 * be claimed on line 4a for any tax year cannot exceed $10,000 ($5,000 if your
 * filing status is married filing separately) for each qualified timber
 * property" (irs-t-timber-inst-2025::sec::line-4a::b01).
 */
export const SECTION_194B_LIMIT = 10_000;
export const SECTION_194B_LIMIT_MARRIED_SEPARATE = 5_000;

/* The stated answers of one Part II account, before the lines are figured. */
export interface DepletionInputs {
  priorQuantity: number;
  priorBasis: number;
  correction?: number;
  growthQuantity?: number;
  premerchantableQuantity?: number;
  premerchantableBasis?: number;
  deferredQuantity?: number;
  deferredBasis?: number;
  /* Line 5: the Part I merchantable timber rows that join the account. */
  acquiredQuantity?: number;
  acquiredBasis?: number;
  additionToCapital?: number;
  cut?: number;
  /* Line 11: the Part III rows from the account plus other disposals. */
  disposed?: number;
  lost?: number;
  fmvDecrease?: number;
}

export interface DepletionLines {
  line2a: number;
  line2b: number;
  line7a: number;
  line7b: number;
  /* Line 8: line 7b ÷ line 7a, unrounded; undefined with no quantity on line 7. */
  line8?: number;
  line10: number;
  line12: number;
  /* Lines 14, 15b and 16b wait while timber is lost with no stated decrease in FMV. */
  line14?: number;
  line15a: number;
  line15b?: number;
  line16a: number;
  line16b?: number;
}

export const DEPLETION_NO_QUANTITY =
  "Part II line 7 has no quantity, so line 8 (line 7b ÷ line 7a) has no rate for the timber cut, sold or lost.";
export const DEPLETION_TOO_MUCH =
  "Part II lines 9, 11 and 13 take out more timber than line 7 holds; check the quantities of the account.";

/*
 * Lines 10, 12 and 14 before the cap: a quantity times line 8. The engine
 * multiplies by the unrounded quotient, so an account cut in full leaves 0 on
 * line 16, column (b) (QUESTIONS.md, question 2).
 */
const basisOf = (line7b: number, line7a: number, quantity: number): number =>
  line7a > 0 ? roundDollars((line7b * quantity) / line7a) : 0;

/*
 * DECISION (2026-11-29, by the author, t-timber-4): line 14 is the decrease in
 * the block's FMV, not more than the block's basis, also when the decrease is
 * smaller than the basis of the timber lost. The face: "Allowable basis of loss
 * plus any excess amount where decrease in FMV (before and after the casualty)
 * exceeds the standard depletion amount, but not the block basis"
 * (irs-t-timber-face-2025::sec::face-part-ii::b02). The instructions, "Line 14,
 * column (b)": "The casualty loss limitation is determined by the decrease in
 * fair market value (FMV) of the Single Identifiable Property (block) before and
 * after the casualty event, not to exceed the basis in the affected block"
 * (irs-t-timber-inst-2025::sec::lines-1-through-6::b01). The engine follows the
 * line's own instruction, which 26 CFR 1.165-7(b)(1) supports (the lesser of
 * the decrease in FMV and the adjusted basis); the face states only the case of
 * a larger decrease.
 *
 * When timber is lost (line 13 > 0) with no stated decrease in FMV, line 14
 * has no amount to take: depletionLines() leaves lines 14, 15b and 16b blank,
 * and the resolver asks for the account's casualtyFmvDecrease (QUESTIONS.md,
 * question 14). The block basis left is line 7b less lines 10 and 12.
 */
export function line14(fmvDecrease: number | undefined, basisLeft: number): number {
  if (fmvDecrease === undefined) return 0;
  return Math.min(roundDollars(fmvDecrease), atLeast(0, basisLeft));
}

/*
 * Timber lost (line 13) with no stated decrease in the block's FMV: line 14
 * waits for it. "The casualty loss limitation is determined by the decrease in
 * fair market value (FMV) of the Single Identifiable Property (block) before
 * and after the casualty event" (irs-t-timber-inst-2025::sec::lines-1-through-6::b01).
 */
export const waitsForFmvDecrease = (inputs: Pick<DepletionInputs, "lost" | "fmvDecrease">) =>
  (inputs.lost ?? 0) > 0 && inputs.fmvDecrease === undefined;

/*
 * DECISION (2026-11-29, by the author, t-timber-2): line 10 is the depletion of
 * the timber cut. The face: "10 Depletion for the current tax year. Multiply
 * line 8 by line 9", line 9 the "Quantity of timber cut during tax year"
 * (irs-t-timber-face-2025::sec::face-part-ii::b01). Pub. 225: of 27,000 units
 * cut and 20,000 sold, "your depletion deduction would have been $1,600 ... and
 * you would have included the balance of $560 ... in the closing inventory"
 * (irs-pub-225-2025::sec::timber-depletion::b03). The engine follows the form's
 * arithmetic: the deduction is the business's stated depletion, which this
 * form does not feed, and Pub. 225 is the farmer's guide.
 */
/* Part II lines 2-16 (the blank form: irs-t-timber-face-2025::sec::face-part-ii::b01, b02). */
export function depletionLines(inputs: DepletionInputs): DepletionLines | string {
  const line2b = roundDollars(inputs.priorBasis);
  // Line 7: "Add lines 2 through 6"; column (b) adds the whole-dollar lines.
  const line7a = sum(
    inputs.priorQuantity,
    inputs.correction,
    inputs.growthQuantity,
    inputs.premerchantableQuantity,
    inputs.deferredQuantity,
    inputs.acquiredQuantity,
  );
  const line7b = sum(
    line2b,
    roundDollars(inputs.premerchantableBasis),
    roundDollars(inputs.deferredBasis),
    roundDollars(inputs.acquiredBasis),
    roundDollars(inputs.additionToCapital),
  );
  const removed = sum(inputs.cut, inputs.disposed, inputs.lost);
  if (removed > 0 && line7a <= 0) return DEPLETION_NO_QUANTITY;
  if (removed > line7a) return DEPLETION_TOO_MUCH;
  // Line 10: "Multiply line 8 by line 9"; line 12: "Multiply line 8 by line 11".
  const line10 = basisOf(line7b, line7a, inputs.cut ?? 0);
  const line12 = basisOf(line7b, line7a, inputs.disposed ?? 0);
  const loss = waitsForFmvDecrease(inputs)
    ? undefined
    : line14(inputs.fmvDecrease, line7b - line10 - line12);
  const line15a = removed;
  const line15b = loss === undefined ? undefined : line10 + line12 + loss;
  return {
    line2a: inputs.priorQuantity,
    line2b,
    line7a,
    line7b,
    line8: line7a > 0 ? line7b / line7a : undefined,
    line10,
    line12,
    line14: loss,
    line15a,
    line15b,
    line16a: line7a - line15a,
    line16b: line15b === undefined ? undefined : line7b - line15b,
  };
}

/* One qualified timber property's reforestation expenses and its elections. */
export interface StandReforestation {
  reforestation: number;
  elects194b: boolean;
  elects194a: boolean;
}

export interface StandSplit {
  /* Line 4a: the part deducted under section 194(b). */
  expensed: number;
  /* Line 4b: the part amortized under section 194(a). */
  amortized: number;
}

/* The section 194(b) limit for one qualified timber property. */
export const section194bLimit = (marriedFilingSeparately: boolean): number =>
  marriedFilingSeparately ? SECTION_194B_LIMIT_MARRIED_SEPARATE : SECTION_194B_LIMIT;

/*
 * DECISION (2026-11-29, by the author, t-timber-3): line 4b holds only the cost
 * of a property that elects to amortize. Line 4b: "Amount to be amortized under
 * IRC 194(a), including remaining reforestation expenditures not expensed under
 * section 194(b)" (irs-t-timber-face-2025::sec::face-part-iv::b01). The
 * instructions: "If you do not elect to deduct reforestation expenses under
 * section 194(b), all reforestation expenses will be capitalized in a deferred
 * timber depletion account" (irs-t-timber-inst-2025::sec::line-4a::b01). Each
 * property states both elections: section 194(a) allows amortization only for a
 * property "with respect to which the taxpayer has made ... an election"
 * (usc-26-2025::sec::s194::a).
 *
 * One property's split of line 3: up to the limit deducted when it elects
 * section 194(b), the rest amortized when it elects section 194(a). A property
 * that elects neither capitalizes its costs, on neither line.
 */
export function standSplit(stand: StandReforestation, limit: number): StandSplit {
  const expensed = stand.elects194b ? Math.min(stand.reforestation, limit) : 0;
  const amortized = stand.elects194a ? stand.reforestation - expensed : 0;
  return { expensed, amortized };
}
