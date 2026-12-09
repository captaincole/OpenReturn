/*
 * Form 8689's arithmetic. Pure functions: no facts read, no fields read.
 * Whole dollars: each line rounds, and a total adds the rounded lines.
 */

import type { UsviIncomeAllocationFactValue, UsviListedAmount } from "../../facts/index.js";
import { atLeast, roundDollars, sum, sumOrBlank } from "../../money.js";
import { decimalDigits, thousandthsOf, timesDecimal } from "../8611/lines.js";

/* Line 35: "Do not enter more than 1.000" (irs-8689-form-2025::sec::face-part-iii::b01), in thousandths. */
export const MAX_RATIO_THOUSANDTHS = 1000;
/* Lines 21 to 23 and 25: a share is never more than the whole deduction. */
const WHOLE_SHARE = 1;

/* Part I, lines 1 to 16 (irs-8689-form-2025::sec::face-part-i::b01). */
export interface Form8689PartI {
  line1?: number;
  line2?: number;
  line3?: number;
  line4?: number;
  line5?: number;
  line6?: number;
  line7?: number;
  line8?: number;
  line9?: number;
  line10?: number;
  line11?: number;
  line12?: number;
  line13?: number;
  line14?: number;
  line15?: number;
  line16?: number;
}

/* Line 15's "List type and amount", and the dotted line next to line 29: the kinds, as one text. */
export function listedText(items: UsviListedAmount[] | undefined): string | undefined {
  const listed = (items ?? []).map((item) => item.description).filter((text) => text !== "");
  return listed.length > 0 ? listed.join("; ") : undefined;
}

/* A list of amounts: cents kept while adding, the total rounded; blank with none. */
const listedTotal = (items: UsviListedAmount[] | undefined) =>
  roundDollars(sumOrBlank(...(items ?? []).map((item) => item.amount)));

/* Lines 1 to 15, each a stated USVI-source amount; line 16 adds them ("Add lines 1 through 15"). */
export function partILines(value: UsviIncomeAllocationFactValue): Form8689PartI {
  const parts = {
    line1: roundDollars(value.wages),
    line2: roundDollars(value.taxableInterest),
    line3: roundDollars(value.ordinaryDividends),
    line4: roundDollars(value.taxableRefunds),
    line5: roundDollars(value.alimony),
    line6: roundDollars(value.business),
    line7: roundDollars(value.capitalGain),
    line8: roundDollars(value.otherGains),
    line9: roundDollars(value.iraDistributions),
    line10: roundDollars(value.pensionsAndAnnuities),
    line11: roundDollars(value.rentalAndPassThrough),
    line12: roundDollars(value.farm),
    line13: roundDollars(value.unemployment),
    line14: roundDollars(value.socialSecurity),
    line15: listedTotal(value.otherIncome),
  };
  return { ...parts, line16: sumOrBlank(...Object.values(parts)) };
}

/* Any Part I line other than 0: the person has income from the USVI. */
export const hasUsviIncome = (lines: Form8689PartI): boolean =>
  Object.values(lines).some((line) => line !== undefined && line !== 0);

/*
 * The share of a deduction that a USVI part of a whole carries: lines 21 to
 * 23 ("(1) dividing your USVI source self-employment income by your total
 * (worldwide) self-employment income, and (2) multiplying the total amount of
 * each deduction that applies to you by the result in (1)",
 * irs-8689-form-2025::sec::lines-21-through-23::b01) and line 25 the same way
 * with compensation (line-25::b01). The ratio keeps every digit: the
 * instructions round only the line. Not more than the whole deduction.
 * "no rule" when the whole is 0 or less and the USVI part is above 0.
 */
export function deductionShare(
  deduction: number | undefined,
  usviPart: number | undefined,
  worldwide: number | undefined,
): number | undefined | "no rule" {
  if (deduction === undefined) return undefined;
  if (usviPart === undefined || usviPart <= 0) return 0;
  if (worldwide === undefined || worldwide <= 0) return "no rule";
  const ratio = Math.min(WHOLE_SHARE, usviPart / worldwide);
  return roundDollars(deduction * ratio);
}

/*
 * Part II's totals. Line 29: "Add lines 17 through 28", with the other
 * deductions of Schedule 1's Archer MSA and "Total other adjustments" lines
 * that belong to the USVI income (irs-8689-form-2025::sec::line-29::b01).
 * Lines 27 and 28 are reserved. Line 30: line 16 less line 29.
 */
export function line29(
  lines17To26: ReadonlyArray<number | undefined>,
  archerMsaShare: number | undefined,
  otherAdjustments: UsviListedAmount[] | undefined,
): number | undefined {
  return sumOrBlank(...lines17To26, archerMsaShare, listedTotal(otherAdjustments));
}

export const line30 = (line16: number | undefined, total29: number | undefined) =>
  sum(line16) - sum(total29);

/* Line 29's dotted line: each deduction it adds beyond lines 17 to 26 (line-29::b01). */
export const ARCHER_MSA_TEXT = "Archer MSA deduction";

/*
 * Line 33: line 31 less line 32. Not below 0: a negative allocated tax has no
 * meaning on lines 41, 42 and 45 (QUESTIONS.md).
 */
export const line33 = (total31: number, total32: number) => atLeast(0, total31 - total32);

/*
 * Line 35 in thousandths: line 30 divided by line 34, "as a decimal (rounded
 * to at least 3 places). Do not enter more than 1.000"
 * (irs-8689-form-2025::sec::face-part-iii::b01). The box holds 3 places.
 * 0 when line 30 is 0 or less; "no rule" when line 34 is 0 or less and line 30 is above 0.
 *
 * DECISION (2026-11-28, by the author, 8689-2): line 35 keeps exactly 3
 * places, and line 36 multiplies by the printed decimal. Text A, the form:
 * "Enter the result as a decimal (rounded to at least 3 places)"
 * (irs-8689-form-2025::sec::face-part-iii::b01), so more places are allowed.
 * Text B, the same block: line 36 is "Multiply line 33 by line 35", and the
 * box after the point holds 3 digits (catalog maxLength 3). The engine
 * follows Text B for every return, as Form 8611 and Form 6252 do (row A1): one
 * rule, and line 36 is the arithmetic of the lines as printed.
 */
export function line35Thousandths(usviAgi: number, worldwideAgi: number): number | "no rule" {
  if (usviAgi <= 0) return 0;
  if (worldwideAgi <= 0) return "no rule";
  return Math.min(MAX_RATIO_THOUSANDTHS, thousandthsOf(usviAgi / worldwideAgi));
}

/* Line 36: "Multiply line 33 by line 35", the decimal as printed, nearest dollar. */
export const line36 = (taxBase: number, ratioThousandths: number) =>
  timesDecimal(taxBase, ratioThousandths);

/* Line 35's two boxes: the digit before the point ("" for 0, as Form 8611 prints it) and the 3 places. */
export const ratioBoxes = (thousandths: number) => decimalDigits(thousandths);

/* Part IV payments, lines 37 to 40: each stated payment rounded to whole dollars, and their sum. */
export interface Form8689PartIVPayments {
  line37?: number;
  line38?: number;
  line39?: number;
  line40: number;
}

/* Part IV, lines 37 to 46 (irs-8689-form-2025::sec::face-part-iv::b01). */
export interface Form8689PartIV extends Form8689PartIVPayments {
  line41: number;
  line42?: number;
  line43?: number;
  line44?: number;
  line45?: number;
  line46?: number;
}

/*
 * Lines 37 to 39 rounded individually to whole dollars, and line 40 adding
 * the rounded lines (irs-8689-form-2025::sec::face-part-iv::b01). Shared by
 * the line 37–40 bindings and partIVLines so line 40 never diverges from lines 41–46.
 */
export function partIVPayments(value: UsviIncomeAllocationFactValue): Form8689PartIVPayments {
  const line37 = roundDollars(value.incomeTaxWithheld);
  const line38 = roundDollars(value.estimatedTaxPayments);
  const line39 = roundDollars(value.extensionPayment);
  return { line37, line38, line39, line40: sum(line37, line38, line39) };
}

/*
 * Lines 37 to 39 are the stated payments to the USVI; line 40 adds them.
 * Line 41: the smaller of lines 36 and 40. Line 42, overpayment: line 40 less
 * line 36 when line 40 is more; line 44 the part applied to 2026 (at most line
 * 42), line 43 the rest. Line 45, amount owed: line 36 less line 40 when line
 * 40 is less. Line 46: what the person pays with the return, at most line 45.
 */
export function partIVLines(
  value: UsviIncomeAllocationFactValue,
  allocated: number,
): Form8689PartIV {
  const payments = partIVPayments(value);
  const { line40 } = payments;
  const line41 = Math.min(allocated, line40);
  const line42 = line40 > allocated ? line40 - allocated : undefined;
  const applied = roundDollars(value.overpaymentAppliedTo2026);
  const line44 =
    line42 === undefined || applied === undefined ? undefined : Math.min(line42, applied);
  const line43 = line42 === undefined ? undefined : line42 - sum(line44);
  const line45 = line40 < allocated ? allocated - line40 : undefined;
  const paid = roundDollars(value.paymentWithReturn) ?? line45;
  const line46 =
    line45 === undefined || !value.paysBalanceWithReturn || paid === undefined
      ? undefined
      : Math.min(line45, atLeast(0, paid));
  return { ...payments, line41, line42, line43, line44, line45, line46 };
}

/*
 * The credit on the U.S. return: "Add line 41 and line 46 of Form 8689 and
 * include the amount in the total on the 'Other refundable credits' line on
 * Schedule 3 (Form 1040)" (irs-8689-form-2025::sec::line-46::b01).
 */
export const usviCredit = (lines: Form8689PartIV) => sum(lines.line41, lines.line46);
