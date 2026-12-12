/*
 * Form 8990's arithmetic, pure: each function takes the amounts a line reads
 * and returns the line. Amounts are whole dollars; the 30% line rounds to the
 * nearest dollar (money.ts). The corpus block that states each rule is in the
 * comment above it, after "irs-8990-inst-2025::sec::" unless another document
 * is named.
 */

import { atLeast, roundDollars, sum } from "../../money.js";
import type { BasisHold } from "./basisLimit.js";

/* line-26::b01: "The applicable percentage is 30% (30% ATI limitation)." */
export const APPLICABLE_PERCENTAGE = 0.3;

/*
 * who-must-file::b07: "For tax years beginning in 2025, a taxpayer meets the
 * gross receipts test if the taxpayer has average annual gross receipts of $31
 * million or less for the 3 prior tax years."
 */
export const GROSS_RECEIPTS_TEST_2025 = 31_000_000;

/*
 * who-must-file::b06: "A small business taxpayer is a taxpayer that is not a
 * tax shelter ... and meets the gross receipts test". Undefined while an answer
 * is missing; a tax shelter needs no receipts answer, and receipts above the
 * test need no tax shelter answer (law audit 8990-F2).
 */
export function isSmallBusinessTaxpayer(
  taxShelter: boolean | undefined,
  averageAnnualGrossReceipts: number | undefined,
): boolean | undefined {
  if (taxShelter === true) return false;
  if (
    averageAnnualGrossReceipts !== undefined &&
    averageAnnualGrossReceipts > GROSS_RECEIPTS_TEST_2025
  )
    return false;
  if (taxShelter === undefined || averageAnnualGrossReceipts === undefined) return undefined;
  return true;
}

/* One Schedule A line 43 row: columns (c), (d), (f) and (g) as the K-1 and last year's form give them. */
export interface PartnershipInputs {
  currentExcessExpense: number;
  priorCarryforward: number;
  excessTaxableIncome: number;
  excessInterestIncome: number;
  /* The partnership is an exempt entity this year: column (d) is treated as paid (8990-F7). */
  partnershipExempt?: boolean;
  /* The partner disposed of the entire interest this year: nothing carries (8990-F32). */
  disposedOfEntirely?: boolean;
}

/* A Schedule A or B column whose K-1 box is printed STMT: its amount is on a statement the K-1 fact does not hold. */
export type StatementColumn = "excessExpense" | "excessTaxableIncome" | "excessInterestIncome";

export interface PartnershipRow extends PartnershipInputs {
  /* The partner's basis and column (c): waits for an answer, or a gap (basisLimit.ts, 8990-F30). */
  basisHold?: BasisHold;
  /*
   * Negative section 163(j) expense (basisLimit.ts, 8990-F30): the part of
   * this year's amount that column (c) leaves out, the carried part column (d)
   * adds, and what stays suspended. The statement part-i::b02 asks for names them.
   */
  negativeExpense?: { thisYear: number; freed: number; suspended: number };
  /* Column (d) waits on the answer whether the partnership is exempt this year (8990-F7). */
  exemptUnknown?: boolean;
  /* The columns the K-1 prints as STMT (law audit 8990-F19); absent with none. */
  statementColumns?: StatementColumn[];
  /* Column (e): (c) plus (d). */
  totalExcessExpense: number;
  /* Column (h): treated as paid or accrued this year. */
  treatedAsPaid: number;
  /* Column (i): carried to next year. */
  carryforward: number;
}

/* Columns (h) and (i) are not known: (e) or (f) plus (g) may be above zero and one of them is STMT. */
export function treatedAsPaidUnknown(row: PartnershipRow): boolean {
  const columns = row.statementColumns ?? [];
  const expense = columns.includes("excessExpense") || row.totalExcessExpense > 0;
  const income =
    columns.includes("excessTaxableIncome") ||
    columns.includes("excessInterestIncome") ||
    sum(row.excessTaxableIncome, row.excessInterestIncome) > 0;
  return columns.length > 0 && expense && income;
}

/*
 * part-i::b02, ::b03: column (e) is "(c) plus (d)"; column (h) is "the lesser
 * of: The total excess business interest expense amount in column (e), or The
 * current year excess taxable income in column (f) plus the current year
 * excess business interest income in column (g) from the same partnership";
 * column (i) is "Columns 43(e) minus (h)".
 */
export function partnershipRow(inputs: PartnershipInputs): PartnershipRow {
  const totalExcessExpense = sum(inputs.currentExcessExpense, inputs.priorCarryforward);
  const freed = Math.min(
    totalExcessExpense,
    sum(inputs.excessTaxableIncome, inputs.excessInterestIncome),
  );
  // part-i::b03: "add ... The amount of excess business interest expense carryover on line 43(d) if the partnership became an exempt entity".
  const exempt = inputs.partnershipExempt === true ? inputs.priorCarryforward : 0;
  const treatedAsPaid = Math.min(totalExcessExpense, sum(freed, exempt));
  /*
   * part-i::b03: column (i) is "(e) minus (h), less any excess business interest
   * expense that previously reduced partner basis that you are required to make
   * a basis adjustment to upon disposition"; after a disposition of the entire
   * interest, "no deduction ... is allowed" for it (cfr-26-2025::sec::s1.163(j)-6::h-3-p2).
   */
  const carryforward = inputs.disposedOfEntirely === true ? 0 : totalExcessExpense - treatedAsPaid;
  return { ...inputs, totalExcessExpense, treatedAsPaid, carryforward };
}

/* The amounts Part I's limit reads (lines 1 to 4, 22, 23 and 24). */
export interface LimitInputs {
  line1: number;
  line2: number;
  line3: number;
  line4: number;
  line22: number;
  line23: number;
  line24: number;
}

export interface LimitLines {
  line5: number;
  line25: number;
  line26: number;
  line27: number;
  line28: number;
  line29: number;
  line30: number;
  line31: number;
}

/*
 * Lines 5 and 25 to 31: line 5 "Add lines 1 through 4"; line 25 "Add lines 23
 * and 24"; line 26 multiplies line 22 by the applicable percentage
 * (line-26::b01); lines 27 and 28 copy lines 25 and 4; line 29 "Add lines 26,
 * 27, and 28"; line 30 is "the smaller of line 29 or line 5" (line-30::b01);
 * line 31 "Subtract line 29 from line 5. If zero or less, enter -0-" (line-31::b01).
 */
export function limitLines(inputs: LimitInputs): LimitLines {
  const line5 = sum(inputs.line1, inputs.line2, inputs.line3, inputs.line4);
  const line25 = sum(inputs.line23, inputs.line24);
  const line26 = roundDollars(inputs.line22 * APPLICABLE_PERCENTAGE);
  const line29 = sum(line26, line25, inputs.line4);
  return {
    line5,
    line25,
    line26,
    line27: line25,
    line28: inputs.line4,
    line29,
    line30: Math.min(line29, line5),
    line31: atLeast(0, line5 - line29),
  };
}

/*
 * Line 22: "Combine lines 6, 16, and 21"; lines 17 to 21 print in parentheses,
 * so line 21 is taken off. line-22::b01: "If line 22 is zero or less, enter zero."
 */
export function adjustedTaxableIncome(line6: number, line16: number, line21: number): number {
  return atLeast(0, line6 + line16 - line21);
}

/*
 * Lines 17 and 21 when every other line of Section II is known: line 21 is
 * what lines 6 and 16 leave above adjusted taxable income before line 22's
 * floor at zero (law audit 8990-F23), and line 17 what lines 18 to 20
 * leave of line 21 (QUESTIONS.md, "Line 17"). A part of line 17 below zero is
 * a nonbusiness loss: it moves to line 7 (line-7::b01), so no line is negative.
 */
export interface ReductionLines {
  line7: number;
  line16: number;
  line17: number;
  line21: number;
}

export function nonbusinessIncomeLines(
  line6: number,
  additions: { line7: number; line16: number },
  otherReductions: number,
  atiBeforeFloor: number,
): ReductionLines {
  const line21 = line6 + additions.line16 - atiBeforeFloor;
  const line17 = line21 - otherReductions;
  if (line17 >= 0) return { ...additions, line17, line21 };
  return {
    line7: additions.line7 - line17,
    line16: additions.line16 - line17,
    line17: 0,
    line21: otherReductions,
  };
}

/*
 * The disallowed interest by source. Floor plan interest is never limited
 * (who-must-file::b18).
 *
 * DECISION (2026-11-28, by the author): which interest line 31 disallows
 * first. Text A, in the paragraph on C corporations: "Current year business
 * interest expense is deducted before disallowed business interest expense
 * carryforwards" (revenue-procedure-2021-9-revenue-procedure::b11); the
 * regulations state that order for a C corporation
 * (cfr-26-2025::sec::s1.163(j)-5::b-2) and name none for an individual. Text B:
 * "the disallowed business interest expense must be allocated to each source in
 * proportion to the total amount of business interest expense from each
 * source" (line-30::b02), which could take the carryforward as one more source.
 * The engine follows Text A for every taxpayer: line 31 comes first out of the
 * carryforward (line 2), and the rest off this year's interest in proportion
 * to each source; one order applied the same way every time, the one the
 * instructions print.
 */
export interface DisallowedSplit {
  /* The part of line 2 allowed this year. */
  carryforwardAllowed: number;
  /* The part of this year's interest disallowed, by source, in the order given. */
  currentDisallowed: number[];
}

export function disallowedBySource(
  line31: number,
  carryforward: number,
  currentBySource: number[],
): DisallowedSplit {
  const fromCarryforward = Math.min(line31, carryforward);
  const fromCurrent = line31 - fromCarryforward;
  return {
    carryforwardAllowed: carryforward - fromCarryforward,
    currentDisallowed: inProportion(fromCurrent, currentBySource),
  };
}

/*
 * An amount split in proportion to the parts, each share rounded to the dollar
 * and the largest part taking what rounding left, so the shares add to the amount.
 */
export function inProportion(amount: number, parts: number[]): number[] {
  const total = sum(...parts);
  if (amount === 0 || total === 0) return parts.map(() => 0);
  const shares = parts.map((part) => roundDollars((amount * part) / total));
  const largest = parts.indexOf(Math.max(...parts));
  shares[largest] = amount - sum(...shares.filter((_, index) => index !== largest));
  return shares;
}

/* The reason for a section 163(j) box that a K-1 prints as STMT (8990-F19); here so that figures-side files need no import of the types module. */
export const statementReason = (keys: string[]) =>
  `A K-1 prints a section 163(j) amount as STMT (${keys.join(", ")}): the amount is not known.`;
