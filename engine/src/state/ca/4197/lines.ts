/*
 * FTB 4197 arithmetic, pure: the rows of Part I and Part II, column (b) in
 * California amounts, and Worksheet I. "Enter all amounts as positive numbers"
 * (ca-4197-inst-2025::sec::who-should-file::b03, ::part-ii-deductions-credits-exclusions-and::b01).
 */

import {
  CA_CANNABIS_CODE,
  CA_TAX_EXPENDITURE_EXCLUSIONS,
  type CaCannabisLossSuspension,
  type CaTaxExpenditureExclusionCode,
} from "../../../facts/index.js";
import { atLeast, roundDollars, sum } from "../../../money.js";
import type { Figure4197, Gap4197, PartIRow } from "./filingInfo.js";

/* Each part prints five rows. */
export const ROWS_PER_PART = 5;

/* The chart's order of the exclusion codes (::tax-expenditure-item-code-enter::b01). */
export const EXCLUSION_ORDER = Object.keys(
  CA_TAX_EXPENDITURE_EXCLUSIONS,
) as CaTaxExpenditureExclusionCode[];

export const gapOf = (reason: string): Gap4197 => ({ gap: reason });

export const isGap4197 = (figure: unknown): figure is Gap4197 =>
  typeof figure === "object" && figure !== null && "gap" in figure;

/* A stated amount in whole dollars, never below 0. */
export const statedDollars = (amount: number | undefined): number =>
  atLeast(0, roundDollars(amount ?? 0));

/*
 * More items than five rows hold: the instructions say nothing (QUESTIONS.md,
 * item 3), so the engine fills another FTB 4197, as a form with a fixed
 * number of rows does elsewhere. Copy n prints the items 5n to 5n + 4 of
 * each part; each part counts on its own.
 */
export function form4197CopyCount(
  partI: readonly unknown[] | undefined,
  partII: readonly unknown[] | undefined,
): number {
  const items = Math.max(partI?.length ?? 0, partII?.length ?? 0);
  let copies = 1;
  while (copies * ROWS_PER_PART < items) copies += 1;
  return copies;
}

/* The item of a part that a copy prints on its line (1 to 5). */
export const itemOnCopy = (copyIndex: number, line: number): number =>
  copyIndex * ROWS_PER_PART + line - 1;

export const CREDITS_USED_GAP =
  "The credits claimed or used this year are what Schedule P (540) takes (ca-4197-inst-2025::sec::column-a::b03), and the California credit forms of a business are not in the engine, so the amount is not known.";

export const PASSIVE_WORKSHEET_GAP =
  "Worksheet I line 7 is the allowed passive loss from form FTB 3801, Part VIII, column (c) (ca-4197-inst-2025::sec::worksheet-i::b01), and FTB 3801 does not take a Schedule K-1 activity's California amounts.";

export const BASIS_OR_AT_RISK_GAP =
  "The instructions give a worksheet only for a loss suspended by the passive activity loss rules (ca-4197-inst-2025::sec::column-a-2::b01); they do not say what column (c) holds for a loss limited by basis or the amount at risk.";

/*
 * Column (b) of the CBIS row: Schedule C line 28 plus line 30 "using
 * California amounts" (ca-4197-inst-2025::sec::column-a::b02). The federal
 * lines change by the business's FTB 3885A difference: a California
 * subtraction (more California depreciation) adds to the deductions, an
 * addition takes from them (ca-3885a-inst-2025::sec::line-8a-and-line-8b::b01).
 */
export function californiaScheduleCDeductions(
  line28: number | undefined,
  line30: number | undefined,
  depreciation: { subtraction: number; addition: number },
): number {
  return atLeast(0, sum(line28, line30, depreciation.subtraction) - depreciation.addition);
}

/*
 * Column (b) for all of the taxpayer's cannabis businesses: "the total
 * deductions claimed this year for the trade or business activity listed in
 * column (a), including any deductions for your SMLLCs" (::column-a::b02).
 * A gap or a wait in one business holds the total. Blank when no deduction
 * applies ("If deductions apply, complete column (b)",
 * ::taxpayers-operating-a-commercial-cannabis-activity-2::b01).
 */
export function cannabisDeductionsTotal(perActivity: Figure4197[]): Figure4197 {
  const gap = perActivity.find(isGap4197);
  if (gap) return gap;
  if (perActivity.some((figure) => figure === undefined)) return undefined;
  const total = sum(...(perActivity as number[]));
  return total > 0 ? total : undefined;
}

/*
 * Column (d) (Part I) or column (e) (Part II): 0 when no credit was generated,
 * received or used; otherwise the gap. A credit form's credit reaches the
 * return only through Schedule P (540), which takes none of these.
 */
export function creditsClaimedUsed(creditsAvailable: number, statedUsed: number): Figure4197 {
  return creditsAvailable === 0 && statedUsed === 0 ? 0 : gapOf(CREDITS_USED_GAP);
}

/* Worksheet I (ca-4197-inst-2025::sec::worksheet-i::b01). Line 7 is FTB 3801's. */
export interface WorksheetIInputs {
  grossReceipts: number;
  costOfGoodsSold: number;
  totalExpenses: number;
  allowedPassiveLoss: number;
}

export function worksheetI(inputs: WorksheetIInputs) {
  const line1 = roundDollars(inputs.grossReceipts);
  const line2 = roundDollars(inputs.costOfGoodsSold);
  const line3 = line1 - line2;
  const line4 = roundDollars(inputs.totalExpenses);
  // "Enter all amounts as positive numbers": the loss of line 3 less line 4.
  const line5 = atLeast(0, line4 - line3);
  // "The expenses amount that reduced your gross income to zero is $900" (::worksheet-i::b02).
  const line6 = Math.min(line4, atLeast(0, line3));
  const line7 = roundDollars(inputs.allowedPassiveLoss);
  const line8 = line6 + line7;
  return { line1, line2, line3, line4, line5, line6, line7, line8 };
}

/*
 * Part II column (c): "the deductions claimed this year for the deductions
 * that you received from the PTE" (::column-a-2::b01). With no suspended loss
 * every deduction is claimed, so column (c) is column (b). A passive loss goes
 * through Worksheet I, whose line 7 FTB 3801 cannot give for a K-1 activity.
 */
export function partIIDeductionsClaimed(
  deductionsFromPte: number,
  suspension: CaCannabisLossSuspension | undefined,
): Figure4197 {
  if (suspension === "passive") return gapOf(PASSIVE_WORKSHEET_GAP);
  if (suspension === "basis_or_at_risk") return gapOf(BASIS_OR_AT_RISK_GAP);
  return deductionsFromPte;
}

/* The exclusions by code, each code once, in the chart's order; codes with a total above 0. */
export function exclusionRows(
  exclusions: ReadonlyArray<{ code: CaTaxExpenditureExclusionCode; amount: number }>,
): PartIRow[] {
  return EXCLUSION_ORDER.flatMap((code) => {
    const items = exclusions.filter((item) => item.code === code);
    const total = roundDollars(sum(...items.map((item) => atLeast(0, item.amount))));
    return items.length > 0 && total > 0 ? [{ code, exclusion: total }] : [];
  });
}

/*
 * Part I in the chart's order: CBIS first, then the exclusion codes
 * (::tax-expenditure-item-code-enter::b01). Columns (b), (c) and (d) for CBIS,
 * column (e) for an exclusion
 * (::taxpayers-operating-a-commercial-cannabis-activity-2::b01, ::b02).
 */
export function partIRows(
  cannabis: Omit<PartIRow, "code"> | undefined,
  exclusions: PartIRow[],
): PartIRow[] {
  return [...(cannabis ? [{ code: CA_CANNABIS_CODE, ...cannabis }] : []), ...exclusions];
}
