/*
 * Schedule CA (540NR) column E: the arithmetic of the lines the instructions
 * figure, not state (figuredColumnE.ts applies it). Pure functions, whole
 * dollars through money.ts.
 */

import { atLeast, roundDollars } from "../../../money.js";

/* "If the California ratio is greater than 1.00, enter the amount from line 15, column D" (the cap). */
export const SECTION_C_RATIO_CAP = 1;

/*
 * The California ratio of Section C lines 15, 16, 17 and 19a: a California
 * amount over a total, from 0 to 1. "If the California ratio is greater than
 * 1.00, enter the amount from ... column D ... If the California ratio is less
 * than zero, enter -0-"
 * (ca-540nr-sched-ca-inst-2025::sec::line-15-deductible-part-of-self-employment-tax::b03,
 * ::line-16-and-line-20-ira-keogh-sep-and-simple-deduction::b03,
 * ::line-17-self-employed-health-insurance-deduction::b03, ::line-19a-alimony-paid::b03).
 * The instructions give no decimal places, so the ratio keeps all of them
 * (QUESTIONS.md). With a total of 0 or less there is no income to share: 0.
 */
export function sectionCRatio(californiaAmount: number, totalAmount: number): number {
  if (totalAmount <= 0) return 0;
  return Math.min(SECTION_C_RATIO_CAP, atLeast(0, californiaAmount / totalAmount));
}

/* "Multiply ... line 15, column D by the California ratio and enter the result ... in column E" (::line-15-...::b03). */
export function columnEByRatio(columnD: number, ratio: number): number {
  return roundDollars(columnD * ratio);
}

/*
 * Line 20, the IRA deduction: "Her allowable deduction is the lesser of: The
 * federal deduction ... The California compensation"
 * (ca-540nr-sched-ca-inst-2025::sec::line-16-and-line-20-ira-keogh-sep-and-simple-deduction::b01).
 * Compensation below 0 allows nothing.
 */
export function iraDeductionColumnE(deduction: number, californiaCompensation: number): number {
  return Math.min(deduction, atLeast(0, californiaCompensation));
}

/*
 * The California compensation of line 20 (an own reading, QUESTIONS.md): the
 * column E wages (line 1z) and alimony received (Section B line 2a), plus the
 * column E self-employment income (lines 3 and 6) less the column E
 * deductions for half the self-employment tax and for the self-employed
 * plans (lines 15 and 16), as the federal IRA Deduction Worksheet lines 8 and
 * 9 count compensation; self-employment earnings below 0 count as 0.
 */
export function californiaCompensation(parts: {
  wages: number;
  alimonyReceived: number;
  selfEmploymentIncome: number;
  selfEmploymentTaxDeduction: number;
  selfEmployedPlanDeduction: number;
}): number {
  const earnings = atLeast(
    0,
    parts.selfEmploymentIncome - parts.selfEmploymentTaxDeduction - parts.selfEmployedPlanDeduction,
  );
  return parts.wages + parts.alimonyReceived + earnings;
}

/*
 * Line 19a: "California AGI (line 27, column E) (without the alimony
 * deduction) ÷ Total AGI (line 27, column D) (without the alimony deduction)"
 * (ca-540nr-sched-ca-inst-2025::sec::line-19a-alimony-paid::b02): line 27 with
 * line 19a added back, in each column.
 */
export function withoutAlimony(line27: number, line19a: number): number {
  return line27 + line19a;
}
