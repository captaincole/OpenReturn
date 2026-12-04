/*
 * Form 8606 Part III, Distributions From Roth IRAs, for one person, from the
 * code J and T 1099-Rs and the Roth IRA answers (facts/kinds/rothIra.ts). Form
 * 1040 line 4b reads line 25c before Form 8606 is evaluated.
 */

import {
  hasDistributionCode,
  isQualifiedCodeT,
  type RetirementDistributionFactValue,
  type RothIraAnswers,
  type TraditionalIraFactValue,
} from "../../facts/index.js";
import { atLeast, roundDollars, sum } from "../../money.js";

/* irs-8606-inst-2025::sec::line-20::b01: at most $10,000 of qualified first-time homebuyer expenses. */
const HOMEBUYER_LIMIT = 10000;
/* Roth IRA distributions that are not qualified (code Q is qualified). */
export const NONQUALIFIED_ROTH_CODES = ["J", "T"];

/*
 * The Roth IRA rows of Part III: codes J and T, less a code T row whose owner
 * made a Roth IRA contribution for 2020 or earlier (isQualifiedCodeT). Forms
 * 1040, 8606 and 5329 all take the rows from here.
 */
export const partIIIRows = (
  rows: RetirementDistributionFactValue[],
  factByKey: ReadonlyMap<string, unknown>,
) =>
  rows.filter(
    (row) => hasDistributionCode(row, NONQUALIFIED_ROTH_CODES) && !isQualifiedCodeT(row, factByKey),
  );

export interface PartIIIFigures {
  line19: number;
  line20: number;
  line21: number;
  line22: number | undefined;
  line23: number | undefined;
  line24: number | undefined;
  line25a: number | undefined;
  /* Undefined with no Form 8915-F Roth IRA distribution. */
  line25b?: number;
  line25c: number | undefined;
  /* The 2025 Line 25c Worksheet, when a repayment of a line 19 distribution was made. */
  worksheet?: Line25cWorksheet;
  /* Line 20 waits for the answer on a Roth IRA contribution for 1998 through 2020: lines 20–25c are blank. */
  line20Waits?: boolean;
}

/* The 2025 Line 25c Worksheet (irs-8606-inst-2025::sec::2025-line-25c-worksheet-2::b01–b02). */
export interface Line25cWorksheet {
  line1: number;
  line2: number;
  line3: number;
  /* Line 25c. */
  line4: number;
  /* The basis adjustment for the next Form 8606 with Part III: blank unless line 3 is more than line 2. */
  line5?: number;
}

/*
 * Line 2 is line 25a less line 25b; line 3 the repayments; line 4, line 25c,
 * is line 2 less line 3, at least 0; line 5 is what line 3 has over line 2.
 * Undefined when the worksheet's question is No (no repayment).
 */
export function line25cWorksheet(
  line19: number,
  line25a: number,
  line25b: number,
  repaid: number,
): Line25cWorksheet | undefined {
  const line3 = roundDollars(repaid);
  if (line3 <= 0) return undefined;
  const line2 = line25a - line25b;
  const line4 = atLeast(0, line2 - line3);
  return { line1: line19, line2, line3, line4, line5: line3 > line2 ? line3 - line2 : undefined };
}

/* Line 16 of the person's 2025 Form 8606: the amount converted to a Roth IRA (line 8 with Part I). */
export function line16Of(ira: TraditionalIraFactValue | undefined): number {
  return roundDollars(ira?.convertedToRoth ?? 0);
}

/*
 * Line 20: the expenses, at most $10,000 less the earlier first-time homebuyer
 * distributions (irs-8606-inst-2025::sec::line-20::b01).
 */
export function line20Of(expenses: number, priorDistributions: number): number {
  return roundDollars(Math.min(atLeast(0, HOMEBUYER_LIMIT - priorDistributions), expenses));
}

/*
 * Line 20 (irs-8606-inst-2025::sec::line-20::b01): the expenses only "if ...
 * you made a contribution (including a conversion or a rollover from a
 * qualified retirement plan) to a Roth IRA for any year from 1998 through
 * 2020"; else 0. Undefined while that answer is missing and expenses are stated.
 */
function line20With(roth: RothIraAnswers): number | undefined {
  const expenses = roth.firstTimeHomebuyerExpenses ?? 0;
  if (!(expenses > 0)) return 0;
  const answer = roth.contributionFor2020OrEarlier;
  if (answer === undefined) return undefined;
  return answer ? line20Of(expenses, roth.priorFirstTimeHomebuyerDistributions ?? 0) : 0;
}

/*
 * Line 25b: "If all your distributions in 2025 from Roth IRAs are qualified
 * disaster distributions, enter the amount from line 25a on line 25b ...
 * multiply the amount on line 25a by a fraction. The numerator of the fraction
 * is your total qualified disaster distributions, and the denominator is the
 * amount from Form 8606, line 21" (irs-8606-inst-2025::sec::line-25b::b01–b02).
 */
function line25bOf(line25a: number, line21: number, qualifiedDisaster: number): number {
  if (line21 <= 0) return 0;
  return roundDollars((line25a * Math.min(qualifiedDisaster, line21)) / line21);
}

/* Line 19: the box 1 total of the rows less what the answers leave off it, at least 0. */
export function line19Of(rows: RetirementDistributionFactValue[], roth: RothIraAnswers): number {
  const gross = sum(...rows.map((row) => row.box1));
  return roundDollars(atLeast(0, gross - (roth.notOnLine19 ?? 0)));
}

/* Line 19 of 0: Part III is not completed and line 25c, the taxable amount, is 0. */
function noPartIII(): PartIIIFigures {
  return {
    line19: 0,
    line20: 0,
    line21: 0,
    line22: undefined,
    line23: undefined,
    line24: undefined,
    line25a: undefined,
    line25c: 0,
  };
}

/*
 * Lines 19–25c. Line 19 is the box 1 total of the person's code J and T
 * 1099-Rs less what the answers leave off it (irs-8606-inst-2025::sec::line-19::b01–b02:
 * rollovers, returned contributions and the other listed exclusions). Line 23
 * of zero or less skips lines 24 and 25 (the form's text). Line 25b takes the
 * person's Form 8915-F Roth IRA qualified disaster distributions; without
 * them it is blank and line 25c is line 25a. `line16` is the person's 2025
 * Roth conversion (this year's line 16, from `line16Of`), which line 24 adds;
 * Form 5329 reads only lines 20 and 23 and does not pass it (QUESTIONS.md 9).
 */
export function partIIIFigures(
  rows: RetirementDistributionFactValue[],
  roth: RothIraAnswers,
  qualifiedDisaster?: number,
  line16 = 0,
): PartIIIFigures {
  const line19 = line19Of(rows, roth);
  // "If zero, don't complete Part III; your Roth IRA distribution(s) isn't taxable" (line-19::b02).
  if (line19 === 0) return noPartIII();
  const homebuyer = line20With(roth);
  if (homebuyer === undefined) return waitingForLine20(line19);
  const line20 = homebuyer;
  const line21 = atLeast(0, line19 - line20);
  // Line 22 adds line 5 of an earlier Line 25c Worksheet (irs-8606-inst-2025::sec::line-22::b01).
  const line22 =
    roth.contributionBasis === undefined
      ? undefined
      : roundDollars(roth.contributionBasis + (roth.earlierWorksheetBasis ?? 0));
  const line23 = line22 === undefined ? undefined : atLeast(0, line21 - line22);
  if (line23 === undefined || line23 === 0)
    return {
      line19,
      line20,
      line21,
      line22,
      line23,
      line24: undefined,
      line25a: undefined,
      line25c: line23,
    };
  /*
   * Line 24 includes "line 16 of your 2001 through 2025 Forms 8606"
   * (irs-8606-inst-2025::sec::line-24::b01), and the chart adds "line 16 of
   * your 2025 Form 8606" too (irs-8606-inst-2025::sec::table-2-for-line-3-above::b02):
   * the stated basis is from before 2025, and this year's conversion is added.
   */
  const line24 =
    roth.conversionAndRolloverBasis === undefined
      ? undefined
      : roundDollars(roth.conversionAndRolloverBasis) + line16;
  const line25a = line24 === undefined ? undefined : atLeast(0, line23 - line24);
  const line25b =
    line25a === undefined || qualifiedDisaster === undefined
      ? undefined
      : line25bOf(line25a, line21, qualifiedDisaster);
  const worksheet =
    line25a === undefined
      ? undefined
      : line25cWorksheet(
          line19,
          line25a,
          line25b ?? 0,
          roth.repaymentsOfRepayableDistributions ?? 0,
        );
  // The repayment reduction is the worksheet's line 4 (line-25c-worksheet-2::b02).
  const line25c =
    worksheet?.line4 ?? (line25a === undefined ? undefined : line25a - (line25b ?? 0));
  return { line19, line20, line21, line22, line23, line24, line25a, line25b, line25c, worksheet };
}

/* Lines 20 through 25c wait for the line 20 answer (line20With); line 21 is not known yet. */
function waitingForLine20(line19: number): PartIIIFigures {
  return {
    line19,
    line20: 0,
    line21: line19,
    line22: undefined,
    line23: undefined,
    line24: undefined,
    line25a: undefined,
    line25c: undefined,
    line20Waits: true,
  };
}
