/*
 * Lines 28 to 38: what is left after use tax and the penalty, the overpaid
 * tax or the tax due, the amount owed, the refund and its deposit. Each line
 * is the form's sentence: "If line 25 is more than line 26, subtract line 26
 * from line 25" holds an amount only when the condition is true, and stays
 * blank otherwise (the Form 540 2EZ face, Side 3). A blank line counts as 0 in
 * the lines that read it.
 */

import { roundDollars, sum } from "../../../money.js";
import { excessOf } from "./lines.js";

export interface BalanceInputs {
  line21Tax: number;
  line25Payments: number;
  line26UseTax: number;
  line27Penalty: number;
  line34Contributions: number;
}

export interface Balances {
  line28: number | undefined;
  line29: number | undefined;
  line30: number | undefined;
  line31: number | undefined;
  line32: number | undefined;
  line33: number | undefined;
  line35: number | undefined;
  line36: number | undefined;
}

const zeroIfBlank = (value: number | undefined) => value ?? 0;

/*
 * Line 35 (ca-540-2ez-booklet-2025::sec::line-35-amount-you-owe::b01): "If you
 * do not have an amount on line 32, add the amount on line 29, line 31, line
 * 33, and line 34 ... If you have an amount on line 32 and the amount on line
 * 34 is more than line 32, subtract line 32 from line 34."
 */
function line35(
  lines: Omit<Balances, "line35" | "line36">,
  contributions: number,
): number | undefined {
  if (lines.line32 === undefined) {
    const owed = sum(lines.line29, lines.line31, lines.line33, contributions);
    return owed > 0 ? owed : undefined;
  }
  return excessOf(contributions, lines.line32);
}

/*
 * Line 36 (::line-36-refund-or-no-amount-due::b01): with no contribution, line
 * 32; with one less than line 32, line 32 less line 34; with one more, zero.
 * With nothing owed and nothing overpaid it is 0, "no amount due".
 */
function line36(
  line32: number | undefined,
  owed: number | undefined,
  contributions: number,
): number | undefined {
  if (line32 === undefined) return owed === undefined ? 0 : undefined;
  return excessOf(line32, contributions) ?? 0;
}

export function balances(inputs: BalanceInputs): Balances {
  const line28 = excessOf(inputs.line25Payments, inputs.line26UseTax);
  const line29 = excessOf(inputs.line26UseTax, inputs.line25Payments);
  const line30 = excessOf(zeroIfBlank(line28), inputs.line27Penalty);
  const line31 = excessOf(inputs.line27Penalty, zeroIfBlank(line28));
  const line32 = excessOf(zeroIfBlank(line30), inputs.line21Tax);
  const line33 = excessOf(inputs.line21Tax, zeroIfBlank(line30));
  const settled = { line28, line29, line30, line31, line32, line33 };
  const owed = line35(settled, inputs.line34Contributions);
  return { ...settled, line35: owed, line36: line36(line32, owed, inputs.line34Contributions) };
}

/*
 * Lines 37 and 38: "All or the following amount of my refund (line 36) is
 * authorized for direct deposit into the account shown below"; "The remaining
 * amount of my refund (line 36)" goes to the second account (the face, Side
 * 4). The first account's stated amount is capped at the refund; with no
 * amount it takes all of it.
 */
export function depositAmounts(
  refund: number,
  firstStated: number | undefined,
  hasSecond: boolean,
): { line37: number; line38: number | undefined } {
  const rounded = roundDollars(firstStated);
  const line37 =
    !hasSecond || rounded === undefined || rounded <= 0 || rounded >= refund ? refund : rounded;
  return { line37, line38: hasSecond ? excessOf(refund, line37) : undefined };
}
