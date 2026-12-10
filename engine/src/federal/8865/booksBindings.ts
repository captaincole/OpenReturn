/*
 * Form 8865 pages 4 and 5: Schedule L (balance sheets per books), Schedule M
 * (balance sheets for interest allocation), Schedule M-1 and Schedule M-2.
 * Category 1 filers only; "If you answered 'Yes' to item H11 ... you don't have
 * to complete" Schedules L, M-1 and M-2 (irs-8865-inst-2025::sec::schedule-k-3::b01,
 * schedule-m-1-reconciliation-of::b01, schedule-m-2-analysis-of-partners::b01).
 * The lines are balanceSheet.ts and reconciliation.ts.
 */

import { unsupported } from "../../types.js";
import { fromStatements, type Binding, type Value } from "./access.js";
import type { ScheduleLGrossLine, ScheduleLNetLine } from "./balanceSheet.js";
import type { SchedulesCompleted } from "./categories.js";
import type { Form8865Copy, Form8865Statements } from "./copy.js";
import { SMALL_PARTNERSHIP_UNKNOWN } from "./lines.js";
import type { ScheduleM1Lines, ScheduleM2Lines } from "./reconciliation.js";

/*
 * Schedules L, M-1 and M-2: a Category 1 filer whose partnership is not small
 * (item H11 "No"). When item H11 has no answer (lines.ts), they are a gap with
 * the same reason, not blank.
 */
const onBooksSchedules = (completes: SchedulesCompleted, statements: Form8865Statements) =>
  completes.booksSchedules && statements.smallPartnership !== true;
const onScheduleM = (completes: SchedulesCompleted) => completes.scheduleM;

/*
 * Schedules L and M-2 of a Category 1 filer whose item H11 is "No": "Only
 * Category 1 filers are required to complete Form 8865, Schedule L" and
 * "Schedule M-2. If you answered 'Yes' to item H11 ... you don't have to"
 * (irs-8865-inst-2025::sec::schedule-k-3::b01, schedule-m-2-analysis-of-partners::b01).
 * Statements that state no end-of-year balance sheet, or no capital accounts,
 * leave the schedule blank: it waits, and the resolver asks for the
 * statements fact again (booksStatementsWait).
 */
export const booksStatementsWait = (copy: Form8865Copy): boolean => {
  const statements = copy.statements;
  if (statements === undefined || !onBooksSchedules(copy.completes, statements)) return false;
  return !statements.balanceSheetStated || statements.scheduleM2 === undefined;
};

/* A field of Schedules L, M-1 or M-2, with item H11 answered. */
const booksField =
  (pick: (statements: Form8865Statements) => Value) => (statements: Form8865Statements) =>
    statements.smallPartnership === undefined
      ? unsupported(SMALL_PARTNERSHIP_UNKNOWN)
      : pick(statements);

const GROSS_LINES: ScheduleLGrossLine[] = ["2a", "2b", "9a", "9b", "10a", "10b", "12a", "12b"];
const NET_LINES: ScheduleLNetLine[] = [
  "1",
  "2b",
  "3",
  "4",
  "5",
  "6",
  "7a",
  "7b",
  "8",
  "9b",
  "10b",
  "11",
  "12b",
  "13",
  "14",
  "15",
  "16",
  "17",
  "18",
  "19a",
  "19b",
  "20",
  "21",
  "22",
];

/* Lines 1 to 12b are on page 4 (index 3), lines 13 to 22 on page 5 (index 4). */
const PAGE_5_LINES = new Set(["13", "14", "15", "16", "17", "18", "19a", "19b", "20", "21", "22"]);
const scheduleLField = (line: string, column: string): string =>
  `${PAGE_5_LINES.has(line) ? "4" : "3"}.sched_l.${line}_col_${column}`;

const balanceSheetField = (pick: (statements: Form8865Statements) => number | undefined) =>
  fromStatements(
    onBooksSchedules,
    booksField((statements) => (statements.balanceSheetStated ? pick(statements) : undefined)),
    true,
  );

const scheduleL: Record<string, Binding> = Object.fromEntries([
  // Columns (a) and (c): the gross amount and the amount taken off it.
  ...GROSS_LINES.flatMap((line): Array<[string, Binding]> => [
    [
      scheduleLField(line, "a"),
      balanceSheetField((statements) => statements.scheduleL.start.gross[line]),
    ],
    [
      scheduleLField(line, "c"),
      balanceSheetField((statements) => statements.scheduleL.end.gross[line]),
    ],
  ]),
  // Columns (b) and (d): the net, the other lines, and the totals on lines 14 and 22.
  ...NET_LINES.flatMap((line): Array<[string, Binding]> => [
    [
      scheduleLField(line, "b"),
      balanceSheetField((statements) => statements.scheduleL.start.net[line]),
    ],
    [
      scheduleLField(line, "d"),
      balanceSheetField((statements) => statements.scheduleL.end.net[line]),
    ],
  ]),
]);

const scheduleM: Record<string, Binding> = Object.fromEntries(
  (["1", "2a", "2b", "2c"] as const).flatMap((line): Array<[string, Binding]> => [
    [
      `4.sched_m.${line}_col_a`,
      fromStatements(onScheduleM, (statements) => statements.scheduleM.start[line], true),
    ],
    [
      `4.sched_m.${line}_col_b`,
      fromStatements(onScheduleM, (statements) => statements.scheduleM.end[line], true),
    ],
  ]),
);

const m1 = (pick: (lines: ScheduleM1Lines) => Value, isAmount = true): Binding =>
  fromStatements(
    onBooksSchedules,
    booksField((statements) => pick(statements.scheduleM1)),
    isAmount,
  );
const m1Row = (pick: (lines: ScheduleM1Lines) => string[], row: number): Binding =>
  m1((lines) => pick(lines)[row], true);

const scheduleM1: Record<string, Binding> = {
  "4.sched_m1.1_net_income_per_books": m1((lines) => lines.line1),
  "4.sched_m1.2_itemize_description": m1Row((lines) => lines.line2.rows, 0),
  "4.sched_m1.2_total_income_not_on_books": m1((lines) => lines.line2.total),
  "4.sched_m1.3_guaranteed_payments": m1((lines) => lines.line3),
  "4.sched_m1.4a_depreciation": m1((lines) => lines.line4a),
  "4.sched_m1.4b_travel_entertainment": m1((lines) => lines.line4b),
  "4.sched_m1.4_other_itemize": m1Row((lines) => lines.line4Other.rows, 0),
  "4.sched_m1.4_total_expenses_on_books": m1((lines) => lines.line4),
  "4.sched_m1.5_add_lines_1_through_4": m1((lines) => lines.line5),
  "4.sched_m1.6a_tax_exempt_interest": m1((lines) => lines.line6a),
  "4.sched_m1.6_itemize_row_2": m1Row((lines) => lines.line6Other.rows, 0),
  "4.sched_m1.6_itemize_row_3": m1Row((lines) => lines.line6Other.rows, 1),
  "4.sched_m1.6_total_income_on_books": m1((lines) => lines.line6),
  "4.sched_m1.7a_depreciation": m1((lines) => lines.line7a),
  "4.sched_m1.7_itemize_row_2": m1Row((lines) => lines.line7Other.rows, 0),
  "4.sched_m1.7_itemize_row_3": m1Row((lines) => lines.line7Other.rows, 1),
  "4.sched_m1.7_itemize_row_4": m1Row((lines) => lines.line7Other.rows, 2),
  "4.sched_m1.7_total_deductions": m1((lines) => lines.line7),
  "4.sched_m1.8_add_lines_6_and_7": m1((lines) => lines.line8),
  "4.sched_m1.9_income_loss": m1((lines) => lines.line9),
};

/* Schedule M-2 waits while the statements state no capital accounts (booksStatementsWait). */
const m2 = (pick: (lines: ScheduleM2Lines) => Value, isAmount = true): Binding =>
  fromStatements(
    onBooksSchedules,
    booksField((statements) =>
      statements.scheduleM2 === undefined ? undefined : pick(statements.scheduleM2),
    ),
    isAmount,
  );
const m2Row = (pick: (lines: ScheduleM2Lines) => string[], row: number): Binding =>
  m2((lines) => pick(lines)[row], true);

const scheduleM2: Record<string, Binding> = {
  "4.sched_m2.1_balance_beginning": m2((lines) => lines.line1),
  "4.sched_m2.2a_capital_cash": m2((lines) => lines.line2a),
  "4.sched_m2.2b_capital_property": m2((lines) => lines.line2b),
  "4.sched_m2.3_net_income_per_books": m2((lines) => lines.line3),
  "4.sched_m2.4_other_increases_amount": m2((lines) => lines.line4.firstAmount),
  "4.sched_m2.4_other_increases_itemize": m2Row((lines) => lines.line4.rows, 0),
  "4.sched_m2.4_total_other_increases": m2((lines) => lines.line4.total),
  "4.sched_m2.5_add_lines_1_through_4": m2((lines) => lines.line5),
  "4.sched_m2.6a_distributions_cash": m2((lines) => lines.line6a),
  "4.sched_m2.6b_distributions_property": m2((lines) => lines.line6b),
  "4.sched_m2.7_other_decreases_amount": m2((lines) => lines.line7.firstAmount),
  "4.sched_m2.7_itemize_row_2": m2Row((lines) => lines.line7.rows, 0),
  "4.sched_m2.7_itemize_row_3": m2Row((lines) => lines.line7.rows, 1),
  "4.sched_m2.7_itemize_row_4": m2Row((lines) => lines.line7.rows, 2),
  "4.sched_m2.7_total_other_decreases": m2((lines) => lines.line7.total),
  "4.sched_m2.8_add_lines_6_and_7": m2((lines) => lines.line8),
  "4.sched_m2.9_balance_end": m2((lines) => lines.line9),
};

export const booksBindings: Record<string, Binding> = {
  ...scheduleL,
  ...scheduleM,
  ...scheduleM1,
  ...scheduleM2,
};
