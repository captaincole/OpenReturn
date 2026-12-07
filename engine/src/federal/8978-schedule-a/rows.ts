/*
 * Schedule A (Form 8978): the one list of the adjustments a partner reports.
 * Each Form 8986 row and each partner-level amount is one row in line 1
 * (income), line 3 (deductions) or line 5 (credits), and "The totals on lines
 * 2, 4, and 6 of Schedule A are reported on lines 1b, 3b, and 9b,
 * respectively, of Form 8978"
 * (irs-8978-inst-2025::sec::completing-form-8978-and-schedule-a::b01).
 * Form 8978 (federal/8978/plan.ts) reads columnTotals, so an adjustment is
 * never stated twice. Block ids below are in irs-8978-inst-2025::sec.
 */

import type {
  Form8986Adjustment,
  Form8986FactValue,
  Form8986ReturnType,
  PartnerAttributeAdjustment,
  ScheduleALine,
} from "../../facts/index.js";
import { roundDollars, sum } from "../../money.js";

/*
 * Where a Form 8986 row goes, by its Schedule K-1 line number. "none": the
 * row does not by itself change taxable income, so it enters with a zero
 * amount, and its effect on a tax attribute is a partner-level amount
 * (::specific-instructions-for-schedule-a::b01, the Schedule K-3 note). A
 * line that is part of another line (qualified dividends, the 28% and
 * section 1250 parts of a long-term gain, the total of guaranteed payments)
 * is "none" too, so the amount counts once; its tax rate is in the
 * statement's line 6.
 */
export type RowPlace = ScheduleALine | "none";

const INCOME: RowPlace = "income";
const DEDUCTIONS: RowPlace = "deductions";
const CREDITS: RowPlace = "credits";
const NONE: RowPlace = "none";

/*
 * Schedule K-1 (Form 1065): lines 1–11 are income
 * (::line-1-income-enter-all-the-adjustments-individually-from::b01: "ordinary
 * income, rental income, interest income, dividends, royalties, gains and
 * losses, and other income"), 12 and 13 deductions
 * (::line-3-deductions-enter-all-the-adjustments-individually::b01: "separately
 * stated items such as a section 179 deduction"), 15 credits.
 */
const PARTNERSHIP_LINES: Readonly<Record<string, RowPlace>> = {
  "1": INCOME,
  "2": INCOME,
  "3": INCOME,
  "4a": INCOME,
  "4b": INCOME,
  "4c": NONE,
  "5": INCOME,
  "6a": INCOME,
  "6b": NONE,
  // Dividend equivalents are not reported on Form 1040 (irs-1065k1-inst-2025::sec::box-6c-dividend-equivalents::b01).
  "6c": NONE,
  "7": INCOME,
  "8": INCOME,
  "9a": INCOME,
  "9b": NONE,
  "9c": NONE,
  "10": INCOME,
  "11": INCOME,
  "12": DEDUCTIONS,
  "13": DEDUCTIONS,
  "14": NONE,
  "15": CREDITS,
  "16": NONE,
  "17": NONE,
  "18": NONE,
  "19": NONE,
  "20": NONE,
  "21": NONE,
  "22": NONE,
  "23": NONE,
  K3: NONE,
};

/* Schedule K-1 (Form 1120-S), for a statement an S corporation pass-through partner submits. */
const S_CORPORATION_LINES: Readonly<Record<string, RowPlace>> = {
  "1": INCOME,
  "2": INCOME,
  "3": INCOME,
  "4": INCOME,
  "5a": INCOME,
  "5b": NONE,
  "6": INCOME,
  "7": INCOME,
  "8a": INCOME,
  "8b": NONE,
  "8c": NONE,
  "9": INCOME,
  "10": INCOME,
  "11": DEDUCTIONS,
  "12": DEDUCTIONS,
  "13": CREDITS,
  "14": NONE,
  "15": NONE,
  "16": NONE,
  "17": NONE,
  K3: NONE,
};

const TABLES: Partial<Record<Form8986ReturnType, Readonly<Record<string, RowPlace>>>> = {
  "1065": PARTNERSHIP_LINES,
  "1120-S": S_CORPORATION_LINES,
};

const K3 = "K3";

const isK3 = (row: Form8986Adjustment) => row.lineNumber.trim().toUpperCase() === K3;

/* The place of a row, or undefined when the engine has no table for the return type or the line. */
export function rowPlace(
  returnType: Form8986ReturnType,
  row: Form8986Adjustment,
): RowPlace | undefined {
  const table = TABLES[returnType];
  if (table === undefined) return undefined;
  return table[isK3(row) ? K3 : row.lineNumber.trim().toLowerCase()];
}

/* One row of Schedule A: its part, the Adjustments column, the Tracking Number column, and its amount. */
export interface ScheduleARow {
  part: ScheduleALine;
  description: string;
  /* Blank for a partner-level amount (::specific-instructions-for-schedule-a::b02). */
  trackingNumber?: string;
  /* Whole dollars, as the row prints. */
  amount: number;
}

/*
 * The Adjustments column of a Form 8986 row: "if Form 8986, Part V, column
 * (a), shows '1' and column (b) shows 'Ordinary business income,' enter on
 * Schedule A, Adjustments column, 'Schedule K-1, line 1, Ordinary business
 * income'" (::specific-instructions-for-schedule-a::b01). A Schedule K-3 row
 * names the schedule and its title.
 */
export function rowDescription(row: Form8986Adjustment): string {
  if (isK3(row)) return `Schedule K-3, ${row.lineTitle}`;
  return `Schedule K-1, line ${row.lineNumber.trim()}, ${row.lineTitle}`;
}

const filled = (text: string | undefined): string | undefined =>
  text !== undefined && text.trim() !== "" ? text.trim() : undefined;

/*
 * The Tracking Number column: "The tracking number can be found at the top of
 * the Form 8986. If the tracking number is not on the Form 8986, use the audit
 * control number at the top of the Form 8986, and if the audit control number
 * is also blank, enter the tax identification number of the entity that
 * issued the Form 8986" (::specific-instructions-for-schedule-a::b01, b02).
 * The issuer is the pass-through partner of Part III when one submits the
 * form, else the partnership of Part II item C.
 *
 * DECISION (2026-11-29, by the author, 8978-schedule-a-1): an AAR statement
 * that prints a tracking number.
 * - "Select the 'AAR Filing' checkbox at the top of the Form 8978 and the
 *   Schedule A and enter the employer identification number of the entity
 *   that issued the Form 8986" (::completing-form-8978-and-schedule-a::b04).
 * - The column's own rule above: the tracking number first, the issuer's
 *   number only when both numbers at the top are blank.
 * The engine follows the column's own rule for every statement: it is the
 * specific instruction for the field, and the sentence for an AAR names no
 * field, so it reaches the same number when the AAR statement prints neither.
 */
export function trackingNumberOf(value: Form8986FactValue): string {
  return (
    filled(value.trackingNumber) ??
    filled(value.auditControlNumber) ??
    value.passThroughPartner?.tin ??
    value.partnershipTin
  );
}

/*
 * A Form 8986 row on Schedule A, signed as the form prints it: "All
 * adjustments (positive and negative) from a Form 8986 should be shown as
 * reported on that form" (::specific-instructions-for-schedule-a::b02). A row
 * placed "none" prints in line 1 with a zero amount (QUESTIONS.md).
 *
 * DECISION (2026-11-25, by the author): which Part V column of Form 8986
 * holds the amount.
 * - The Form 8978 instructions (Rev. December 2024): "enter amounts from Form
 *   8986, Part V, column (h), which reflect the adjustments net of any
 *   approved modifications (column (g) of Form 8986)"
 *   (irs-8978-inst-2025::sec::specific-instructions-for-schedule-a::b02).
 * - Form 8986 (Rev. December 2024), Part V: column (g) "Reviewed year
 *   adjustments net of approved modifications", column (h) "As corrected
 *   (column (d) combined with column (g))" (the form; not in the corpus).
 * The engine takes column (g), the adjustment net of modifications: the
 * sentence names the amount by its meaning, and its letters are those of the
 * earlier Form 8986, whose (h) was that net amount; column (h) of the current
 * form would add back the amount already reported.
 */
export function statementRow(
  value: Form8986FactValue,
  row: Form8986Adjustment,
  place: RowPlace,
): ScheduleARow {
  return {
    part: place === "none" ? "income" : place,
    description: rowDescription(row),
    trackingNumber: trackingNumberOf(value),
    amount: place === "none" ? 0 : roundDollars(row.netAdjustment),
  };
}

/*
 * A partner-level amount: "For adjustments due to changes in partner tax
 * attributes, use the description used on the partner's return", and "Leave
 * the tracking number field blank" (::specific-instructions-for-schedule-a::b01, b02).
 */
export const attributeRow = (adjustment: PartnerAttributeAdjustment): ScheduleARow => ({
  part: adjustment.line,
  description: adjustment.description,
  amount: roundDollars(adjustment.amount),
});

/* One Schedule A column: the line 2, 4 and 6 totals. */
export interface ScheduleAColumn {
  income: number;
  deductions: number;
  credits: number;
}

/*
 * Lines 2, 4 and 6 of one column: "Enter the total of all adjustments from
 * line 1" (::line-2-total-adjustments-to-income-enter-the-total-of-all::b01,
 * and the line 4 and 6 blocks). The rows are whole dollars, so the total of
 * every Schedule A of a column is the sum of its rows ("enter the totals from
 * all Schedule A lines 2, 4, and 6 on the corresponding Form 8978 lines 1b,
 * 3b, and 9b", ::completing-form-8978-and-schedule-a::b03).
 */
export function columnTotals(rows: ReadonlyArray<ScheduleARow>): ScheduleAColumn {
  const of = (part: ScheduleALine) =>
    sum(...rows.filter((row) => row.part === part).map((row) => row.amount));
  return { income: of("income"), deductions: of("deductions"), credits: of("credits") };
}
