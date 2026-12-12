import type {
  Section1256CarrybackFactValue,
  Section1256Fact,
  Section1256StatementFactValue,
} from "../../facts/index.js";
import { atLeast, roundDollars, sum, sumOrBlank } from "../../money.js";
import type { FilingStatus } from "../../values.js";

/*
 * Lines 8 and 9: 40% short term, 60% long term, however long the contracts
 * were held (irs-6781-form-2025::sec::face-part-i::b01;
 * irs-6781-form-2025::sec::mark-to-market-rules::b01).
 */
export const SHORT_TERM_SHARE = 0.4;
export const LONG_TERM_SHARE = 0.6;

/* Line 1 prints three rows (the blank form). The instructions give no continuation statement. */
export const LINE_1_ROW_COUNT = 3;

/*
 * Box 11 of a 1099-B is the aggregate profit or (loss), figured from boxes 8,
 * 9 and 10 (irs-1099b-inst-2025::sec::box-11-aggregate-profit-or-loss-on-contracts::b01, b02).
 * Line 1 takes box 11 (irs-6781-form-2025::sec::specific-instructions::b01).
 * With no box 11: box 8 (realized in 2025) − box 9 (open at the end of 2024,
 * already taxed last year) + box 10 (open at the end of 2025), the formula of
 * Pub. 550 (2010), Emily Jones: (11,000) − 1,000 + 27,000 = 15,000. A blank box counts as 0.
 */
export function aggregateProfitOrLoss(boxes: Section1256StatementFactValue): number {
  if (typeof boxes.box11 === "number") return boxes.box11;
  return sum(boxes.box8) - sum(boxes.box9) + sum(boxes.box10);
}

/* One row of line 1: column (a) and the gain (positive) or loss (negative). */
export interface Line1Row {
  account: string;
  amount: number;
  /* The row is a Form 1099-B (boxes 8–11): box B or E of Form 8949 when every row is (plan.ts). */
  fromForm1099B?: boolean;
}

/* Column (a): "Form 1099-B" and the broker's name; else the contract's description. */
export function line1Row(fact: Section1256Fact): Line1Row {
  if (fact.kind === "statement") {
    return {
      account: `Form 1099-B, ${fact.value.brokerName}`,
      amount: aggregateProfitOrLoss(fact.value),
      fromForm1099B: true,
    };
  }
  return { account: fact.value.description, amount: fact.value.gainOrLoss };
}

/*
 * Columns (b) (Loss) and (c) Gain of one row, in whole dollars. A loss goes in
 * column (b) as a positive amount: line 2 prints column (b) inside printed
 * parentheses, and line 3 combines the two columns. A row of 0 prints 0 in (c).
 */
export function line1Columns(amount: number): { loss?: number; gain?: number } {
  const dollars = roundDollars(amount);
  return dollars < 0 ? { loss: -dollars } : { gain: dollars };
}

export interface PartIResult {
  line2Loss?: number;
  line2Gain?: number;
  line3: number;
  line5: number;
  line6?: number;
  line7: number;
  line8: number;
  line9: number;
}

/* "Multiply line 7 by …": nearest dollar; || 0 keeps a -0 off the form. */
export const shareOf = (amount: number, share: number): number => roundDollars(amount * share) || 0;

/*
 * Part I from the line 1 amounts (every row, also rows the form has no room for),
 * and line 4 (blank counts as 0), with box D unchecked.
 * Line 6: skipped when line 5 is a net gain ("If line 5 shows a net gain, skip
 * line 6", face-part-i::b01); else -0- ("If you didn't check box D, enter -0-").
 * A checked box D is a gap before Part I is figured (line6Of).
 */
export function partI(amounts: ReadonlyArray<number>, line4?: number): PartIResult {
  const columns = amounts.map(line1Columns);
  const line2Loss = sumOrBlank(...columns.map((column) => column.loss));
  const line2Gain = sumOrBlank(...columns.map((column) => column.gain));
  const line3 = sum(line2Gain) - sum(line2Loss);
  const line5 = line3 + sum(line4);
  const line6 = line5 > 0 ? undefined : 0;
  const line7 = line5 + sum(line6);
  return {
    line2Loss,
    line2Gain,
    line3,
    line5,
    line6,
    line7,
    line8: shareOf(line7, SHORT_TERM_SHARE),
    line9: shareOf(line7, LONG_TERM_SHARE),
  };
}

/*
 * Box D: "Your net section 1256 contracts loss is the smaller of: The excess of
 * your losses from section 1256 contracts over the total of (a) your gains from
 * section 1256 contracts plus (b) $3,000 ($1,500 if married filing separately),
 * or ..." the carryovers to 2026 (irs-6781-form-2025::sec::box-c-mixed-straddle-account::b02).
 * The engine figures the first limit only. The second is "The total you would
 * figure as your short-term and long-term capital loss carryovers to 2026 if
 * line 6 of Form 6781 were zero", on "a separate Schedule D (Form 1040) and
 * Capital Loss Carryover Worksheet" (b02): a second Schedule D and taxable
 * income with line 6 at 0, which the engine does not figure. So a carryback is
 * a gap (QUESTIONS.md, question 1 and the proposal).
 */
export const CAPITAL_LOSS_ALLOWANCE = 3000;
export const CAPITAL_LOSS_ALLOWANCE_MFS = 1500;

export function netSection1256ContractsLoss(line5: number, status: FilingStatus): number {
  const allowance =
    status === "married_filing_separately" ? CAPITAL_LOSS_ALLOWANCE_MFS : CAPITAL_LOSS_ALLOWANCE;
  return atLeast(0, -line5 - allowance);
}

/*
 * Line 6 with box D unchecked: the amount (blank when skipped), or why line 6
 * waits or is a gap. Box D checked is always a gap (the second limit above).
 */
export type Line6 =
  | { kind: "amount"; amount?: number }
  | { kind: "waits"; asks: boolean }
  | { kind: "gap"; reason: string };

const NO_ELECTION: Line6 = { kind: "amount", amount: 0 };

const SECOND_LIMIT_GAP =
  'Box D is checked, but the carryback can be no more than "the total you would figure as your short-term and long-term capital loss carryovers to 2026 if line 6 of Form 6781 were zero" (irs-6781-form-2025::sec::box-c-mixed-straddle-account::b02), from a separate Schedule D and Capital Loss Carryover Worksheet that the engine does not figure, so line 6 needs a preparer.';

/*
 * "Make the election by checking box D and entering the amount to be carried
 * back on line 6" (box-c-mixed-straddle-account::b03). With a net gain line 6 is
 * skipped; with no net section 1256 contracts loss there is nothing to elect.
 * asks: the box D answer is what line 6 waits for: a no computes line 6 as -0-.
 */
export function line6Of(
  line5: number,
  status: FilingStatus | undefined,
  answer: Section1256CarrybackFactValue | undefined,
): Line6 {
  if (line5 > 0) return { kind: "amount" };
  if (answer?.elects === false) return NO_ELECTION;
  if (status === undefined) {
    return -line5 > CAPITAL_LOSS_ALLOWANCE_MFS ? { kind: "waits", asks: false } : NO_ELECTION;
  }
  const netLoss = netSection1256ContractsLoss(line5, status);
  if (netLoss === 0) return NO_ELECTION;
  if (answer === undefined) return { kind: "waits", asks: true };
  const amount = roundDollars(answer.amount);
  if (amount !== undefined && amount > netLoss) {
    return {
      kind: "gap",
      reason: `The loss to carry back (${amount}) is more than the net section 1256 contracts loss the engine figures (${netLoss}: the losses over the gains plus the $3,000 or $1,500 allowance), so line 6 needs a preparer.`,
    };
  }
  return { kind: "gap", reason: SECOND_LIMIT_GAP };
}
