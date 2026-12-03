/*
 * Form 8873 (Rev. December 2010) arithmetic, from the form face
 * (irs-8873-face-2025) and the Instructions for Form 8873 (Rev. September 2017,
 * irs-8873-inst-2025). Every stated amount is rounded to whole dollars first,
 * and each line works on the rounded lines above it (AGENTS.md, whole-dollar
 * rounding). The decimals of lines 28 and 46 are kept as thousandths.
 */

import type {
  EtiCostOfGoodsSold,
  EtiMarginalCosting,
  ForeignTradingReceipts,
} from "../../facts/kinds/extraterritorialIncome.js";
import { roundDollars, roundToPlaces, sum, sumOrBlank } from "../../money.js";

/* Lines 34 and 40: "Multiply line 22 by 1.2% (.012)" (face-part-iii::b02, face-part-iv::b01). */
export const RECEIPTS_METHOD_RATE = 0.012;
/* Lines 31 and 38: "Multiply ... by 15% (.15)" (face-part-iii::b02, face-part-iv::b01). */
export const FOREIGN_TRADE_INCOME_RATE = 0.15;
/* Lines 35 and 44: "Multiply ... by 30% (.30)" (face-part-iii::b02, face-part-iv::b01). */
export const FOREIGN_SALE_AND_LEASING_RATE = 0.3;
/* Line 41: "Multiply line 38 by 2.0" (face-part-iv::b01). */
export const RECEIPTS_METHOD_CAP_FACTOR = 2;
/* Lines 28 and 46: "Carry the result to at least three decimal places" (DECISIONS.md 8873-1). */
export const RATIO_PLACES = 3;
const THOUSANDTHS = 10 ** RATIO_PLACES;

/* Lines 17a–17h of one column. */
export interface CostLines {
  line17a?: number;
  line17b?: number;
  line17c?: number;
  line17d?: number;
  line17e?: number;
  line17f?: number;
  line17g?: number;
  line17h?: number;
}

export interface PartIILines {
  line6?: number;
  line7?: number;
  /* Line 8: "Enter the same amount in both columns". */
  line8?: number;
  line9?: number;
  line10?: number;
  /* Line 11: "Enter the same amount in both columns". */
  line11?: number;
  line12?: number;
  line13?: number;
  line14?: number;
  line15: number;
  /* Column (b) lines: blank when the form states no foreign sale and leasing income. */
  line16?: number;
  costA: CostLines;
  costB: CostLines;
  line18a: number;
  line18b?: number;
  line19a?: number;
  line19b?: number;
  line20: number;
  /* Blank when line 20 is 0 or less: "stop here". */
  line21?: number;
}

export interface PartIIAmounts {
  receipts: ForeignTradingReceipts;
  costA?: EtiCostOfGoodsSold;
  costB?: EtiCostOfGoodsSold;
  otherA?: number;
  otherB?: number;
}

/* Lines 17a–17h (line-17::b01; face-part-ii::b02): 17f adds 17a–17e, 17h is 17f less 17g. */
export function costLines(cost: EtiCostOfGoodsSold | undefined): CostLines {
  const line17a = roundDollars(cost?.inventoryAtBeginning);
  const line17b = roundDollars(cost?.purchases);
  const line17c = roundDollars(cost?.costOfLabor);
  const line17d = roundDollars(cost?.section263aCosts);
  const line17e = roundDollars(cost?.otherCosts);
  const line17f = sumOrBlank(line17a, line17b, line17c, line17d, line17e);
  const line17g = roundDollars(cost?.inventoryAtEnd);
  const anyCost = line17f !== undefined || line17g !== undefined;
  const line17h = anyCost ? sum(line17f) - sum(line17g) : undefined;
  return { line17a, line17b, line17c, line17d, line17e, line17f, line17g, line17h };
}

/*
 * DECISION (2026-11-29, by the author, 8873-2): the $5 million exception says
 * "The foreign economic process requirements do not apply to taxpayers whose
 * foreign trading gross receipts for the tax year are $5 million or less"
 * (irs-8873-inst-2025::sec::foreign-economic::b03), and line 14, column (b)
 * takes "only the sum of those portions of the amounts on lines 6, 9, 12, and
 * 13, column (a), that are attributable to foreign economic processes"
 * (lines-6-through-14::b01). The engine follows the line 14 text: line 14 is
 * the stated amount, also under the exception, never a copy of lines 6, 9, 12
 * and 13. Reason: the exception decides which receipts qualify, and line 14's
 * own instruction decides what the line holds.
 *
 * Lines 6–14 rounded; line 15 adds column (a) lines 6, 8, 9, 11, 12, 13; line 16 adds column (b) lines 7, 8, 10, 11, 14.
 */
export function receiptLines(receipts: ForeignTradingReceipts) {
  const line6 = roundDollars(receipts.sale);
  const line7 = roundDollars(receipts.saleOfFormerlyLeased);
  const line8 = roundDollars(receipts.leaseOrRental);
  const line9 = roundDollars(receipts.saleServices);
  const line10 = roundDollars(receipts.saleServicesOfFormerlyLeased);
  const line11 = roundDollars(receipts.leaseServices);
  const line12 = roundDollars(receipts.engineeringOrArchitectural);
  const line13 = roundDollars(receipts.managerial);
  const line14 = roundDollars(receipts.foreignEconomicProcesses);
  const line15 = sum(line6, line8, line9, line11, line12, line13);
  const line16 = sumOrBlank(line7, line8, line10, line11, line14);
  return { line6, line7, line8, line9, line10, line11, line12, line13, line14, line15, line16 };
}

/*
 * Part II (face-part-ii::b01, b02). Line 18: column (a) is line 15 less 17h,
 * column (b) line 16 less 17h. Line 20 is 18 less 19 in column (a); "If -0- or
 * less, stop here. You do not qualify for the exclusion", so line 21 is blank
 * then. Column (b) is filled only when line 16 has an amount.
 */
export function partIILines(amounts: PartIIAmounts): PartIILines {
  const receipts = receiptLines(amounts.receipts);
  const costA = costLines(amounts.costA);
  const hasColumnB = receipts.line16 !== undefined;
  const costB = hasColumnB ? costLines(amounts.costB) : {};
  const line18a = receipts.line15 - sum(costA.line17h);
  const line18b = hasColumnB ? sum(receipts.line16) - sum(costB.line17h) : undefined;
  const line19a = roundDollars(amounts.otherA);
  const line19b = hasColumnB ? roundDollars(amounts.otherB) : undefined;
  const line20 = line18a - sum(line19a);
  const line21 = line18b !== undefined && line20 > 0 ? line18b - sum(line19b) : undefined;
  return { ...receipts, costA, costB, line18a, line18b, line19a, line19b, line20, line21 };
}

/*
 * DECISION (2026-11-29, by the author, 8873-1): lines 28 and 46 say "Carry the
 * result to at least three decimal places" (irs-8873-face-2025::sec::face-part-iii::b01,
 * face-part-iv::b01), and lines 29 and 48 multiply by those lines (the same
 * blocks). The engine keeps exactly 3 places, rounded to the nearest, and
 * multiplies by the printed value. Reason: one rule for every decimal, as rows
 * A1, A28 and A36 of docs/rule-decisions.md decide.
 *
 * A ratio carried to 3 places, in thousandths (412 is .412); 0 for a zero denominator.
 */
export function thousandthsOf(numerator: number, denominator: number): number {
  return denominator === 0 ? 0 : roundToPlaces((numerator / denominator) * THOUSANDTHS, 0);
}

/* An amount times a ratio in thousandths, in whole dollars. */
export function timesThousandths(amount: number, thousandths: number): number {
  return roundDollars((amount * thousandths) / THOUSANDTHS);
}

/* The printed decimal: 412 thousandths is "0.412". */
export function ratioText(thousandths: number): string {
  const fraction = thousandths % THOUSANDTHS;
  const whole = (thousandths - fraction) / THOUSANDTHS;
  return `${whole}.${String(fraction).padStart(RATIO_PLACES, "0")}`;
}

export interface PartIIILines {
  line22: number;
  line23a: number;
  line23b: number;
  line23c: number;
  line24: number;
  line25: number;
  line26a: number;
  line26b: number;
  line26c: number;
  line27: number;
  /* Lines 28–36 are blank when line 27 is 0 or less: "stop here ... Go to line 37". Line 28 in thousandths. */
  line28?: number;
  line29?: number;
  line30?: number;
  line31?: number;
  line32?: number;
  line33?: number;
  line34?: number;
  line35?: number;
  line36?: number;
}

/* Lines 28–36, after a line 27 above 0 (face-part-iii::b01, b02). */
function marginalMethods(
  line22: number,
  line24: number,
  line25: number,
  line27: number,
  line20: number,
) {
  const line28 = thousandthsOf(line27, line25);
  const line29 = timesThousandths(line22, line28);
  const line30 = Math.min(line24, line29);
  const line31 = roundDollars(line30 * FOREIGN_TRADE_INCOME_RATE);
  const line32 = line20;
  const line33 = Math.min(line31, line32);
  const line34 = roundDollars(line22 * RECEIPTS_METHOD_RATE);
  const line35 = roundDollars(line30 * FOREIGN_SALE_AND_LEASING_RATE);
  const line36 = Math.min(line32, line34, line35);
  return { line28, line29, line30, line31, line32, line33, line34, line35, line36 };
}

/*
 * Part III, marginal costing (part-iii-marginal-costing::b01): "Complete this
 * section to see if you will benefit by using marginal costing." Line 22 is
 * line 15; line 32 is line 20.
 */
export function partIIILines(part2: PartIILines, marginal: EtiMarginalCosting): PartIIILines {
  const line22 = part2.line15;
  const line23a = roundDollars(marginal.directMaterial);
  const line23b = roundDollars(marginal.directLabor);
  const line23c = line23a + line23b;
  const line24 = line22 - line23c;
  const line25 = roundDollars(marginal.worldwideGrossReceipts);
  const line26a = roundDollars(marginal.worldwideCostOfGoodsSold);
  const line26b = roundDollars(marginal.worldwideOtherExpenses);
  const line26c = line26a + line26b;
  const line27 = line25 - line26c;
  const base = {
    line22,
    line23a,
    line23b,
    line23c,
    line24,
    line25,
    line26a,
    line26b,
    line26c,
    line27,
  };
  return line27 > 0
    ? { ...base, ...marginalMethods(line22, line24, line25, line27, part2.line20) }
    : base;
}
