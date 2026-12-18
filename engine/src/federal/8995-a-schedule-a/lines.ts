/*
 * Schedule A (Form 8995-A), Part I: the applicable percentage of a specified
 * service trade or business (SSTB) when taxable income is in the phase-in range.
 * "Complete Schedule A only if your trade or business is a SSTB and your taxable
 * income is more than $197,300 but not $247,300 ($394,600 and $494,600 if married
 * filing jointly)" (irs-8995a-inst-2025::sec::schedule-a-form-8995-a-specified-service::b01).
 * Pure arithmetic; the bindings read the columns from Form 8995-A's Part I.
 */

import { roundDollars } from "../../money.js";
import { partIBusinesses, qbiLimits } from "../8995-a/lines.js";
import {
  QBI_PHASE_SCALE,
  qbiPhaseRatioScaled,
  sstbApplicableAmount,
  sstbApplicablePercentScaled,
} from "../qbi/core.js";
import type { QbiBusiness, QbiFilingInfo } from "../qbi/filingInfo.js";
import { taxableIncomeBeforeQbi, type QbiLimits } from "../qbi/lines.js";

/* The columns A, B and C; Form 8995-A Part I has the same three. */
export const SCHEDULE_A_COLUMNS = ["a", "b", "c"] as const;
export type ScheduleAColumn = (typeof SCHEDULE_A_COLUMNS)[number];

/*
 * Line 9 keeps five decimal places, the same scale as Form 8995-A line 24 (its
 * phase-in percentage, PHASE_IN_SCALE in 8995-a/bindings.ts); the instructions
 * give no rounding rule (QUESTIONS.md).
 */
export const RATIO_SCALE = QBI_PHASE_SCALE;

/* More than the threshold but not more than the threshold plus the range (::specified-service::b01). */
export function inPhaseInRange(taxableIncome: number, limits: QbiLimits): boolean {
  return taxableIncome > limits.threshold && taxableIncome <= limits.threshold + limits.range;
}

/* Line 9, scaled: line 7 / line 8, rounded to five places. */
export function phaseInRatioScaled(overThreshold: number, range: number): number {
  if (overThreshold >= 0 && Number.isInteger(overThreshold) && Number.isInteger(range)) {
    return qbiPhaseRatioScaled(overThreshold, range);
  }
  return roundDollars((overThreshold * RATIO_SCALE) / range);
}

/*
 * Line 10, scaled: 100% less line 9. The statute's applicable percentage is "100
 * percent reduced (not below zero)" (usc-26-2025::sec::s199a::d-3-B); in the
 * range line 9 is never above 100%.
 */
export function applicablePercentScaled(ratioScaled: number): number {
  return sstbApplicablePercentScaled(ratioScaled);
}

/* Lines 11, 12 and 13: an amount times line 10, to the nearest dollar. */
export function applicableAmount(amount: number, applicableScaled: number): number {
  if (amount >= 0 && Number.isInteger(amount) && Number.isInteger(applicableScaled)) {
    return sstbApplicableAmount(amount, applicableScaled);
  }
  return roundDollars((amount * applicableScaled) / RATIO_SCALE);
}

/* Line 9 as printed: a decimal ("0.7377"); the form prints no "%" after it. */
export const ratioText = (scaled: number) => String(scaled / RATIO_SCALE);

/* Line 10 as printed: a percentage ("26.23"); the form prints "%" after the box. */
export const percentText = (scaled: number) => String((scaled * 100) / RATIO_SCALE);

/* One column's inputs (lines 2 to 4) and the shared lines 5 to 8. */
export interface ScheduleAInputs {
  qbi: number;
  w2Wages: number;
  ubia: number;
  taxableIncome: number;
  limits: QbiLimits;
}

export interface ScheduleALines {
  line7: number;
  line9: string;
  line10: string;
  line11: number;
  line12: number;
  line13: number;
}

/* Lines 7 and 9 to 13 for one column, from whole-dollar lines 2 to 5. */
export function scheduleALines(inputs: ScheduleAInputs): ScheduleALines {
  const line7 = inputs.taxableIncome - inputs.limits.threshold;
  const ratio = phaseInRatioScaled(line7, inputs.limits.range);
  const applicable = applicablePercentScaled(ratio);
  return {
    line7,
    line9: ratioText(ratio),
    line10: percentText(applicable),
    line11: applicableAmount(inputs.qbi, applicable),
    line12: applicableAmount(inputs.w2Wages, applicable),
    line13: applicableAmount(inputs.ubia, applicable),
  };
}

type ColumnInfo = Pick<QbiFilingInfo, "filingStatus" | "mustFile" | "qbiBusinesses">;

/*
 * The businesses in Schedule A's columns: the SSTBs among Form 8995-A's Part I
 * columns, when taxable income before the QBI deduction is in the phase-in range.
 * Empty when no business is an SSTB or the income is outside the range (above it,
 * Part I leaves the SSTB off: qualifiedBusinesses). Undefined while the income or a
 * specified-service answer is missing.
 */
export function scheduleABusinesses(
  form: Record<string, unknown>,
  info: ColumnInfo,
): QbiBusiness[] | undefined {
  const partI = partIBusinesses(form, info);
  if (!partI) return undefined;
  if (partI.every((business) => business.specifiedService === false)) return [];
  const limits = qbiLimits(info);
  const income = taxableIncomeBeforeQbi(form, info);
  if (!limits || income === undefined) return undefined;
  if (!inPhaseInRange(income, limits)) return [];
  if (partI.some((business) => business.specifiedService === undefined)) return undefined;
  return partI.filter((business) => business.specifiedService === true);
}

/* The Schedule A column of a Part I business (first three SSTBs); undefined when past column C or waiting. */
export function scheduleAColumnOf(
  form: Record<string, unknown>,
  info: ColumnInfo,
  business: QbiBusiness,
): ScheduleAColumn | undefined {
  const index = scheduleABusinesses(form, info)?.findIndex(
    (each) => each.factKey === business.factKey,
  );
  return index === undefined || index < 0 || index >= SCHEDULE_A_COLUMNS.length
    ? undefined
    : SCHEDULE_A_COLUMNS[index];
}
