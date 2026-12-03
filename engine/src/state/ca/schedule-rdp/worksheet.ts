/*
 * The whole worksheet as one map of cells, line by column, from the inputs
 * (lines.ts has the rules). Columns A and B and the stated column C print as
 * soon as they are known. Column D, the figured column C amounts and the
 * column C totals wait until every input is in (worksheetWaits); a column
 * whose totals do not match its return makes column D a gap.
 */

import { isUnsupported, type LineAmount } from "../../../lineAmount.js";
import { sum, sumOrBlank } from "../../../money.js";
import { unsupported, type Unsupported } from "../../../types.js";
import {
  capitalGainOrLoss,
  columnTotals,
  COMMUNITY_INCOME_NOT_SPLIT,
  ownColumnGap,
  partnerColumnGap,
  socialSecurityLine,
  statedAdjustment,
  studentLoanLine,
  withTotals,
  worksheetWaits,
  type ColumnTotals,
  type RdpColumn,
  type WorksheetInput,
} from "./lines.js";
import { AMOUNT_ROWS, SECTION_A_BOXES, TOTALS, type RdpRow, type RdpTotal } from "./rows.js";

export type Worksheet = ReadonlyMap<string, LineAmount>;

export const cellKey = (line: string, column: RdpColumn): string => `${line}:${column}`;

/* The lines whose column D the engine figures on this return (the rest add A, B and a stated C). */
const figuredOn = (input: WorksheetInput, row: RdpRow): boolean =>
  row.columnC === "capitalLoss" ||
  (input.mode === "joint" && (row.columnC === "socialSecurity" || row.columnC === "studentLoan"));

const ownLine = (input: WorksheetInput, line: string) => input.own[line];
const partnerLine = (input: WorksheetInput, line: string): number | undefined =>
  input.mode === "joint"
    ? input.partner?.lines[line as keyof NonNullable<WorksheetInput["partner"]>["lines"]]
    : undefined;

/* Columns A and B, the 2a to 6a boxes and the stated column C: they do not wait. */
function writeCopies(input: WorksheetInput, cells: Map<string, LineAmount>): void {
  for (const box of SECTION_A_BOXES) {
    const own = ownLine(input, box.line);
    const partner = partnerLine(input, box.line);
    cells.set(cellKey(box.line, "a"), own);
    cells.set(cellKey(box.line, "b"), partner);
    cells.set(cellKey(box.line, "d"), sumOrBlank(own, partner));
  }
  for (const row of AMOUNT_ROWS) {
    cells.set(cellKey(row.line, "a"), ownLine(input, row.line));
    cells.set(cellKey(row.line, "b"), partnerLine(input, row.line));
    const stated = statedAdjustment(input, row);
    if (stated !== undefined && stated !== 0) cells.set(cellKey(row.line, "c"), stated);
  }
}

/* A column's totals; a gap replaces the totals it names. */
function writeTotals(
  cells: Map<string, LineAmount>,
  column: RdpColumn,
  totals: ColumnTotals,
  gaps: Partial<Record<RdpTotal, Unsupported | undefined>> = {},
): void {
  for (const total of Object.keys(TOTALS) as RdpTotal[]) {
    if (column === "c" && !TOTALS[total].columnC) continue;
    cells.set(cellKey(total, column), gaps[total] ?? totals[total]);
  }
}

/* A column D read by line, the totals included. */
const numbersOf = (amounts: Map<string, LineAmount>) =>
  withTotals((line: string) => {
    const value = amounts.get(line);
    return typeof value === "number" ? value : undefined;
  });

/*
 * Column D line by line: A + B + C, with the lines the engine figures for the
 * couple. `medalsExcluded` false makes line 24c 0 (olympicMedals below).
 */
function columnDWith(input: WorksheetInput, medalsExcluded: boolean): Map<string, LineAmount> {
  const amounts = new Map<string, LineAmount>();
  for (const row of AMOUNT_ROWS) {
    if (figuredOn(input, row)) continue;
    amounts.set(
      row.line,
      sumOrBlank(
        ownLine(input, row.line),
        partnerLine(input, row.line),
        statedAdjustment(input, row),
      ),
    );
  }
  if (!medalsExcluded && amounts.get("c24c") !== undefined) amounts.set("c24c", 0);
  amounts.set("7a", capitalGainOrLoss(input));
  if (input.mode === "joint") {
    const benefits = socialSecurityLine(input, numbersOf(amounts));
    amounts.set("6b", benefits);
    // Line 21 reads line 10, so it follows line 6b; a gap on 6b leaves line 10 unknown.
    const interest = sum(input.ownStudentLoanInterest, input.partner?.studentLoanInterestPaid);
    const loan = studentLoanLine(input, numbersOf(amounts));
    amounts.set("c21", isUnsupported(benefits) && interest > 0 ? benefits : loan);
  }
  return amounts;
}

/*
 * Line 24c, the Olympic and Paralympic medals and prize money: "first figure
 * your adjusted gross income, including the amount of your medals and prize
 * money. If your AGI is not more than $1,000,000 ($500,000 if married filing
 * separately), these amounts are nontaxable"
 * (ftb-pub-737-2025::sec::line-8m::b01; section 74(d)(2), AGI "determined
 * without regard to this subsection"). Each single return tested its own AGI
 * against $1,000,000; the worksheet tests the couple's line 27 without the
 * exclusion (law audit schedule-rdp-F17).
 *
 * DECISION (2026-12-03, by the author, schedule-rdp-7): over the limit, line 24c
 * column D is 0, though the line has no column C box. Text A: "(column A +
 * column B) ± column C = column D" (::instructions-for-column-d::b01), and the
 * form shades column C on line 24c. Text B: line 24c is "the nontaxable amount
 * of the value of Olympic and Paralympic medals and USOC prize money reported
 * on line 8m" (::line-24c::b01), and over the limit nothing is nontaxable. The
 * engine follows Text B: column D goes to Form 540 line 13, and the law's limit
 * decides it.
 */
const MEDALS_AGI_LIMIT = 1_000_000;
const MEDALS_AGI_LIMIT_SEPARATE = 500_000;

function columnD(input: WorksheetInput): Map<string, LineAmount> {
  const excluded = columnDWith(input, true);
  if (sum(numbersOf(excluded)("c24c")) === 0) return excluded;
  const included = columnDWith(input, false);
  const limit =
    input.californiaStatus === "married_filing_separately"
      ? MEDALS_AGI_LIMIT_SEPARATE
      : MEDALS_AGI_LIMIT;
  const agi = numbersOf(included)("c27");
  return agi !== undefined && agi > limit ? included : excluded;
}

/*
 * Column C of a figured line: what column D changes from A + B; blank when
 * nothing changes.
 *
 * DECISION (2026-11-29, by the author, schedule-rdp-2): column C is column D
 * less columns A and B on every line, line 6b too. Text A, line 6: "Subtract
 * that amount from the total of the amounts on line 6, combine column A and
 * column B ... Enter the result on line 6, column C"
 * (ftb-pub-737-2025::sec::line-3b::b03, ::b04). Text B: "(column A + column B)
 * ± column C = column D" (::instructions-for-column-d::b01) and the line 7a
 * example "($3,000) ($2,000) $2,000 ($3,000)"
 * (::part-i-income-adjustments-worksheet::b01). The engine follows Text B: one
 * rule, applied the same way on every line.
 */
function figuredAdjustment(input: WorksheetInput, row: RdpRow, amount: LineAmount): LineAmount {
  if (isUnsupported(amount)) return amount;
  if (amount === undefined) return undefined;
  const change = amount - sum(ownLine(input, row.line), partnerLine(input, row.line));
  return change === 0 ? undefined : change;
}

/* The first gap among the lines a total adds: line 10 adds 6b, line 26 adds 21, line 27 both. */
function totalGaps(amounts: Map<string, LineAmount>): Partial<Record<RdpTotal, Unsupported>> {
  const gapOf = (line: string) => {
    const value = amounts.get(line);
    return isUnsupported(value) ? value : undefined;
  };
  const income = gapOf("6b");
  const adjustments = gapOf("c21");
  return { b10: income, c26: adjustments, c27: income ?? adjustments };
}

/* Column D, the figured column C and the column C totals, once nothing waits. */
function writeFigured(input: WorksheetInput, cells: Map<string, LineAmount>): void {
  const amounts = columnD(input);
  for (const row of AMOUNT_ROWS) {
    cells.set(cellKey(row.line, "d"), amounts.get(row.line));
    if (figuredOn(input, row)) {
      cells.set(cellKey(row.line, "c"), figuredAdjustment(input, row, amounts.get(row.line)));
    }
  }
  const gaps = totalGaps(amounts);
  const amount = (column: RdpColumn) => (line: string) => {
    const value = cells.get(cellKey(line, column));
    return typeof value === "number" ? value : undefined;
  };
  writeTotals(cells, "d", columnTotals(amount("d")), gaps);
  writeTotals(cells, "c", columnTotals(amount("c")), { c26: gaps.c26 });
}

/* A gap on every cell that column D and the figured column C would fill. */
function writeGate(input: WorksheetInput, cells: Map<string, LineAmount>, gap: Unsupported): void {
  for (const row of AMOUNT_ROWS) {
    cells.set(cellKey(row.line, "d"), gap);
    if (figuredOn(input, row)) cells.set(cellKey(row.line, "c"), gap);
  }
  for (const total of Object.keys(TOTALS) as RdpTotal[]) {
    cells.set(cellKey(total, "d"), gap);
    if (TOTALS[total].columnC) cells.set(cellKey(total, "c"), gap);
  }
}

export function rdpWorksheet(input: WorksheetInput): Worksheet {
  const cells = new Map<string, LineAmount>();
  writeCopies(input, cells);
  const own = columnTotals((line) => ownLine(input, line));
  const partner = columnTotals((line) => partnerLine(input, line));
  const ownGap = ownColumnGap(input, own);
  const partnerGap = partnerColumnGap(input, partner);
  writeTotals(cells, "a", own, { b10: ownGap, c27: ownGap });
  if (input.mode === "joint") writeTotals(cells, "b", partner, { c27: partnerGap });
  if (worksheetWaits(input)) return cells;
  const notSplit =
    input.communityIncome === "not_split" ? unsupported(COMMUNITY_INCOME_NOT_SPLIT) : undefined;
  const gate = notSplit ?? ownGap ?? partnerGap;
  if (gate) writeGate(input, cells, gate);
  else writeFigured(input, cells);
  return cells;
}
