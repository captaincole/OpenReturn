/*
 * The 180-day period of a deferral: "the investment in the QOF must have
 * occurred within the 180-day period beginning on the date the deferred gain
 * was realized" (irs-8949-inst-2025::sec::how-to-report-an-election-to-defer-tax-on::b02);
 * "during the 180-day period beginning on the date of such sale or exchange"
 * (26 U.S.C. 1400Z-2(a)(1)(A)). The first day is day 1, so the last is the
 * 179th day after it.
 */

import { isIsoDate, type QofInvestmentFactValue, type QofPeriodStarts } from "../../facts/index.js";

const LAST_DAY_AFTER_START = 179;
const MS_PER_DAY = 86_400_000;

const COLUMNS = [
  ["shortTerm", "short-term"],
  ["longTerm", "long-term"],
] as const;

/* Whole days from one YYYY-MM-DD date to another; negative when `to` is earlier. */
function daysFrom(from: string, to: string): number {
  return (Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / MS_PER_DAY;
}

/* The columns that defer a gain: the ones that need a period. */
export function deferredColumns(value: QofInvestmentFactValue) {
  return COLUMNS.filter(([column]) => (value.deferredGain?.[column] ?? 0) > 0);
}

/* A deferral whose stated period does not hold the date of the investment, or undefined. */
export function periodGap(
  value: QofInvestmentFactValue,
  starts: QofPeriodStarts | undefined,
): string | undefined {
  if (starts === undefined) return undefined;
  for (const [column, words] of deferredColumns(value)) {
    const start = starts[column];
    if (start === undefined) continue;
    if (!isIsoDate(start)) return `a ${words} period start that is not a date (YYYY-MM-DD)`;
    const days = daysFrom(start, value.dateAcquired);
    if (days < 0 || days > LAST_DAY_AFTER_START) {
      return `a date acquired (${value.dateAcquired}) outside the 180-day period of its ${words} gain, which begins on ${start}: the gain cannot be deferred (26 U.S.C. 1400Z-2(a)(1)(A))`;
    }
  }
  return undefined;
}

/* A column that defers a gain and has no stated start. */
export function lacksPeriodStart(
  value: QofInvestmentFactValue,
  starts: QofPeriodStarts | undefined,
): boolean {
  return deferredColumns(value).some(([column]) => starts?.[column] === undefined);
}
