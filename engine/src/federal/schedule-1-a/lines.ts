/* Schedule 1-A Parts II to IV: the arithmetic of each line, with the 2025 amounts the form prints. */

import type { QualifiedOvertimeAmount } from "../../facts/index.js";
import { atLeast, roundDollars, stepsOf, sum, wholePart } from "../../money.js";

/*
 * Part II, line 7: "Enter the smaller of the amount on line 6 or $25,000", for
 * every filing status (irs-1040s1a-face-2025::sec::face-part-ii::b03;
 * irs-1040-inst-2025::sec::part-ii::b02, b03: not a per spouse limit).
 */
export const TIPS_LIMIT = 25_000;
/* Line 9: "Enter $150,000 ($300,000 if married filing jointly)" (part-ii::b03). */
export const TIPS_THRESHOLD = 150_000;
export const TIPS_THRESHOLD_JOINT = 300_000;
/* Line 12: "Multiply line 11 by $100". Part III line 20 uses the same amount. */
export const TIPS_REDUCTION_PER_STEP = 100;

/*
 * Part III, line 15: "Enter the smaller of the amount on line 14c or $12,500
 * ($25,000 if married filing jointly)" (irs-1040s1a-face-2025::sec::face-part-iii::b01;
 * irs-1040-inst-2025::sec::part-iii::b02).
 */
export const OVERTIME_LIMIT = 12_500;
export const OVERTIME_LIMIT_JOINT = 25_000;
/* Line 17: "Enter $150,000 ($300,000 if married filing jointly)" (part-iii::b02). */
export const OVERTIME_THRESHOLD = 150_000;
export const OVERTIME_THRESHOLD_JOINT = 300_000;
/* Line 20: "Multiply line 19 by $100". */
export const OVERTIME_REDUCTION_PER_STEP = 100;

/*
 * Part IV, line 24: "Enter the smaller of the amount on line 23 or $10,000"
 * (irs-1040s1a-face-2025::sec::face-part-iv::b01; irs-1040-inst-2025::sec::line-24::b01).
 */
export const CAR_LOAN_LIMIT = 10_000;
/* Line 26: "Enter $100,000 ($200,000 if married filing jointly)" (part-iv::b02: all other statuses $100,000). */
export const CAR_LOAN_THRESHOLD = 100_000;
export const CAR_LOAN_THRESHOLD_JOINT = 200_000;
/* Line 29: "Multiply line 28 by $200". */
export const CAR_LOAN_REDUCTION_PER_STEP = 200;
/* Line 22 prints two rows, a and b; more VINs go on an attached statement (line-22-2::b01). */
export const CAR_LOAN_ROWS = 2;

/* Lines 11, 19 and 28 divide the MAGI over the threshold by $1,000. */
export const PHASE_OUT_STEP = 1_000;

/*
 * The "half" portion of "time-and-a-half": the FLSA overtime premium is half
 * the regular rate (irs-1040-inst-2025::sec::part-iii::b03).
 */
export const FLSA_PREMIUM_SHARE_OF_REGULAR_RATE = 0.5;

/* One phase-out: lines 7–13 of Part II, 15–21 of Part III, 24–30 of Part IV. */
export interface PhaseOutLines {
  /* Line 7, 15 or 24: the amount after the limit. */
  capped: number;
  /* Line 8, 16 or 25: line 3. */
  magi: number;
  /* Line 9, 17 or 26. */
  threshold: number;
  /* Line 10, 18 or 27: MAGI less the threshold, printed as figured (it can be zero or less). */
  excess: number;
  /* Line 11, 19 or 28: blank when the excess is zero or less ("skip lines 11 and 12"). */
  steps?: number;
  /* Line 12, 20 or 29: blank with line 11. */
  reduction?: number;
  /* Line 13, 21 or 30. */
  deduction: number;
}

export interface PhaseOutRule {
  limit: number;
  threshold: number;
  reductionPerStep: number;
  /*
   * Lines 11 and 19: "decrease the result to the next lower whole number";
   * line 28: "increase the result to the next higher whole number"
   * (irs-1040s1a-face-2025::sec::face-part-ii::b03, face-part-iii::b01, face-part-iv::b01).
   */
  stepRounding: "down" | "up";
}

/* Lines 11, 19 (down) and 28 (up): the MAGI over the threshold in whole $1,000 steps. */
export function phaseOutSteps(excess: number, rounding: "down" | "up"): number {
  return rounding === "up" ? stepsOf(excess, PHASE_OUT_STEP) : wholePart(excess / PHASE_OUT_STEP);
}

/*
 * The phase-out of one part from its total before the limit (line 6, 14c or 23)
 * and line 3. When the excess is zero or less, "enter the amount from line 7 on
 * line 13" (irs-1040-inst-2025::sec::line-10-2::b01, line-18-2::b01,
 * line-27::b01); else the deduction is the capped amount less the reduction,
 * "If zero or less, enter -0-".
 */
export function phaseOut(total: number, magi: number, rule: PhaseOutRule): PhaseOutLines {
  const capped = Math.min(total, rule.limit);
  const excess = magi - rule.threshold;
  if (excess <= 0) return { capped, magi, threshold: rule.threshold, excess, deduction: capped };
  const steps = phaseOutSteps(excess, rule.stepRounding);
  const reduction = steps * rule.reductionPerStep;
  const deduction = atLeast(0, capped - reduction);
  return { capped, magi, threshold: rule.threshold, excess, steps, reduction, deduction };
}

export const tipsRule = (joint: boolean): PhaseOutRule => ({
  limit: TIPS_LIMIT,
  threshold: joint ? TIPS_THRESHOLD_JOINT : TIPS_THRESHOLD,
  reductionPerStep: TIPS_REDUCTION_PER_STEP,
  stepRounding: "down",
});

export const overtimeRule = (joint: boolean): PhaseOutRule => ({
  limit: joint ? OVERTIME_LIMIT_JOINT : OVERTIME_LIMIT,
  threshold: joint ? OVERTIME_THRESHOLD_JOINT : OVERTIME_THRESHOLD,
  reductionPerStep: OVERTIME_REDUCTION_PER_STEP,
  stepRounding: "down",
});

export const carLoanRule = (joint: boolean): PhaseOutRule => ({
  limit: CAR_LOAN_LIMIT,
  threshold: joint ? CAR_LOAN_THRESHOLD_JOINT : CAR_LOAN_THRESHOLD,
  reductionPerStep: CAR_LOAN_REDUCTION_PER_STEP,
  stepRounding: "up",
});

/* One employer's row of the employee tips worksheet, cents kept. */
export interface EmployeeTipRow {
  /* Column (b): line 4a for one employer. */
  reported: number;
  /* Column (c): line 4b for one employer; 0 when Form 4137 has none. */
  form4137: number;
}

export interface EmployeeTipLines {
  line4a: number;
  line4b: number;
  line4c: number;
}

/*
 * DECISION (2026-11-29, by the author, schedule-1-a-1): line 4b is "Qualified
 * tips included on Form 4137, line 1, row A, column (c)" and line 4c is "the
 * larger of line 4a or line 4b" (irs-1040s1a-face-2025::sec::face-part-ii::b02);
 * Example 2 adds "the $4,000 reported on Form 4137 plus either the $15,000 from
 * box 7 ... or the $20,000 ... on Form 4070" (irs-1040-inst-2025::sec::qualified-tips::b12).
 * The engine follows the form's arithmetic: column (c) holds every tip received,
 * so the larger line already holds both parts.
 *
 * Lines 4a–4c. One employer: 4a and 4b, and 4c is the larger. More than one
 * (the spouses' together): "enter -0- on lines 4a and 4b", and 4c is line 2 of
 * the Qualified Tips From More Than One Employer Worksheet, the sum of the
 * greater of columns (b) and (c) for each employer
 * (irs-1040s1a-face-2025::sec::face-part-ii::b02; irs-1040-inst-2025::sec::line-4a::b01,
 * line-4c-2::b01, line-5::b02). Undefined with no employee tips.
 */
export function employeeTipLines(rows: readonly EmployeeTipRow[]): EmployeeTipLines | undefined {
  if (rows.length === 0) return undefined;
  if (rows.length === 1) {
    const line4a = roundDollars(rows[0]!.reported);
    const line4b = roundDollars(rows[0]!.form4137);
    return { line4a, line4b, line4c: Math.max(line4a, line4b) };
  }
  const greaterOfEach = rows.map((row) => Math.max(row.reported, row.form4137));
  return { line4a: 0, line4b: 0, line4c: roundDollars(sum(...greaterOfEach)) };
}

/* One business's row of the Multiple Trades or Businesses Worksheet, cents kept. */
export interface BusinessTipRow {
  /* Column (b): Schedule C line 31. */
  netProfit: number;
  /* Column (c). */
  otherDeductions: number;
  /* Column (i). */
  tips: number;
}

/*
 * DECISION (2026-11-29, by the author, schedule-1-a-2): the form says "Do not
 * enter more than the net profit from the trade or business"
 * (irs-1040s1a-face-2025::sec::face-part-ii::b02); the instructions limit the
 * tips to the gross income "minus the total of all deductions allocable to that
 * trade or business, including the deductible part of self-employment tax"
 * (irs-1040-inst-2025::sec::line-5::b01). The engine follows the instructions and
 * their worksheet, because the form's line is the short version of the same limit.
 *
 * Column (d), the net income limitation: net profit less the other allocable
 * deductions, "Do not reduce it below zero" (irs-1040-inst-2025::sec::line-5::b01, b02).
 */
export const netIncomeLimit = (row: BusinessTipRow): number =>
  atLeast(0, row.netProfit - row.otherDeductions);

/* Column (j): "Enter the lesser of column (d) and column (i)" (line-10-2::b02). */
export const businessTipsAllowed = (row: BusinessTipRow): number =>
  Math.min(netIncomeLimit(row), atLeast(0, row.tips));

/*
 * Line 5: line 2 of the worksheet, the column (j) total; for one business the
 * tips "Do not enter more than the net profit" (face-part-ii::b02). Undefined
 * with no business tips.
 */
export function line5BusinessTips(rows: readonly BusinessTipRow[]): number | undefined {
  return rows.length === 0 ? undefined : roundDollars(sum(...rows.map(businessTipsAllowed)));
}

/*
 * The qualified overtime of one statement (irs-1040-inst-2025::sec::part-iii::b06
 * to b11). The pay for the overtime hours at rateMultiple times the regular rate
 * holds the regular wages times rateMultiple, and the pay over the regular rate
 * holds them times (rateMultiple − 1); the premium is half the regular wages.
 * Undefined when the multiple cannot divide (a multiple of 1 or less for the
 * pay over the regular rate, 0 or less for the whole pay).
 */
export function qualifiedOvertime(amount: QualifiedOvertimeAmount): number | undefined {
  if (amount.method === "premium") return atLeast(0, amount.flsaPremium);
  const divisor = amount.method === "overtime_pay" ? amount.rateMultiple : amount.rateMultiple - 1;
  if (!(divisor > 0)) return undefined;
  const pay = amount.method === "overtime_pay" ? amount.overtimePay : amount.payOverRegular;
  return (atLeast(0, pay) / divisor) * FLSA_PREMIUM_SHARE_OF_REGULAR_RATE;
}

/* Lines 14a and 14b: the worksheet total of each kind, rounded once; undefined with none. */
export function overtimeTotal(amounts: readonly number[]): number | undefined {
  return amounts.length === 0 ? undefined : roundDollars(sum(...amounts));
}

/* One line 22 row: columns (ii) and (iii), whole dollars. */
export interface CarLoanRow {
  vin: string;
  /* Column (ii): blank when nothing was deducted elsewhere. */
  deductedElsewhere?: number;
  /* Column (iii): "the total amount of the QPVLI paid or accrued ... minus the amount on line 22, column (ii)". */
  schedule1A: number;
}

/* Column (iii) from the interest paid and column (ii) (irs-1040-inst-2025::sec::line-22-2::b01). */
export function carLoanRow(
  vin: string,
  interestPaid: number,
  deductedElsewhere?: number,
): CarLoanRow {
  const elsewhere =
    deductedElsewhere !== undefined && deductedElsewhere > 0
      ? roundDollars(deductedElsewhere)
      : undefined;
  return {
    vin,
    deductedElsewhere: elsewhere,
    schedule1A: atLeast(0, roundDollars(interestPaid) - (elsewhere ?? 0)),
  };
}
