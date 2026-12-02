/*
 * FTB 5805 for one return as pure arithmetic: Part I's answers, Part II,
 * the method that figures the penalty (the short method, Worksheet II, or
 * Part III with Worksheet II) and line 13.
 */

import { countedDay, type DayNumber } from "../../../federal/2210/dates.js";
import { textRows } from "../../../federal/8886/lines.js";
import { atLeast, roundDollars, sum } from "../../../money.js";
import { CA_DUE_DATES_2025, INSTALLMENT_SHARES } from "./dates.js";
import {
  partIILines,
  shortMethodLines,
  type PartIIInputs,
  type PartIILines,
  type ShortMethodLines,
} from "./partII.js";
import { partIIILines, type PartIIIColumn, type PartIIIInputs } from "./partIII.js";
import { worksheetII, type CaPayment, type WorksheetIIResult } from "./worksheetII.js";

/*
 * Part I line 1's two rows: "Limit of approximately 120 characters" each (the
 * form's fields). At the field's font, 117 characters run past the row's
 * printed edge, so a row holds at most 110.
 */
export const EXPLANATION_ROW_CHARACTERS = 110;

export type YesNo = "yes" | "no";
export type PenaltyMethod = "short" | "regular" | "annualized";

export interface Form5805Inputs {
  partII: PartIIInputs;
  /* Line 8: the 540-ES payments and the applied 2024 overpayment; undefined with none. */
  estimatedPaymentsTotal?: number;
  /* Every estimated payment on its day (the applied overpayment on April 15, 2025). */
  estimatedPayments: readonly CaPayment[];
  waiver?: { amount: number; explanation: string };
  unevenWithholding?: readonly number[];
  underpaymentPaidOn?: DayNumber;
  /* General Information I: the tax paid with a return filed before February 1, 2026 (Form 540 line 100). */
  earlyReturnPayment?: number;
  /* Part III's inputs when the taxpayer uses the annualized income installment method. */
  partIII?: Omit<PartIIIInputs, "requiredAnnualPayment">;
}

export interface PartIAnswers {
  line1: YesNo;
  explanation: string[];
  line2: YesNo;
  line3: YesNo | "not_applicable";
  line3Amounts?: readonly number[];
}

export interface Form5805Result {
  partI: PartIAnswers;
  partII: PartIILines;
  method: PenaltyMethod;
  /* Undefined when line 4 stops the form. */
  shortMethod?: ShortMethodLines;
  partIII?: PartIIIColumn[];
  worksheet?: WorksheetIIResult;
  /* Line 13: the penalty after any waiver; undefined when no penalty is owed. */
  line13?: number;
  /* Why the penalty cannot be figured from the answers. */
  gap?: string;
}

const SHORT_METHOD_LAST_PAYMENT = CA_DUE_DATES_2025[3];

const UNEVEN_TOTAL =
  "The four uneven withholding amounts of Part I line 3 do not add up to Part II line 3 (Form 540 lines 71 and 73), as the form requires.";
const NO_TAX_TABLE =
  "The California tax on a Part III line 9 amount is outside the engine's tax table, so Part III cannot be figured.";

function partIAnswers(inputs: Form5805Inputs, withholding: number): PartIAnswers {
  const uneven = inputs.unevenWithholding;
  return {
    line1: inputs.waiver ? "yes" : "no",
    explanation: inputs.waiver
      ? textRows(inputs.waiver.explanation, EXPLANATION_ROW_CHARACTERS)
      : [],
    line2: inputs.partIII ? "yes" : "no",
    /* With no California withholding at all, question 3 takes its "N/A" box (QUESTIONS.md). */
    line3: uneven ? "yes" : withholding === 0 ? "not_applicable" : "no",
    line3Amounts: uneven,
  };
}

/*
 * DECISION (2026-12-01, by the author, 5805-2): which method figures the
 * penalty when more than one may.
 * - "You may use the short method only if ... You made no estimated tax
 *   payments or your only payments were California income tax withheld [or]
 *   You paid estimated tax on the required due dates. If any payment was made
 *   earlier than the due date, you may use the short method, but using it may
 *   cause you to pay a larger penalty" (ca-5805-inst-2025::sec::short-method::b01).
 * - The regular method (Worksheet II) may be used by anyone: "If you answered
 *   'No' to Question 2 in Part I and you cannot use the short method, go to
 *   Worksheet II" (ca-5805-face-2025::sec::face-part-ii::b02).
 * - "You may not use the short method if ... You made any estimated tax payment
 *   late" (short-method::b01), and "The penalty is figured separately for each
 *   due date. Therefore, you may owe a penalty for an earlier installment due
 *   date, even if you pay enough tax later to make up the underpayment"
 *   (ca-5805-inst-2025::sec::h-due-dates-for-estimated-tax-installments::b01).
 * The engine uses the short method when every estimated payment counts on a
 * due date and nothing else rules it out (question 3, a late payment, a part
 * of the underpayment paid by January 15, 2026, an early return), and Worksheet II
 * otherwise. With 540-ES payments, the short method also needs each
 * installment paid in full by its due date (`shortMethodHolds`): a later
 * payment that makes up an earlier installment pays that installment late.
 * One rule every time: a payment between due dates, or an installment paid
 * late, is figured to the day with Worksheet II.
 */
export function penaltyMethod(inputs: Form5805Inputs): PenaltyMethod {
  if (inputs.partIII) return "annualized";
  const onDueDates = inputs.estimatedPayments.every((payment) =>
    CA_DUE_DATES_2025.includes(countedDay(payment.day)),
  );
  const paidLate =
    inputs.underpaymentPaidOn !== undefined &&
    inputs.underpaymentPaidOn <= SHORT_METHOD_LAST_PAYMENT;
  const ruledOut =
    inputs.unevenWithholding !== undefined || inputs.earlyReturnPayment !== undefined || paidLate;
  return onDueDates && !ruledOut ? "short" : "regular";
}

/* Worksheet II line 2's payments: withholding on each due date, then every estimated payment. */
function worksheetPayments(inputs: Form5805Inputs, withholding: number): CaPayment[] {
  const shares =
    inputs.unevenWithholding ??
    INSTALLMENT_SHARES.map((share) => roundDollars(withholding * share));
  const withheld = shares.map((amount, column) => ({ day: CA_DUE_DATES_2025[column], amount }));
  const early =
    inputs.earlyReturnPayment !== undefined && inputs.underpaymentPaidOn !== undefined
      ? [{ day: inputs.underpaymentPaidOn, amount: inputs.earlyReturnPayment, column: 3 }]
      : [];
  return [...withheld, ...inputs.estimatedPayments, ...early].filter((each) => each.amount > 0);
}

function afterWaiver(penalty: number, waiver: Form5805Inputs["waiver"]): number {
  return atLeast(0, penalty - (waiver?.amount ?? 0));
}

/* Worksheet II from its installments: line 13 is its line 14 after the waiver, blank with no underpayment. */
function regular(inputs: Form5805Inputs, partII: PartIILines, installments: number[]) {
  const worksheet = worksheetII(
    installments,
    worksheetPayments(inputs, partII.line3),
    inputs.underpaymentPaidOn,
  );
  const owes = worksheet.underpayments.some((amount) => amount > 0);
  return { worksheet, line13: owes ? afterWaiver(worksheet.penalty, inputs.waiver) : undefined };
}

/* Each installment of line 6 (30%, 40%, 0% and 30%): Worksheet II line 1 without Part III. */
const regularInstallments = (partII: PartIILines) =>
  INSTALLMENT_SHARES.map((share) => roundDollars(partII.line6 * share));

/*
 * The short method with 540-ES payments on the due dates (DECISION 5805-2):
 * only when no installment is underpaid on its due date, so that no payment
 * pays an earlier installment late. With withholding alone it always holds.
 */
export function shortMethodHolds(inputs: Form5805Inputs, partII: PartIILines): boolean {
  if (inputs.estimatedPayments.length === 0) return true;
  const worksheet = worksheetII(
    regularInstallments(partII),
    worksheetPayments(inputs, partII.line3),
  );
  return worksheet.underpayments.every((amount) => amount === 0);
}

export function form5805(inputs: Form5805Inputs): Form5805Result {
  const partII = partIILines(inputs.partII);
  const partI = partIAnswers(inputs, partII.line3);
  const allowed = penaltyMethod(inputs);
  const method = allowed === "short" && !shortMethodHolds(inputs, partII) ? "regular" : allowed;
  const base = { partI, partII, method };
  if (partII.stopsAtLine4) return base;
  if (partI.line3Amounts && sum(...partI.line3Amounts) !== partII.line3) {
    return { ...base, gap: UNEVEN_TOTAL };
  }
  if (method === "short") {
    const shortMethod = shortMethodLines({
      line3: partII.line3,
      line6: partII.line6,
      estimatedPayments: inputs.estimatedPaymentsTotal,
      paidOn: inputs.underpaymentPaidOn,
      waiver: inputs.waiver?.amount,
    });
    return { ...base, shortMethod, line13: shortMethod.line13 };
  }
  if (method === "regular") {
    return { ...base, ...regular(inputs, partII, regularInstallments(partII)) };
  }
  const partIII =
    inputs.partIII && partIIILines({ ...inputs.partIII, requiredAnnualPayment: partII.line6 });
  if (!partIII) return { ...base, gap: NO_TAX_TABLE };
  const installments = partIII.map((column) => column.line23);
  return { ...base, partIII, ...regular(inputs, partII, installments) };
}
