/*
 * FTB 5805 Part II as pure arithmetic: the required annual payment (lines 1
 * to 6) and the short method (lines 7 to 13). Amounts are whole dollars
 * (ca-5805-face-2025::sec::face-part-ii::b01, b02).
 */

import type { DayNumber } from "../../../federal/2210/dates.js";
import { atLeast, roundDollars } from "../../../money.js";
import { CA_PENALTY_END_2025, SHORT_METHOD_DAILY_RATE, SHORT_METHOD_FACTOR } from "./dates.js";

/* Line 2: "Multiply line 1 by 90% (.90)". */
export const CURRENT_YEAR_SHARE = 0.9;
/* Line 4: "If less than $500 (or less than $250 if married/RDP filing a separate return), stop here". */
export const NO_PENALTY_BELOW = 500;
export const NO_PENALTY_BELOW_SEPARATE = 250;
/* Line 6: California AGI at or above which line 2 is the required annual payment. */
export const HIGH_INCOME_AGI = 1_000_000;
export const HIGH_INCOME_AGI_SEPARATE = 500_000;

export interface PartIIInputs {
  /* Line 1's parts: Form 540 lines 48, 61 and 62 (part-ii-computing-the-required-annual-payment::b01). */
  taxAfterCredits: number;
  /* Form 540 line 34, which line 48 includes and line 1 leaves out; undefined when blank. */
  lumpSumTax?: number;
  alternativeMinimumTax: number;
  behavioralHealthTax: number;
  /* Line 3: Form 540 lines 71 and 73. */
  withholding: number;
  /* Form 540 line 17, for line 6's high-income rule. */
  californiaAgi: number;
  separateReturn: boolean;
  /* Line 5 before the rule for a high 2025 AGI; undefined with no 12-month 2024 return. */
  priorYearTaxShown?: number;
}

export interface PartIILines {
  line1: number;
  line2: number;
  line3: number;
  line4: number;
  /* Line 4 is under $500 ($250): "stop here. You do not owe the penalty." */
  stopsAtLine4: boolean;
  line5?: number;
  line6: number;
}

export function isHighIncome(californiaAgi: number, separateReturn: boolean): boolean {
  return californiaAgi >= (separateReturn ? HIGH_INCOME_AGI_SEPARATE : HIGH_INCOME_AGI);
}

/*
 * DECISION (2026-12-01, by the author, 5805-1): line 5 with a 2025 California
 * AGI of $1,000,000 ($500,000 separate) or more.
 * - The form, line 6: "Enter the smaller of line 2 or line 5. (If your
 *   California AGI is equal to or greater than $1,000,000/$500,000 for
 *   married/RDP filing a separate return, use line 2)"
 *   (ca-5805-face-2025::sec::face-part-ii::b01); line 5 is the 2024 tax.
 * - The instructions: "If the California AGI on your 2025 tax return is equal
 *   to or greater than $1,000,000/$500,000 if married/RDP filing separately,
 *   enter 90% (.90) of the tax liability from your 2025 tax return on line 5"
 *   (ca-5805-inst-2025::sec::part-ii-computing-the-required-annual-payment::b02).
 * The engine follows the instructions: line 5 is line 2. The form's own
 * instructions decide how it is filled, and line 6 is line 2 either way.
 */
export function partIILines(inputs: PartIIInputs): PartIILines {
  /*
   * "Enter your 2025 tax liability ... (excluding tax on lump-sum
   * distributions and accumulation distribution of trusts): Form 540, add
   * line 48, line 61, line 62" (b01). Line 48 holds line 34's tax, so it comes
   * off; never below 0 when the credits took line 48 under line 34.
   */
  const regularTax = atLeast(0, inputs.taxAfterCredits - (inputs.lumpSumTax ?? 0));
  const line1 = regularTax + inputs.alternativeMinimumTax + inputs.behavioralHealthTax;
  const line2 = roundDollars(line1 * CURRENT_YEAR_SHARE);
  const line3 = inputs.withholding;
  const line4 = line1 - line3;
  const floor = inputs.separateReturn ? NO_PENALTY_BELOW_SEPARATE : NO_PENALTY_BELOW;
  const high = isHighIncome(inputs.californiaAgi, inputs.separateReturn);
  /* "If you did not file a tax return for 2024 ... do not complete line 5. Instead, enter the amount from line 2 on line 6" (b02). */
  const line5 = high ? line2 : inputs.priorYearTaxShown;
  const line6 = line5 === undefined ? line2 : Math.min(line2, line5);
  return { line1, line2, line3, line4, stopsAtLine4: line4 < floor, line5, line6 };
}

export interface ShortMethodInputs {
  line3: number;
  line6: number;
  /* Line 8: the 2025 Form 540-ES payments and the applied 2024 overpayment; undefined with none. */
  estimatedPayments?: number;
  /* The day line 10 was paid; undefined means on or after April 15, 2026. */
  paidOn?: DayNumber;
  /* The amount the taxpayer asks to waive (General Information C). */
  waiver?: number;
}

export interface ShortMethodLines {
  line7: number;
  line8?: number;
  line9: number;
  line10: number;
  /* Lines 11 to 13: blank when line 10 is zero ("stop here. You do not owe the penalty"). */
  line11?: number;
  line12?: number;
  /* The penalty before the waiver: line 11 less line 12. */
  penaltyBeforeWaiver?: number;
  line13?: number;
}

/* Line 12's days: from the day paid to April 15, 2026; 0 when paid on or after it. */
export function daysBeforePenaltyEnd(paidOn: DayNumber | undefined): number {
  return paidOn === undefined ? 0 : atLeast(0, CA_PENALTY_END_2025 - paidOn);
}

/*
 * Lines 7 to 13 (ca-5805-face-2025::sec::face-part-ii::b02). Line 13 with a
 * waiver: "Subtract this amount from the total penalty you figured without
 * regard to the waiver, and enter the result on Part II, line 13"
 * (ca-5805-inst-2025::sec::c-waiver-of-the-penalty::b02).
 */
export function shortMethodLines(inputs: ShortMethodInputs): ShortMethodLines {
  const line7 = inputs.line3;
  const line8 = inputs.estimatedPayments;
  const line9 = line7 + (line8 ?? 0);
  const line10 = atLeast(0, inputs.line6 - line9);
  if (line10 === 0) return { line7, line8, line9, line10 };
  const line11 = roundDollars(line10 * SHORT_METHOD_FACTOR);
  const days = daysBeforePenaltyEnd(inputs.paidOn);
  const line12 = roundDollars(line10 * days * SHORT_METHOD_DAILY_RATE);
  const penaltyBeforeWaiver = atLeast(0, line11 - line12);
  const line13 = atLeast(0, penaltyBeforeWaiver - (inputs.waiver ?? 0));
  return { line7, line8, line9, line10, line11, line12, penaltyBeforeWaiver, line13 };
}
