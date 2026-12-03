/*
 * One fact per person with a Roth IRA distribution that is not qualified (1099-R
 * code J or T): the answers Form 8606 Part III needs that no 1099-R prints. The
 * taxpayer states them, from last year's Form 8606 and their records.
 */

import {
  hasDistributionCode,
  type RetirementDistributionFactValue,
} from "./retirementDistribution.js";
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

/*
 * The answers as Part III reads them: the fact, with the person's answer to
 * "a Roth IRA contribution for 2020 or earlier", a fact of its own (below).
 * Line 20 needs it: "and you made a contribution ... to a Roth IRA for any
 * year from 1998 through 2020" (irs-8606-inst-2025::sec::line-20::b01); Roth
 * IRAs began in 1998, so the two questions are one.
 */
export interface RothIraAnswers extends RothIraFactValue {
  contributionFor2020OrEarlier?: boolean;
}

/* The fact, or undefined when it is missing or a field is not an amount (Cade asks again). */
export function readRothIraFact(
  factByKey: ReadonlyMap<string, unknown>,
  owner: IraOwner,
): RothIraAnswers | undefined {
  const value = factByKey.get(makeRothIraFactKey(owner));
  if (typeof value !== "object" || value === null) return undefined;
  const fields = value as Record<string, unknown>;
  if (!AMOUNT_FIELDS.every((field) => isAmount(fields[field]))) return undefined;
  return {
    ...(value as RothIraFactValue),
    contributionFor2020OrEarlier: readRothContributionFor2020OrEarlier(factByKey, owner),
  };
}

/*
 * A boolean per person with a Roth IRA distribution coded T: "Distribution
 * code T is shown in box 7 of Form 1099-R and you made a contribution
 * (including a conversion) to a Roth IRA for 2020 or an earlier year" (enter
 * -0- on line 4b, without Form 8606: irs-1040-inst-2025::sec::attach-form-s-1099-r-to::b02).
 * Code T says the person reached 59½, died or is disabled, and the payer does
 * not know whether the 5-year period is met (irs-1099r-inst-2025); a first
 * contribution for 2020 or earlier meets it (usc-26-2025::sec::s408a::d-2-B).
 */
export function makeRothContributionFor2020OrEarlierKey(owner: IraOwner): string {
  return `retirement.roth_ira.${owner}.contribution_for_2020_or_earlier`;
}

export function readRothContributionFor2020OrEarlier(
  factByKey: ReadonlyMap<string, unknown>,
  owner: IraOwner,
): boolean | undefined {
  const value = factByKey.get(makeRothContributionFor2020OrEarlierKey(owner));
  return typeof value === "boolean" ? value : undefined;
}

/*
 * A code T row whose owner answered yes: a qualified distribution, so not on
 * Form 8606 line 19 (irs-8606-inst-2025::sec::line-19::b01, exclusions 4 and 7)
 * and 0 on Form 1040 line 4b.
 */
export function isQualifiedCodeT(
  row: RetirementDistributionFactValue,
  factByKey: ReadonlyMap<string, unknown>,
): boolean {
  return (
    hasDistributionCode(row, ["T"]) &&
    !hasDistributionCode(row, ["J"]) &&
    readRothContributionFor2020OrEarlier(factByKey, row.owner ?? "taxpayer") === true
  );
}
