/*
 * One fact per person with a Roth IRA distribution that is not qualified (1099-R
 * code J or T): the answers Form 8606 Part III needs that no 1099-R prints. The
 * taxpayer states them, from last year's Form 8606 and their records.
 */

import type { IraOwner } from "./traditionalIra.js";

export interface RothIraFactValue {
  /* Form 8606 line 19: the part of the distributions rolled over or otherwise left off line 19. */
  notOnLine19?: number;
  /* Line 20: qualified first-time homebuyer expenses (at most $10,000 over a lifetime). */
  firstTimeHomebuyerExpenses?: number;
  /* Line 22: basis in regular Roth IRA contributions. */
  contributionBasis?: number;
  /*
   * Line 24: basis in conversions and in rollovers from qualified plans, as of
   * the end of 2024 (the line 24 chart or the total of earlier conversions),
   * plus 2025 rollovers from a qualified plan. The engine adds this year's
   * Form 8606 line 16 (irs-8606-inst-2025::sec::line-24::b01).
   */
  conversionAndRolloverBasis?: number;
  /*
   * Line 20: the qualified first-time homebuyer distributions of earlier years;
   * line 20 is at most $10,000 less them (irs-8606-inst-2025::sec::line-20::b01). Absent: none.
   */
  priorFirstTimeHomebuyerDistributions?: number;
  /*
   * 2025 Line 25c Worksheet line 3: repayments, within the 3-year repayment
   * period, of the qualified birth or adoption, emergency personal expense,
   * domestic abuse and terminal illness distributions on line 19
   * (irs-8606-inst-2025::sec::2025-line-25c-worksheet-2::b02). The repaid
   * distributions stay on line 19, so not in `notOnLine19`. Absent: none.
   */
  repaymentsOfRepayableDistributions?: number;
  /*
   * Line 22: line 5 of the Line 25c Worksheet of the last earlier Form 8606 with
   * Part III, not yet added to a line 22 (irs-8606-inst-2025::sec::line-22::b01). Absent: none.
   */
  earlierWorksheetBasis?: number;
}

const AMOUNT_FIELDS: Array<keyof RothIraFactValue> = [
  "notOnLine19",
  "firstTimeHomebuyerExpenses",
  "contributionBasis",
  "conversionAndRolloverBasis",
  "priorFirstTimeHomebuyerDistributions",
  "repaymentsOfRepayableDistributions",
  "earlierWorksheetBasis",
];

export function makeRothIraFactKey(owner: IraOwner): string {
  return `retirement.roth_ira.${owner}`;
}

const isAmount = (value: unknown): boolean =>
  value === undefined || (typeof value === "number" && Number.isFinite(value) && value >= 0);

/* The fact, or undefined when it is missing or a field is not an amount (Cade asks again). */
export function readRothIraFact(
  factByKey: ReadonlyMap<string, unknown>,
  owner: IraOwner,
): RothIraFactValue | undefined {
  const value = factByKey.get(makeRothIraFactKey(owner));
  if (typeof value !== "object" || value === null) return undefined;
  const fields = value as Record<string, unknown>;
  return AMOUNT_FIELDS.every((field) => isAmount(fields[field]))
    ? (value as RothIraFactValue)
    : undefined;
}
