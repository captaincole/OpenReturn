/*
 * Schedule J (Form 1118) as a whole: Part I in the order of its lines, then
 * the year-end balances of Parts II to IV. Pure: the inputs are Part I line 1
 * (from Form 1118) and the stated balances.
 */

import {
  FORM_1118_SCHEDULE_J_COLUMNS as COLUMNS,
  type Form1118ScheduleJAmounts as Amounts,
  type Form1118ScheduleJColumn as Column,
  type Form1118LossAccount,
} from "../../facts/index.js";
import { atLeast, sum } from "../../money.js";
import {
  amountIn,
  columnSums,
  combined,
  domesticLossRecapture,
  domesticLosses,
  foreignLossRecapture,
  overallForeignLosses,
  separateLimitationLosses,
  type Grid,
  type Line,
} from "./lines.js";
import {
  currentAllocations,
  nettedBalances,
  recharacterizedIncome,
  yearEndBalances,
} from "./recharacterization.js";

export type LossAccounts = Partial<Record<Column, Form1118LossAccount>>;

export interface ScheduleJInputs {
  line1: Line;
  priorBalances: Grid;
  foreignLossAccounts: LossAccounts;
  domesticLossAccounts: LossAccounts;
  foreignLossPercentage: number;
  domesticLossPercentage: number;
}

/* One column of Part III or Part IV, by line number; amounts in parentheses on the form are positive here. */
export type AccountLines = Record<string, number | undefined>;

export interface ScheduleJLines {
  line1: Line;
  line2: Grid;
  line3: Line;
  line4: Line;
  line5: Line;
  line6: Line;
  line7: Line;
  line8: Line;
  line9: Grid;
  line10: Line;
  line11: Amounts;
  partII: Grid;
  partIII: Partial<Record<Column, AccountLines>>;
  partIV: Partial<Record<Column, AccountLines>>;
}

/*
 * DECISION (2026-11-29, by the author, 1118-schedule-j-2): the balance an
 * account can recapture is its line 1 amount, less a stated reduction other
 * than recapture that the additions do not cover. Line 7 names "the balance
 * in the applicable overall foreign loss account (the applicable line 1
 * amount in Part III)" (irs-1118-schj-inst-2025::sec::line-7::b02), and line
 * 10 "the applicable column(s) in Part IV, line 1" (::line-10::b01). Part III
 * sends the reader to "Regulations section 1.904(f)-1(e) for a list of
 * possible reductions (including recapture)" (::lines-2-3-and-4::b01), and
 * that list subtracts the "Pre-recapture reduction for amounts allocated to
 * other taxpayers" first and the "Reduction for amounts recaptured" second
 * (cfr-26-2025::sec::s1.904(f)-1::e; the same order for Part IV,
 * cfr-26-2025::sec::s1.904(g)-1::e). The engine follows the ordered list,
 * because recapture "continues until the applicable overall foreign loss
 * account balance (Part III) is reduced to zero" (::line-7::b01), and a
 * balance already reduced holds less to recapture.
 */
function recapturable(accounts: LossAccounts): Amounts {
  const amounts: Amounts = {};
  for (const column of COLUMNS) {
    const account = accounts[column];
    if (account === undefined) continue;
    const beginning = account.beginning ?? 0;
    const held = beginning + sum(account.preRecaptureAdditions) - sum(account.reductions);
    amounts[column] = atLeast(0, held);
  }
  return amounts;
}

const nonzero = (value: number) => (value === 0 ? undefined : value);

/*
 * Part III: line 1 the ending balance of last year (irs-1118-schj-inst-2025::sec::line-1-2::b01),
 * lines 2 to 4 this year's adjustments (::lines-2-3-and-4::b01): the foreign
 * losses of Part I line 4 are additions, and line 4 is the recapture "from
 * Part I, line 7"; line 5 combines them (::line-5-2::b01).
 */
function foreignLossAccountLines(
  accounts: LossAccounts,
  line4: Line,
  line7: Line,
): Partial<Record<Column, AccountLines>> {
  const part: Partial<Record<Column, AccountLines>> = {};
  for (const column of COLUMNS) {
    const account = accounts[column];
    const added = amountIn(line4.columns, column);
    if (account === undefined && added === 0) continue;
    const line1 = account?.beginning ?? 0;
    const line2 = added + sum(account?.preRecaptureAdditions, account?.otherAdditions);
    const line3 = sum(account?.reductions);
    const line4Recapture = -amountIn(line7.columns, column);
    const ending = line1 + line2 - line3 - line4Recapture;
    part[column] = {
      "1": line1,
      "2": nonzero(line2),
      "3": nonzero(line3),
      "4": nonzero(line4Recapture),
      "5": ending,
    };
  }
  return part;
}

/*
 * Part IV: line 1 last year's ending balance, lines 2 and 3 this year's
 * adjustments, with the U.S. losses of Part I line 5 as additions
 * (irs-1118-schj-inst-2025::sec::lines-2-3-and-5::b01); line 4 combines lines
 * 1 to 3, line 5 is the recapture "from Part I, line 10", line 6 is line 4
 * less line 5 (::line-6::b01).
 */
function domesticLossAccountLines(
  accounts: LossAccounts,
  line5: Line,
  line10: Line,
): Partial<Record<Column, AccountLines>> {
  const part: Partial<Record<Column, AccountLines>> = {};
  for (const column of COLUMNS) {
    const account = accounts[column];
    const added = -amountIn(line5.columns, column);
    if (account === undefined && added === 0) continue;
    const line1 = account?.beginning ?? 0;
    const line2 = added + sum(account?.preRecaptureAdditions, account?.otherAdditions);
    const line3 = sum(account?.reductions);
    const line4 = line1 + line2 - line3;
    const recaptured = amountIn(line10.columns, column);
    part[column] = {
      "1": line1,
      "2": nonzero(line2),
      "3": nonzero(line3),
      "4": line4,
      "5": nonzero(recaptured),
      "6": line4 - recaptured,
    };
  }
  return part;
}

/* Lines 1 to 11 (irs-1118-schj-face-2025::sec::face-part-i::b01, ::b02), then Parts II to IV. */
export function scheduleJLines(inputs: ScheduleJInputs): ScheduleJLines {
  const line1 = inputs.line1;
  const line2 = separateLimitationLosses(line1.columns);
  const line3 = combined(line1, { columns: columnSums(line2) });
  const line4 = overallForeignLosses(line3);
  const line5 = domesticLosses(line3);
  const line6 = combined(line3, line4, line5);
  const foreign = recapturable(inputs.foreignLossAccounts);
  const line7 = foreignLossRecapture(line6, foreign, inputs.foreignLossPercentage);
  const line8 = combined(line6, line7);
  const netted = nettedBalances(inputs.priorBalances, currentAllocations(line2));
  const line9 = recharacterizedIncome(line8.columns, netted);
  const domestic = recapturable(inputs.domesticLossAccounts);
  const line10 = domesticLossRecapture(line6, domestic, inputs.domesticLossPercentage);
  const line11 = combined(line8, { columns: columnSums(line9) }, line10).columns;
  return {
    line1,
    line2,
    line3,
    line4,
    line5,
    line6,
    line7,
    line8,
    line9,
    line10,
    line11,
    partII: yearEndBalances(netted, line9),
    partIII: foreignLossAccountLines(inputs.foreignLossAccounts, line4, line7),
    partIV: domesticLossAccountLines(inputs.domesticLossAccounts, line5, line10),
  };
}
