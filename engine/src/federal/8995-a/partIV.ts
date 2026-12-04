/*
 * Form 8995-A Part IV, lines 30 to 39, as amounts: a number, a gap, or blank.
 * Each line that combines others names its parts, so a gap on line 28 or 33
 * reaches line 39 as that gap and a line that waits keeps the rest waiting,
 * never a $0 (law audit 8995-a-F15, F17). The gap is read with valueOrGap.
 */

import { valueOrGap } from "../../defineForm.js";
import { isUnsupported, sumWhenAllKnown, type LineAmount } from "../../lineAmount.js";
import { atLeast, numberOrBlank, roundDollars } from "../../money.js";
import type { QbiFilingInfo } from "../qbi/filingInfo.js";
import { line30Combined } from "./reitPtp.js";

type Read = Record<string, unknown>;

/* A line of this form as an amount. */
export function amountOn(form: Read, fieldId: string): LineAmount {
  const value = valueOrGap(form, fieldId);
  return isUnsupported(value) ? value : numberOrBlank(value);
}

const percentOf = (amount: LineAmount, rate: number): LineAmount =>
  typeof amount === "number" ? roundDollars(amount * rate) : amount;

/*
 * Line 30: lines 28 and 29 combined, at least 0 (reitPtp.ts). A blank line 28
 * is no REIT dividends, unless a K-1 on the QBI route waits.
 */
export function line30(
  form: Read,
  info: Pick<QbiFilingInfo, "qualifiedReitDividendsWaits">,
): LineAmount {
  const line28 = amountOn(form, "1.line.28");
  if (isUnsupported(line28)) return line28;
  if (line28 === undefined && info.qualifiedReitDividendsWaits === true) return undefined;
  return line30Combined(line28, numberOrBlank(form["1.line.29"]));
}

// Line 31: 20% of line 30.
export const line31 = (form: Read): LineAmount => percentOf(amountOn(form, "1.line.30"), 0.2);

// Line 32: lines 27 and 31.
export const line32 = (form: Read): LineAmount =>
  sumWhenAllKnown(amountOn(form, "1.line.27"), amountOn(form, "1.line.31"));

// Line 35: line 33 less line 34, at least 0.
export function line35(form: Read): LineAmount {
  const line33 = amountOn(form, "1.line.33");
  const line34 = amountOn(form, "1.line.34");
  if (isUnsupported(line33)) return line33;
  if (isUnsupported(line34)) return line34;
  if (line33 === undefined || line34 === undefined) return undefined;
  return atLeast(0, line33 - line34);
}

// Line 36: 20% of line 35.
export const line36 = (form: Read): LineAmount => percentOf(amountOn(form, "1.line.35"), 0.2);

// Line 37: the smaller of lines 32 and 36.
export function line37(form: Read): LineAmount {
  const line32Amount = amountOn(form, "1.line.32");
  const line36Amount = amountOn(form, "1.line.36");
  if (isUnsupported(line32Amount)) return line32Amount;
  if (isUnsupported(line36Amount)) return line36Amount;
  if (line32Amount === undefined || line36Amount === undefined) return undefined;
  return Math.min(line32Amount, line36Amount);
}

/*
 * Line 39: lines 37 and 38. It waits while a patron's box 6 answer is open
 * (section199AgOpen); a blank line 38 (no patron) adds nothing.
 */
export function line39(form: Read, section199AgOpen: boolean): LineAmount {
  const line37Amount = amountOn(form, "1.line.37");
  const line38 = amountOn(form, "1.line.38");
  if (section199AgOpen && !isUnsupported(line37Amount)) return undefined;
  return sumWhenAllKnown(line37Amount, line38 ?? 0);
}
