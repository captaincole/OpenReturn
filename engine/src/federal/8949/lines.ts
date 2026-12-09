/*
 * Form 8949 columns (f) and (g), and the column (g) total of line 2: pure
 * rules on one sale's stated code and amount. The block ids are of
 * irs-8949-inst-2025.
 */

import type { Form8949Box, TradeFactValue } from "../../facts/index.js";
import { roundDollars, sum } from "../../money.js";

/*
 * The codes of the table "How To Complete Form 8949, Columns (f) and (g)"
 * (sec::part-ii::b31 to b40): B, C, D, E, H, L, M, N, O, P, Q, R, S, T, W, X,
 * Y and Z.
 */
export const COLUMN_F_CODES: ReadonlySet<string> = new Set([
  "B",
  "C",
  "D",
  "E",
  "H",
  "L",
  "M",
  "N",
  "O",
  "P",
  "Q",
  "R",
  "S",
  "T",
  "W",
  "X",
  "Y",
  "Z",
]);

/*
 * The codes whose row may hold -0- in column (g): code C "Enter -0- in column
 * (g)" (b31), code M "Enter -0- in column (g) unless an adjustment is required
 * because of another code" (b35), code T "enter -0- in column (g) ... if there
 * are no adjustments needed" (b37), and code W "If no part of the loss is a
 * nondeductible loss from a wash sale transaction, enter -0- in column (g)"
 * (b39).
 */
const ZERO_AMOUNT_CODES: ReadonlySet<string> = new Set(["C", "M", "T", "W"]);

/*
 * Code B with box B, E, H or K: "enter the correct basis in column (e), and
 * enter -0- in column (g)" (b31). With box A, D, G or J the code needs the
 * amount of the Worksheet for Basis Adjustments.
 */
const BASIS_NOT_REPORTED_BOXES: ReadonlySet<Form8949Box> = new Set<Form8949Box>([
  "partI.boxB",
  "partI.boxH",
  "partII.boxE",
  "partII.boxK",
]);

/* What a sale prints in columns (f) and (g); a gap names why a column cannot print. */
export interface RowAdjustment {
  code?: string;
  amount?: number;
  codeGap?: string;
  amountGap?: string;
}

export type ColumnFCode = { code: string } | { gap: string };

/*
 * "If more than one code applies, enter all the codes that apply in
 * alphabetical order (for example, "BOQ"). Don't separate the codes by a space
 * or comma." (b28, b29). A letter that is not a code of the table is a gap.
 */
export function columnFCode(stated: string): ColumnFCode {
  const letters = [...stated.toUpperCase()].filter((letter) => letter !== " " && letter !== ",");
  const unknown = letters.filter((letter) => !COLUMN_F_CODES.has(letter));
  if (unknown.length > 0) {
    return { gap: `"${stated}" is not a Form 8949 column (f) code (${unknown.join(", ")}).` };
  }
  return { code: [...new Set(letters)].sort().join("") };
}

/*
 * Codes whose column (g) amount also goes to another line of the return.
 * Code D: "This is the amount of your gain that is ordinary income. Enter it
 * as a negative amount (in parentheses) in Form 8949, column (g). Also,
 * report it as interest income on your tax return" (sec::part-ii::b44; b32
 * for a partial payment of principal).
 * Code O has two uses in the table:
 * - "You have an adjustment not explained earlier in this column" (b40): the
 *   adjustment belongs only in column (g) and flows into column (h).
 * - A taxable contingent payment debt instrument subject to the noncontingent
 *   bond method (b12, b38; TradeFactValue.contingentPaymentDebt): its gain
 *   "is ordinary income (interest income)" and its loss "is an ordinary loss
 *   to the extent of your prior original issue discount (OID) inclusions".
 * The engine does not carry the ordinary-income/loss amount to Form 1040 line
 * 2b or to an ordinary loss, so a nonzero amount with code D, or with code O
 * on a contingent payment debt instrument, is a gap (QUESTIONS.md, Pattern
 * change 2).
 */
export function ordinaryIncomeGap(
  code: string,
  amount: number,
  contingentPaymentDebt = false,
): string | undefined {
  if (amount === 0) return undefined;
  const letters = [...code].filter(
    (letter) => letter === "D" || (letter === "O" && contingentPaymentDebt),
  );
  if (letters.length === 0) return undefined;
  return `Code ${letters.join(" and ")} moves its column (g) amount to interest income or an ordinary loss, which the engine does not carry from Form 8949.`;
}

/* Whether every code on the row lets column (g) hold -0-. */
export function zeroAmountAllowed(code: string, box: Form8949Box): boolean {
  return [...code].every(
    (letter) =>
      ZERO_AMOUNT_CODES.has(letter) || (letter === "B" && BASIS_NOT_REPORTED_BOXES.has(box)),
  );
}

/*
 * One sale's columns (f) and (g). "If you enter an amount in column (g), enter
 * a code in column (f)" (the form, column headings). "If you entered more than
 * one code in column (f) on the same row, enter the net adjustment in column
 * (g)" (b29): the stated amount is that net amount. "None of the other
 * statements in this column apply because you have no adjustments: Leave
 * columns (f) and (g) blank" (b40).
 */
export function rowAdjustment(
  statedCode: string | undefined,
  statedAmount: number | undefined,
  box: Form8949Box,
  options?: { contingentPaymentDebt?: boolean },
): RowAdjustment {
  const hasCode = statedCode !== undefined && statedCode.trim() !== "";
  const hasAmount = statedAmount !== undefined && statedAmount !== 0;
  if (!hasCode) {
    if (!hasAmount) return {};
    return {
      amount: statedAmount,
      codeGap: "The sale has a column (g) adjustment but no column (f) code to explain it.",
    };
  }
  const parsed = columnFCode(statedCode);
  if ("gap" in parsed) return { codeGap: parsed.gap, amountGap: parsed.gap };
  if (statedAmount !== undefined) {
    const amountGap = ordinaryIncomeGap(
      parsed.code,
      statedAmount,
      options?.contingentPaymentDebt === true,
    );
    return {
      code: parsed.code,
      amount: statedAmount,
      ...(amountGap !== undefined && { amountGap }),
    };
  }
  if (zeroAmountAllowed(parsed.code, box)) return { code: parsed.code, amount: 0 };
  return {
    code: parsed.code,
    amountGap: `Code ${parsed.code} needs the amount of its adjustment in column (g), and the sale states none.`,
  };
}

/*
 * Line 2: "Add the amounts in columns (d), (e), (g), and (h) (subtract
 * negative amounts)" (the form). The amounts keep their cents and the total
 * rounds once (sec::rounding-off-to-whole-dollars::b01, and the Form 1040 rule
 * the engine follows). With no amount the total is 0.
 */
export function columnGTotal(amounts: readonly (number | undefined)[]): number {
  return roundDollars(sum(...amounts));
}

/*
 * Boxes I and L: digital asset sales "for which you can't check box A, B, G or
 * H because you didn't receive a Form 1099-B or Form 1099-DA"
 * (sec::part-i::b03, b04; sec::part-ii::b03 for box L).
 */
const NO_STATEMENT_DIGITAL_BOXES: ReadonlySet<Form8949Box> = new Set<Form8949Box>([
  "partI.boxI",
  "partII.boxL",
]);

/*
 * Column (d) of a sale with no statement: "If you didn't receive a Form 1099-B,
 * Form 1099-DA, or Form 1099-S (or substitute statement) for a transaction,
 * enter in column (d) the net proceeds. The net proceeds equal the gross
 * proceeds minus any selling expenses" (sec::part-ii::b17). Code E is for a
 * sale where "You received a Form 1099-B, Form 1099-DA, or Form 1099-S"
 * (b33). A box I or L sale stated with code E alone therefore prints its
 * proceeds net of the expense, and columns (f) and (g) stay blank; its gain
 * does not change. A box C or F sale may have a Form 1099-S, so its code E
 * stands as stated (QUESTIONS.md). With more than one code the stated amount
 * is the net of all of them and is not split (QUESTIONS.md, Should we do this now, item 4).
 */
export function netProceedsOfUnreportedSale(
  trade: TradeFactValue,
  box: Form8949Box,
): TradeFactValue {
  if (!NO_STATEMENT_DIGITAL_BOXES.has(box)) return trade;
  if (trade.adjustmentCode === undefined || trade.adjustmentAmount === undefined) return trade;
  const parsed = columnFCode(trade.adjustmentCode);
  if ("gap" in parsed || parsed.code !== "E") return trade;
  return {
    ...trade,
    proceeds: sum(trade.proceeds, trade.adjustmentAmount),
    adjustmentCode: undefined,
    adjustmentAmount: undefined,
  };
}

/*
 * Column (h): "First, subtract the cost or other basis in column (e) from the
 * proceeds (sales price) in column (d). Then take into account any
 * adjustments in column (g)" (b40).
 */
export function columnH(proceeds: number, basis: number, adjustment: number): number {
  return proceeds - basis + adjustment;
}
