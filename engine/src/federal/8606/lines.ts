/*
 * Form 8606 Parts I and II for one person: pure arithmetic from the person's
 * answers (IraHolder) and line 1. The bindings read these figures, and Form
 * 1040 line 4b adds them for a joint return with two Forms 8606, because the
 * engine evaluates only the first copy.
 */

import { atLeast, roundDollars, roundToPlaces, sum } from "../../money.js";
import type { IraHolder } from "./filingInfo.js";

/* Line 10: "rounded to at least 3 places"; TaxCalcBench's key uses 5. */
export const RATIO_PLACES = 5;
export const RATIO_SCALE = 10 ** RATIO_PLACES;

type Amount = number | undefined;

/* The 2025 Line 15c Worksheet (irs-8606-inst-2025::sec::2025-line-15c-worksheet-2::b01–b03). */
export interface Line15cWorksheet {
  line3a: number;
  line3b: number;
  line3c: number;
  line3d: number;
  line3e: number;
  line4: number;
  line5: number;
  /* The basis adjustment for the next Form 8606 with distributions: blank unless line 3d is more than line 3e. */
  line6?: number;
}

export interface PartIFigures {
  line1: Amount;
  line2: number;
  line3: Amount;
  line4: Amount;
  line5: Amount;
  line6: Amount;
  line7: Amount;
  line8: Amount;
  line9: Amount;
  /* Line 10 times RATIO_SCALE: a whole number from 0 to RATIO_SCALE. */
  scaledRatio: Amount;
  line11: Amount;
  line12: Amount;
  line13: Amount;
  line14: Amount;
  line15a: Amount;
  line15b: Amount;
  line15c: Amount;
  worksheet?: Line15cWorksheet;
}

export interface PartIIFigures {
  line16: Amount;
  line17: Amount;
  line18: Amount;
}

/* The two lines combined, or undefined while either waits. */
const both = (
  first: Amount,
  second: Amount,
  combine: (left: number, right: number) => number,
): Amount => (first === undefined || second === undefined ? undefined : combine(first, second));

export function convertedOf(holder: IraHolder): number {
  return holder.ira?.convertedToRoth ?? 0;
}

/* The question after line 3: a distribution or a Roth conversion means lines 4–13. */
export function distributedOrConverted(holder: IraHolder): boolean {
  return holder.partI && (holder.line7 > 0 || convertedOf(holder) > 0);
}

/*
 * Line 6: the December 31 value plus outstanding rollovers, less the 2025
 * repayments of 2025 distributions treated as rollovers; "If the result is zero
 * or less, enter -0-" (irs-8606-inst-2025::sec::repayments-in-2025-of-certain-2025-retirement::b01:
 * $50,000 − $10,000 = $40,000).
 */
export function line6Of(yearEndValue: number, repaymentsIn2025: number): number {
  return roundDollars(atLeast(0, yearEndValue - repaymentsIn2025));
}

/* Line 10 times RATIO_SCALE: line 5 / line 9, at most 1 (the form: "If the result is 1.000 or more, enter 1.000"). */
export function scaledRatioOf(line5: Amount, line9: Amount): Amount {
  if (line5 === undefined || line9 === undefined || line9 <= 0) return undefined;
  // Rounded once (roundToPlaces), not to cents of the scaled ratio first.
  return Math.min(RATIO_SCALE, roundToPlaces((line5 / line9) * RATIO_SCALE, 0));
}

const timesRatio = (amount: Amount, scaled: Amount): Amount =>
  both(amount, scaled, (value, ratio) => roundDollars((value * ratio) / RATIO_SCALE));

/*
 * Line 15b: "If you have no qualified disaster distributions in 2025 from a
 * traditional IRA, enter -0- ... multiply the amount on line 15a by a fraction.
 * The numerator of the fraction is your total qualified disaster distributions,
 * and the denominator is the amount from Form 8606, line 7"
 * (irs-8606-inst-2025::sec::line-15b::b01–b02; the example: 30,000 × 22,000/33,000 = 20,000).
 * Without qualified disaster distributions the engine leaves it blank (QUESTIONS.md 1).
 */
export function line15bOf(line15a: Amount, line7: Amount, qualified: number | undefined): Amount {
  if (qualified === undefined || line15a === undefined || line7 === undefined) return undefined;
  if (line7 <= 0) return 0;
  return roundDollars((line15a * Math.min(qualified, line7)) / line7);
}

/*
 * The 2025 Line 15c Worksheet, for repaid qualified birth or adoption,
 * emergency personal expense, domestic abuse and terminal illness
 * distributions: line 3b is line 3a over line 7, line 3c is line 15a times
 * line 3b, line 3e the smaller of 3c and the repayments, and line 5 (line 15c)
 * is line 15a less line 15b less line 3e, at least 0
 * (irs-8606-inst-2025::sec::2025-line-15c-worksheet-2::b01–b03). Undefined
 * when the worksheet's question is No: nothing on line 7 of those kinds was repaid.
 */
export function line15cWorksheet(
  line15a: number,
  line15b: number,
  line7: number,
  repayable: number,
  repaid: number,
): Line15cWorksheet | undefined {
  const line3a = roundDollars(Math.min(repayable, line7));
  const line3d = roundDollars(repaid);
  if (line3a <= 0 || line3d <= 0 || line7 <= 0) return undefined;
  const line3b = line3a / line7;
  const line3c = roundDollars(line15a * line3b);
  const line3e = Math.min(line3c, line3d);
  const line4 = line15a - line15b;
  const line5 = atLeast(0, line4 - line3e);
  const line6 = line3d > line3e ? line3d - line3e : undefined;
  return { line3a, line3b, line3c, line3d, line3e, line4, line5, line6 };
}

/* Lines 4–13 and 15a–15c, once line 3 is there and the Yes branch is taken. */
function distributionLines(holder: IraHolder, line1: Amount, line3: Amount) {
  const ira = holder.ira ?? {};
  // irs-8606-inst-2025::sec::line-4::b01: the part of line 1 paid January 1 to April 15, 2026.
  const line4 = line1 === 0 ? 0 : roundDollars(ira.contributionsMadeIn2026);
  const line5 = both(line3, line4, (three, four) => three - four);
  const line6 =
    ira.yearEndValue === undefined
      ? undefined
      : line6Of(ira.yearEndValue, ira.repaymentsIn2025 ?? 0);
  const line7 = roundDollars(holder.line7);
  const line8 = roundDollars(convertedOf(holder));
  const line9 = line6 === undefined ? undefined : line6 + line7 + line8;
  const scaledRatio = scaledRatioOf(line5, line9);
  const line11 = timesRatio(line8, scaledRatio);
  const line12 = timesRatio(line7, scaledRatio);
  const line13 = both(line11, line12, (eleven, twelve) => eleven + twelve);
  const line15a = line12 === undefined ? undefined : line7 - line12;
  const line15b = line15bOf(line15a, line7, holder.qualifiedDisasterTraditional);
  const worksheet =
    line15a === undefined
      ? undefined
      : line15cWorksheet(
          line15a,
          line15b ?? 0,
          line7,
          ira.repayableDistributions ?? 0,
          ira.repaymentsOfRepayableDistributions ?? 0,
        );
  // The repayment reduction is the worksheet's line 5 (line-15c-worksheet-2::b03).
  const line15c =
    worksheet?.line5 ?? both(line15a, line15b ?? 0, (fifteenA, fifteenB) => fifteenA - fifteenB);
  return {
    line4,
    line5,
    line6,
    line7,
    line8,
    line9,
    scaledRatio,
    line11,
    line12,
    line13,
    line15a,
    line15b,
    line15c,
    worksheet,
  };
}

/*
 * Part I for one person, or undefined when Part I does not apply. Line 1 comes
 * from the binding (it may wait for Schedule 1 line 20). "No" after line 3
 * enters line 3 on line 14. With Yes, line 14 is line 3 less line 13, plus line
 * 6 of an earlier Line 15c Worksheet (irs-8606-inst-2025::sec::line-14::b01).
 */
export function partIFigures(holder: IraHolder, line1: Amount): PartIFigures | undefined {
  if (!holder.partI) return undefined;
  const line2 = roundDollars(holder.ira?.basisPriorYears ?? 0);
  const line3 = line1 === undefined ? undefined : line1 + line2;
  if (!distributedOrConverted(holder)) {
    const blank = undefined;
    return {
      line1,
      line2,
      line3,
      line4: blank,
      line5: blank,
      line6: blank,
      line7: blank,
      line8: blank,
      line9: blank,
      scaledRatio: blank,
      line11: blank,
      line12: blank,
      line13: blank,
      line14: line3,
      line15a: blank,
      line15b: blank,
      line15c: blank,
    };
  }
  const lines = distributionLines(holder, line1, line3);
  /*
   * DECISION (2026-11-29, by the author, 8606-1): line 14 instructions: "enter
   * on line 14 ... line 3, reduced by ... line 13, and increased by the amount
   * from line 6 of that earlier worksheet" (irs-8606-inst-2025::sec::line-14::b01).
   * Total Basis Chart: line 2 is the last line 14 "as adjusted to include the
   * amount from line 6 of the Line 15c Worksheet"
   * (irs-8606-inst-2025::sec::total-basis-chart-line-2::b01). The engine
   * follows the line 14 text, the rule written for the amount, because doing
   * both counts it twice.
   */
  const earlier = roundDollars(holder.ira?.earlierWorksheetBasis ?? 0);
  const line14 = both(line3, lines.line13, (three, thirteen) => three - thirteen + earlier);
  return { line1, line2, line3, ...lines, line14 };
}

/*
 * Part II: with Part I, lines 16 and 17 copy lines 8 and 11. Otherwise line 16
 * is the net conversion and line 17 the basis, line 2's amount
 * (irs-8606-inst-2025::sec::line-17::b01; line 1 is zero without Part I).
 * Undefined without a conversion.
 */
export function partIIFigures(
  holder: IraHolder,
  partI: PartIFigures | undefined,
): PartIIFigures | undefined {
  if (convertedOf(holder) <= 0) return undefined;
  const line16 = holder.partI ? partI?.line8 : roundDollars(convertedOf(holder));
  const line17 = holder.partI ? partI?.line11 : roundDollars(holder.ira?.basisPriorYears ?? 0);
  return {
    line16,
    line17,
    line18: both(line16, line17, (sixteen, seventeen) => sixteen - seventeen),
  };
}

/* Line 1 as stated: the nondeductible contributions, when the worksheet does not give it. */
export function statedLine1(holder: IraHolder): Amount {
  if (holder.line1FromWorksheet) return undefined;
  return roundDollars(holder.ira?.nondeductibleContributions ?? 0);
}

export type Line4bPart = { amount: number } | { gap: string } | undefined;

/*
 * What one person's Form 8606 adds to Form 1040 line 4b: line 15c when Part I
 * takes the Yes branch, and line 18 when it is above 0 (irs-8606-inst-2025::sec::line-18::b01).
 * Undefined while a line waits for an answer.
 */
export function line4bPart(holder: IraHolder): Line4bPart {
  const yes = distributedOrConverted(holder);
  if (yes && holder.line1Gap) return { gap: holder.line1Gap };
  if (yes && holder.line7 > 0 && holder.qualifiedDisasterGap)
    return { gap: holder.qualifiedDisasterGap };
  const partI = partIFigures(holder, statedLine1(holder));
  const partII = partIIFigures(holder, partI);
  const fromPartI = yes ? partI?.line15c : 0;
  if (fromPartI === undefined) return undefined;
  if (partII && partII.line18 === undefined) return undefined;
  return { amount: fromPartI + atLeast(0, partII?.line18 ?? 0) };
}

/* Two Forms 8606 on a joint return: each person's part, added; the first gap wins. */
export function line4bOfFilers(
  filers: IraHolder[],
): { amount: number } | { gap: string } | undefined {
  const parts = filers.map(line4bPart);
  const gap = parts.find((part) => part !== undefined && "gap" in part);
  if (gap) return gap;
  const amounts = parts.map((part) => (part && "amount" in part ? part.amount : undefined));
  return amounts.includes(undefined) ? undefined : { amount: sum(...amounts) };
}

/*
 * The taxable part of each Part I filer's rows that are not on line 7: the
 * earnings of a returned 2025 contribution (code 8) and an inherited IRA's
 * distribution (code 4, resolveInfo.ts). Form 1040 takes a Part I filer's
 * traditional rows from line 15c, so line 4b adds these here. A person
 * without Part I keeps them in the rows' box 2a.
 */
export function offLine7TaxableOfPartIFilers(filers: readonly IraHolder[] | undefined): number {
  const partI = (filers ?? []).filter((holder) => holder.partI);
  return sum(...partI.map((holder) => holder.offLine7Taxable));
}
