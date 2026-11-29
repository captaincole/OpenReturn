/*
 * Schedule D (Form 1065) arithmetic: pure functions over the partnership's
 * stated totals (facts/kinds/partnershipCapitalGains.ts). No fact of the
 * individual's own return is read here.
 */

import type {
  PartnershipCapitalGainsFactValue,
  PartnershipLongTerm,
  PartnershipSalesTotals,
  PartnershipShortTerm,
} from "../../facts/index.js";
import { roundDollars, sumOrBlank } from "../../money.js";

/* One totals row, columns (d), (e), (g) and (h), in whole dollars. */
export interface TotalsRowLines {
  proceeds: number;
  cost: number;
  /* Column (g): blank when the row states no adjustments. Lines 1a and 8a have no column (g). */
  adjustments?: number;
  gainOrLoss: number;
}

/*
 * DECISION (2026-11-28, by the author, 1065-schedule-d-1): every amount in whole
 * dollars. The instructions allow either: "Cents can be rounded to whole dollars
 * on Schedule D. If cents are rounded to whole dollars, all amounts must be
 * rounded" (irs-1065-schd-inst-2025::sec::rounding-off-to-whole-dollars::b01).
 * The engine rounds every return's amounts, as on every other form.
 *
 * DECISION (2026-11-28, by the author, 1065-schedule-d-2): column (h) is the
 * rounded column (d) less the rounded column (e), combined with the rounded
 * column (g). Text A: "If two or more amounts must be added to figure the amount
 * to enter on a line, include cents when adding the amounts and round only the
 * total" (rounding-off-to-whole-dollars::b01). Text B, the form's columns:
 * "(h) Gain or (loss) Subtract column (e) from column (d) and combine the result
 * with column (g)" (irs-1065-schd-face-2025::sec::face-part-i::b01). The form's
 * arithmetic wins, so the printed row adds across.
 */
export function totalsRow(row: PartnershipSalesTotals | undefined): TotalsRowLines | undefined {
  if (row === undefined) return undefined;
  const proceeds = roundDollars(row.proceeds);
  const cost = roundDollars(row.cost);
  const adjustments = roundDollars(row.adjustments);
  // rounding-off-to-whole-dollars::b05: "subtract ... column (e) from ... column (d). Then, combine the result with any adjustments in column (g)."
  const gainOrLoss = proceeds - cost + (adjustments ?? 0);
  return { proceeds, cost, adjustments, gainOrLoss };
}

/* Part I, lines 1a to 7. */
export interface PartILines {
  line1a?: TotalsRowLines;
  line1b?: TotalsRowLines;
  line2?: TotalsRowLines;
  line3?: TotalsRowLines;
  line4?: number;
  line5?: number;
  line6?: number;
  /* Net short-term capital gain or (loss): Form 1065, Schedule K, line 8 or 11. */
  line7?: number;
}

/* Part II, lines 8a to 15. */
export interface PartIILines {
  line8a?: TotalsRowLines;
  line8b?: TotalsRowLines;
  line9?: TotalsRowLines;
  line10?: TotalsRowLines;
  line11?: number;
  line12?: number;
  line13?: number;
  line14?: number;
  /* Net long-term capital gain or (loss): Form 1065, Schedule K, line 9a or 11. */
  line15?: number;
}

/*
 * Lines 1a to 7 (irs-1065-schd-face-2025::sec::face-part-i::b01–b02). Line 7:
 * "Combine lines 1a through 6 in column (h)". Blank when no line of Part I has
 * an amount.
 */
export function partILines(shortTerm: PartnershipShortTerm): PartILines {
  const line1a = totalsRow(shortTerm.basisReported);
  const line1b = totalsRow(shortTerm.boxAOrG);
  const line2 = totalsRow(shortTerm.boxBOrH);
  const line3 = totalsRow(shortTerm.boxCOrI);
  const line4 = roundDollars(shortTerm.installmentSaleGain);
  const line5 = roundDollars(shortTerm.likeKindExchange);
  const line6 = roundDollars(shortTerm.otherPartnershipsShare);
  const line7 = sumOrBlank(
    line1a?.gainOrLoss,
    line1b?.gainOrLoss,
    line2?.gainOrLoss,
    line3?.gainOrLoss,
    line4,
    line5,
    line6,
  );
  return { line1a, line1b, line2, line3, line4, line5, line6, line7 };
}

/*
 * Lines 8a to 15 (irs-1065-schd-face-2025::sec::face-part-ii::b01–b02). Line 15:
 * "Combine lines 8a through 14 in column (h)". Blank when no line of Part II has
 * an amount.
 */
export function partIILines(longTerm: PartnershipLongTerm): PartIILines {
  const line8a = totalsRow(longTerm.basisReported);
  const line8b = totalsRow(longTerm.boxDOrJ);
  const line9 = totalsRow(longTerm.boxEOrK);
  const line10 = totalsRow(longTerm.boxFOrL);
  const line11 = roundDollars(longTerm.installmentSaleGain);
  const line12 = roundDollars(longTerm.likeKindExchange);
  const line13 = roundDollars(longTerm.otherPartnershipsShare);
  const line14 = roundDollars(longTerm.capitalGainDistributions);
  const line15 = sumOrBlank(
    line8a?.gainOrLoss,
    line8b?.gainOrLoss,
    line9?.gainOrLoss,
    line10?.gainOrLoss,
    line11,
    line12,
    line13,
    line14,
  );
  return { line8a, line8b, line9, line10, line11, line12, line13, line14, line15 };
}

const LINE_1A_ADJUSTED =
  "Line 1a takes only sales with basis reported and no adjustments; a sale with an adjustment goes on Form 8949 (irs-1065-schd-inst-2025::sec::rounding-off-to-whole-dollars::b02), so its totals belong on line 1b, 2 or 3.";
const LINE_8A_ADJUSTED =
  "Line 8a takes only sales with basis reported and no adjustments; a sale with an adjustment goes on Form 8949 (irs-1065-schd-inst-2025::sec::rounding-off-to-whole-dollars::b02), so its totals belong on line 8b, 9 or 10.";
const INSTALLMENT_LOSS =
  "Lines 4 and 11 take the gain from installment sales on Form 6252 line 26 or 37 (irs-1065-schd-face-2025::sec::face-part-i::b01), which is never a loss; the stated amount is below 0.";
const CAPITAL_GAIN_DISTRIBUTIONS_BELOW_ZERO =
  "Line 14 takes the capital gain distributions paid to the partnership (irs-1065-schd-inst-2025::sec::line-14-capital-gain-distributions::b01), which are never below 0.";

const statesAdjustments = (row: PartnershipSalesTotals | undefined): boolean =>
  row?.adjustments !== undefined && row.adjustments !== 0;
const isBelowZero = (amount: number | undefined): boolean => amount !== undefined && amount < 0;

/* Why Part I cannot print as stated, or undefined. */
export function partIGap(shortTerm: PartnershipShortTerm): string | undefined {
  if (statesAdjustments(shortTerm.basisReported)) return LINE_1A_ADJUSTED;
  if (isBelowZero(shortTerm.installmentSaleGain)) return INSTALLMENT_LOSS;
  return undefined;
}

/* Why Part II cannot print as stated, or undefined. */
export function partIIGap(longTerm: PartnershipLongTerm): string | undefined {
  if (statesAdjustments(longTerm.basisReported)) return LINE_8A_ADJUSTED;
  if (isBelowZero(longTerm.installmentSaleGain)) return INSTALLMENT_LOSS;
  if (isBelowZero(longTerm.capitalGainDistributions)) return CAPITAL_GAIN_DISTRIBUTIONS_BELOW_ZERO;
  return undefined;
}

/* One partnership's printed Schedule D, or the gap of each part. */
export interface PartnershipScheduleD {
  factKey: string;
  partnershipName: string;
  ein: string;
  disposedQofInvestment: boolean;
  partI: PartILines;
  partIGap?: string;
  partII: PartIILines;
  partIIGap?: string;
}

export function partnershipScheduleD(
  factKey: string,
  value: PartnershipCapitalGainsFactValue,
): PartnershipScheduleD {
  return {
    factKey,
    partnershipName: value.partnershipName,
    ein: value.ein,
    disposedQofInvestment: value.disposedQofInvestment,
    partI: partILines(value.shortTerm),
    partIGap: partIGap(value.shortTerm),
    partII: partIILines(value.longTerm),
    partIIGap: partIIGap(value.longTerm),
  };
}
