/*
 * FTB 3805P line 1 for an early Roth IRA distribution (box 7 code J): "you
 * must generally include on line 1 of form FTB 3805P the amount from your
 * 2025 federal Form 8606, line 19", allocated in order, first to line 20 and to
 * the basis in regular contributions (line 22), which are not subject to the
 * tax, then to the amounts that are: FTB Pub. 1005's line 19 of earlier years
 * and Form 8606 line 25c
 * (ca-3805p-inst-2025::sec::line-1-early-distributions-included-in-income::b05–b07).
 */

import {
  EXCEPTION_AGE_59_AND_A_HALF,
  hasDistributionCode,
  makeRothIraFactKey,
  readRothIraFact,
  readTraditionalIraFact,
  type RetirementDistributionFact,
} from "../../../facts/index.js";
import type { EarlyDistributionRow } from "../../../federal/5329/lines.js";
import {
  line16Of,
  NONQUALIFIED_ROTH_CODES,
  partIIIFigures,
} from "../../../federal/8606/partIII.js";
import { atLeast, sum } from "../../../money.js";
import type { ResolverInputs } from "../../../resolverInputs.js";
import { statedException } from "./exceptions.js";
import type { EarlyDistributionOwner } from "./filingInfo.js";

export const ROTH_IRA_EARLY_CODE = "J";
const SIMPLE_IRA_CODE = "S";

const ROTH_RECAPTURE_GAP =
  "An early Roth IRA distribution goes past the basis in regular contributions while the person has basis in conversions or rollovers (Form 8606 line 24): line 1 then takes the part of Form 8606 line 19 allocated to the taxable part of earlier conversions, from the Roth IRA worksheets of earlier years' FTB Pub. 1005 (ca-3805p-inst-2025::sec::line-1-early-distributions-included-in-income::b06–b07), which no fact gives.";
const ROTH_SIMPLE_SPLIT_GAP =
  "The person's nonqualified Roth IRA distributions come from a Roth SIMPLE IRA in its first 2 years (box 7 code S, 6%) and from other Roth IRAs (2½%), and Form 8606 line 25c is one amount for all of them (ca-3805p-inst-2025::sec::line-2-early-distributions-not-subject-to-additional-tax::b06); the engine does not split it.";

export type RothPart =
  | { status: "none" }
  | { status: "waits"; missingKey: string }
  | { status: "gap"; reason: string }
  | { status: "amount"; amount: number; simpleIra: boolean };

/*
 * The person's line 1 amount from Roth IRAs. With no conversion or rollover
 * basis (line 24 is 0) the part past line 20 and line 22 is the earnings, Form
 * 8606 line 25c. With such basis the allocation needs earlier years'
 * worksheets: a gap. Line 19 counts every code J and T row of the person.
 */
export function rothPart(
  inputs: ResolverInputs,
  owner: EarlyDistributionOwner,
  own: RetirementDistributionFact[],
): RothPart {
  const rows = own
    .map((fact) => fact.distribution)
    .filter((row) => hasDistributionCode(row, NONQUALIFIED_ROTH_CODES));
  if (!rows.some((row) => hasDistributionCode(row, [ROTH_IRA_EARLY_CODE])))
    return { status: "none" };
  const answers = readRothIraFact(inputs.factByKey, owner);
  const waits = { status: "waits", missingKey: makeRothIraFactKey(owner) } as const;
  if (!answers) return waits;
  // Line 24 adds this year's Form 8606 line 16 (irs-8606-inst-2025::sec::line-24::b01).
  const converted = line16Of(readTraditionalIraFact(inputs.factByKey, owner));
  const figures = partIIIFigures(rows, answers, undefined, converted);
  if (figures.line23 === undefined) return waits;
  if (figures.line23 === 0) return { status: "amount", amount: 0, simpleIra: false };
  if (figures.line24 === undefined) return waits;
  if (figures.line24 > 0) return { status: "gap", reason: ROTH_RECAPTURE_GAP };
  /*
   * ::line-2-…::b06: "if any amount on line 3 was a distribution from a SIMPLE
   * IRA received within 2 years …, multiply that amount by 6%". A Roth SIMPLE
   * IRA prints code S with J (irs-1099r-inst-2025::sec::ira-distributions::b05).
   */
  const simple = rows.filter((row) => hasDistributionCode(row, [SIMPLE_IRA_CODE]));
  const amount = figures.line25c ?? 0;
  if (simple.length > 0 && simple.length < rows.length && amount > 0)
    return { status: "gap", reason: ROTH_SIMPLE_SPLIT_GAP };
  return { status: "amount", amount, simpleIra: simple.length > 0 };
}

/* What each of several exceptions takes, in order, when together they may take at most `cap`. */
function takenInOrder(amounts: number[], cap: number): number[] {
  return amounts.map((amount, index) => {
    const before = Math.min(cap, sum(...amounts.slice(0, index)));
    return Math.min(amount, atLeast(0, cap - before));
  });
}

export interface RothRows {
  rows: EarlyDistributionRow[];
  invalidExceptionKeys: string[];
}

/*
 * Line 1's Roth amount as rows. "Generally, for purposes of this form, the
 * same rules that apply to traditional IRAs apply to Roth IRAs"
 * (ca-3805p-inst-2025::sec::d-definitions::b02), so an exception stated for a
 * code J distribution covers part of the amount (line 2), each at most what
 * is left; the rest is a row with no exception. Exception 12 covers all of it
 * when the person was 59½ or older all year (::line-2-…::b03: "code 1, J, or S").
 */
export function rothRows(
  inputs: ResolverInputs,
  own: RetirementDistributionFact[],
  part: { amount: number; simpleIra: boolean },
  over59AndAHalf: boolean,
): RothRows {
  const { amount, simpleIra } = part;
  if (over59AndAHalf) {
    const exception = { number: EXCEPTION_AGE_59_AND_A_HALF, amount };
    return {
      rows: [{ amountInIncome: amount, simpleIraFirstTwoYears: simpleIra, exception }],
      invalidExceptionKeys: [],
    };
  }
  const early = own.filter((fact) => hasDistributionCode(fact.distribution, [ROTH_IRA_EARLY_CODE]));
  const reads = early.map((fact) => statedException(inputs, fact, true));
  const stated = reads.flatMap((read) => (read.exception ? [read.exception] : []));
  const taken = takenInOrder(
    stated.map((exception) => exception.amount),
    amount,
  );
  const excepted: EarlyDistributionRow[] = stated.map((exception, index) => ({
    amountInIncome: taken[index],
    simpleIraFirstTwoYears: simpleIra,
    exception: { number: exception.number, amount: taken[index] },
  }));
  const rest = { amountInIncome: amount - sum(...taken), simpleIraFirstTwoYears: simpleIra };
  return {
    rows: [...excepted, rest],
    invalidExceptionKeys: reads.flatMap((read) => (read.invalidKey ? [read.invalidKey] : [])),
  };
}
