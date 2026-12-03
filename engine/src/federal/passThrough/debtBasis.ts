/*
 * Form 7203 Part II, the shareholder's debt basis, one column for each loan
 * (irs-7203-inst-2025::sec::part-ii::b01 to ::line-34::b01). basis.ts runs the
 * steps in the form's order: the loans before any loss (lines 16 to 27), then
 * the losses and nondeductible expenses above stock basis (lines 28 to 31),
 * then the gain on a repayment (lines 32 to 34). Amounts are whole dollars.
 */

import type { K1HoldingFactValue, ShareholderLoan, StockBasisAnswers } from "../../facts/index.js";
import { atLeast, prorateDollars, roundDollars, roundToPlaces, sum } from "../../money.js";

/* Line 25 holds a ratio; the instructions give no places, so four (federal/7203/QUESTIONS.md). */
export const REPAYMENT_RATIO_PLACES = 4;

/* The answers for one loan: Section A's lines 16, 17 and 19, and line 21. */
export interface LoanAnswer {
  /* Undefined when the holding gives one total for all loans (the older answers). */
  kind?: ShareholderLoan["kind"];
  line16: number;
  line17: number;
  line19: number;
  line21: number;
}

/* One column (a) to (c) of Part II. */
export interface DebtColumn {
  kind?: ShareholderLoan["kind"];
  line16: number;
  line17: number;
  line18: number;
  line19: number;
  line20: number;
  line21: number;
  line22: number;
  line23: number;
  line24: number;
  /* Line 24 divided by line 18; only with a repayment (line 19 above 0). */
  line25?: number;
  line26: number;
  line27: number;
  line28: number;
  line29: number;
  line30: number;
  line31: number;
  line32: number;
  line33: number;
  line34: number;
}

/* Column (d), the total of every loan; line 25 has no total (its box is shaded). */
export type DebtBasisLines = Omit<DebtColumn, "kind" | "line25">;

/* Lines 16 to 27 of one loan, before any loss or nondeductible expense. */
export type DebtBeforeLosses = Omit<DebtColumn, "line28" | "line29" | "line30" | "line31">;

/* Which fact a missing loan answer belongs to: the holding's one total, or the Form 7203 answers. */
export type LoanFact = "holding" | "stockBasis";

export type LoanAnswers = LoanAnswer[] | { waitingOn: LoanFact } | { gap: string } | undefined;

/*
 * An open account above this balance at the end of the prior year is a formal
 * note for the gain on a repayment: "Any debt that exceeded $25,000 at the end
 * of the prior year is treated as a formal note for purposes of calculating
 * the gain on loan repayment" (irs-7203-inst-2025::sec::line-17::b01).
 */
export const OPEN_ACCOUNT_NOTE_ABOVE = 25000;

/*
 * An open account's advances and repayments are netted at the end of the
 * year: a net advance is line 17, a net repayment line 19 (::line-17::b01,
 * ::line-19::b02, Regulations section 1.1367-2(d)(2)). Line 16 is the balance
 * at the end of the prior year; above $25,000 the account is not netted, so
 * each repayment is its own line 19 amount, as for a formal note.
 */
function answerOf(loan: ShareholderLoan): LoanAnswer {
  const advanced = roundDollars(loan.newLoans ?? 0);
  const repaid = roundDollars(loan.principalRepaid ?? 0);
  const line16 = roundDollars(loan.balanceAtStart);
  const netted = loan.kind === "open_account" && line16 <= OPEN_ACCOUNT_NOTE_ABOVE;
  return {
    kind: loan.kind,
    line16,
    line17: netted ? atLeast(0, advanced - repaid) : advanced,
    line19: netted ? atLeast(0, repaid - advanced) : repaid,
    line21: roundDollars(loan.debtBasisAtStart),
  };
}

/*
 * The loans of the answers' list; one loan takes the K-1's repayment when the
 * list states none. A stated repayment that an open account's netting turns
 * into 0 is still stated: its line 19 stays 0.
 */
function listedLoans(loans: ShareholderLoan[], repaidOnK1: number): LoanAnswers {
  const answers = loans.map(answerOf);
  const stated = loans.some((loan) => (loan.principalRepaid ?? 0) > 0);
  if (repaidOnK1 <= 0 || stated) return answers;
  if (answers.length !== 1) return { waitingOn: "stockBasis" };
  return [{ ...answers[0], line19: repaidOnK1 }];
}

/*
 * The holding's older answers: one total for all of the loans, read as one
 * loan of no stated kind, repaid by the K-1's box 16 code E. A repayment with
 * no loan anywhere asks for the loans, and so do loans on the K-1's item I
 * that no answer states: "You must complete this section if you have
 * personally loaned money to the corporation" (irs-7203-inst-2025::sec::part-ii::b01).
 * An owner who states no loans on the holding is believed.
 */
function totalLoan(
  holding: K1HoldingFactValue | undefined,
  repaidOnK1: number,
  loansOnK1: boolean,
): LoanAnswers {
  const line16 = roundDollars(holding?.loanBalanceAtStart ?? 0);
  const line17 = roundDollars(holding?.newLoans ?? 0);
  const debtAtStart = holding?.debtBasisAtStart;
  const stated = [holding?.loanBalanceAtStart, holding?.newLoans, debtAtStart].some(
    (answer) => answer !== undefined,
  );
  if (line16 + line17 === 0 && (debtAtStart ?? 0) === 0) {
    return repaidOnK1 > 0 || (loansOnK1 && !stated) ? { waitingOn: "stockBasis" } : undefined;
  }
  if (debtAtStart === undefined) return { waitingOn: "holding" };
  return [{ line16, line17, line19: repaidOnK1, line21: roundDollars(debtAtStart) }];
}

/* A loan whose answers cannot be right, or undefined. */
function loanGap(loans: LoanAnswer[]): string | undefined {
  const index = loans.findIndex(
    (loan) => loan.line21 > loan.line16 || loan.line19 > loan.line16 + loan.line17,
  );
  if (index < 0) return undefined;
  return `loan ${index + 1}: the debt basis at the start is more than the balance, or the repayment is more than the balance and the new loans (Form 7203 lines 16 to 21).`;
}

/*
 * Each loan's answers (the Form 7203 answers' list, else the holding's one
 * total), the fact a missing answer belongs to, or the gap of answers that
 * cannot be right; undefined when the shareholder has no loans.
 */
export function loanAnswersOf(
  owner: { holding?: K1HoldingFactValue; stockBasis?: StockBasisAnswers },
  repaidOnK1: number,
  loansOnK1 = false,
): LoanAnswers {
  const listed = owner.stockBasis?.loans;
  const loans =
    listed && listed.length > 0
      ? listedLoans(listed, repaidOnK1)
      : totalLoan(owner.holding, repaidOnK1, loansOnK1);
  if (!Array.isArray(loans)) return loans;
  const gap = loanGap(loans);
  return gap ? { gap } : loans;
}

/* Each loan's share of an amount in proportion to its share of the bases (all of it when it covers them). */
const inProportion = (amount: number, bases: number[]) =>
  amount <= 0 ? bases.map(() => 0) : prorateDollars(Math.min(amount, sum(...bases)), bases);

/*
 * Line 23 (irs-7203-inst-2025::sec::line-23::b01, ::line-4::b01): the net
 * increase restores each reduced basis (line 16 less line 21), up to the face
 * of the loan. A loan repaid this year comes first, "to the extent necessary
 * to offset any gain"; the rest goes to each loan "in proportion to its
 * reduced basis" (Regulations section 1.1367-2(c)(2)).
 */
export function restorations(netIncrease: number, loans: LoanAnswer[]): number[] {
  const reduced = loans.map((loan) => atLeast(0, loan.line16 - loan.line21));
  const repaid = reduced.map((amount, index) => (loans[index].line19 > 0 ? amount : 0));
  const outstanding = reduced.map((amount, index) => amount - repaid[index]);
  const first = inProportion(netIncrease, repaid);
  const rest = inProportion(netIncrease - sum(...first), outstanding);
  return first.map((amount, index) => amount + rest[index]);
}

/*
 * Lines 16 to 27 of each loan (Sections A and B to line 27). Line 26 is the
 * repayment times line 25 as printed: "Multiply line 25 by line 19".
 */
export function debtBeforeLosses(loans: LoanAnswer[], netIncrease: number): DebtBeforeLosses[] {
  const restored = restorations(netIncrease, loans);
  return loans.map((loan, index) => {
    const line18 = loan.line16 + loan.line17;
    const line24 = loan.line21 + loan.line17 + restored[index];
    const repaid = loan.line19 > 0 && line18 > 0;
    const line25 = repaid ? roundToPlaces(line24 / line18, REPAYMENT_RATIO_PLACES) : undefined;
    const line26 =
      line25 === undefined ? 0 : Math.min(loan.line19, roundDollars(line25 * loan.line19));
    return {
      kind: loan.kind,
      line16: loan.line16,
      line17: loan.line17,
      line18,
      line19: loan.line19,
      line20: line18 - loan.line19,
      line21: loan.line21,
      line22: loan.line17,
      line23: restored[index],
      line24,
      line25,
      line26,
      line27: line24 - line26,
      line32: loan.line19,
      line33: line26,
      line34: loan.line19 - line26,
    };
  });
}

/*
 * Lines 28 to 31 of each loan. A reduction of debt basis "is prorated to the
 * loans based on the ratio that each individual loan basis bears to the
 * aggregate bases" (::line-30::b01, Regulations section 1.1367-2(b)(3)). The
 * usual order takes line 28 off line 27 first, then line 30 off line 29.
 *
 * DECISION (2026-11-29, by the author, 7203-1): under the section
 * 1.1367-1(g) election the losses come first ("decrease your basis under (4)
 * prior to decreasing your basis under (3)", irs-7203-inst-2025::sec::basis-limitations::b02),
 * not line 28 as "the portion of line 13 ... or line 27" (::line-28::b01)
 * ahead of line 30, because the election is the shareholder's stated order.
 */
export function debtAfterLosses(
  loans: DebtBeforeLosses[],
  line28Total: number,
  line30Total: number,
  lossesFirst: boolean,
): DebtColumn[] {
  const line27 = loans.map((loan) => loan.line27);
  const firstCut = inProportion(lossesFirst ? line30Total : line28Total, line27);
  const left = line27.map((amount, index) => amount - firstCut[index]);
  const secondCut = inProportion(lossesFirst ? line28Total : line30Total, left);
  return loans.map((loan, index) => {
    const line28 = lossesFirst ? secondCut[index] : firstCut[index];
    const line30 = lossesFirst ? firstCut[index] : secondCut[index];
    const line29 = atLeast(0, loan.line27 - line28);
    return { ...loan, line28, line29, line30, line31: atLeast(0, line29 - line30) };
  });
}

const DEBT_TOTAL_LINES = [
  "line16",
  "line17",
  "line18",
  "line19",
  "line20",
  "line21",
  "line22",
  "line23",
  "line24",
  "line26",
  "line27",
  "line28",
  "line29",
  "line30",
  "line31",
  "line32",
  "line33",
  "line34",
] as const satisfies ReadonlyArray<keyof DebtBasisLines>;

/* Column (d): each line added over the loans. */
export function debtTotals(loans: DebtColumn[]): DebtBasisLines {
  return Object.fromEntries(
    DEBT_TOTAL_LINES.map((line) => [line, sum(...loans.map((loan) => loan[line]))]),
  ) as unknown as DebtBasisLines;
}
