/*
 * Schedule J's own arithmetic, pure: the stated cells checked and rounded,
 * the TOTAL Schedule J, the figured lines of Part I and column (f), and
 * Part II. Amounts are in the corporation's functional currency, whole units
 * (AGENTS.md, whole-dollar rounding): each stated cell rounds before it adds,
 * so a total is the sum of printed cells. A cell is a number, blank, or the
 * gap of a stated amount the instructions do not allow; a gap carries through
 * every total that adds it.
 */

import type {
  ScheduleJCategory,
  ScheduleJColumn,
  ScheduleJEntryLine,
  ScheduleJRecapture,
} from "../../facts/index.js";
import { roundDollars, sumOrBlank } from "../../money.js";
import { unsupported, type Unsupported } from "../../types.js";

export type Cell = number | undefined | Unsupported;

/* Internal sentinel distinguishing a line waiting on an upstream schedule from an intentionally blank cell. */
export const WAITING = Symbol("waiting");
export type EntryCell = Cell | typeof WAITING;

/* The amount columns, in form order; column (f) is figured. */
export const AMOUNT_COLUMNS: readonly ScheduleJColumn[] = [
  "a",
  "b",
  "c",
  "d",
  "e_i",
  "e_ii",
  "e_iii",
  "e_iv",
  "e_v",
  "e_vi",
  "e_vii",
  "e_viii",
  "e_ix",
  "e_x",
];

/* Column (e): previously taxed E&P. (i) to (v) are section 959(c)(1) groups, (vi) to (x) section 959(c)(2) groups. */
const COLUMN_E: readonly ScheduleJColumn[] = AMOUNT_COLUMNS.slice(4);
const SECTION_959C1_GROUPS: readonly ScheduleJColumn[] = COLUMN_E.slice(0, 5);
const SECTION_959C2_GROUPS: readonly ScheduleJColumn[] = COLUMN_E.slice(5);

/*
 * Column (f), "Total Section 964(a) E&P (combine columns (a), (b), (c), and
 * (e)(i) through (e)(x))" (irs-5471-schj-face-2025::sec::face-part-i-2::b01): "Do not include
 * column (d) amounts in the total reported in column (f)"
 * (irs-5471-inst-2025::sec::part-i-accumulated-e-p-of-controlled-foreign::b08).
 */
export const COLUMN_F_TERMS: readonly ScheduleJColumn[] = AMOUNT_COLUMNS.filter(
  (column) => column !== "d",
);

export const ENTRY_LINES: readonly ScheduleJEntryLine[] = [
  "1a",
  "1b",
  "2a",
  "2b",
  "3",
  "4",
  "5a",
  "5b",
  "6",
  "8",
  "9",
  "10",
  "11",
  "12",
  "13",
];

export type FiguredLine = "1c" | "7" | "14";
export type ScheduleJLine = ScheduleJEntryLine | FiguredLine;

/* Every line of Part I, in form order. */
export const PART_I_LINES: readonly ScheduleJLine[] = [
  "1a",
  "1b",
  "1c",
  "2a",
  "2b",
  "3",
  "4",
  "5a",
  "5b",
  "6",
  "7",
  "8",
  "9",
  "10",
  "11",
  "12",
  "13",
  "14",
];

/*
 * The figured lines (irs-5471-schj-face-2025::sec::face-part-i::b01, ::b02): 1c "combine lines 1a
 * and 1b"; 7 "combine lines 1c through 6"; 14 "combine lines 7 through 13".
 */
const FIGURED_LINE_TERMS: Record<FiguredLine, readonly ScheduleJLine[]> = {
  "1c": ["1a", "1b"],
  "7": ["1c", "2a", "2b", "3", "4", "5a", "5b", "6"],
  "14": ["7", "8", "9", "10", "11", "12", "13"],
};

/*
 * Column (d) of three lines is the other columns' amount with the other sign:
 * 2a "Report the unsuspended taxes on line 2a of column (d) as a positive
 * number. Report the unsuspended taxes as negative numbers on line 2a of
 * column (a), (b), (c), or (e)" (::line-2a-3::b01); 5b "An amount equal to the
 * total hovering deficits reported on columns (a), (b), and (c), line 5b is
 * included as a negative number in column (d)" (::line-5b-3::b01); 13 "The
 * same amount entered in column (d) is reported as a negative number on line
 * 13 of column (a) or (b)" (::line-13-2::b01). A stated column (d) on these
 * lines is not read.
 */
const FIGURED_COLUMN_D: Partial<Record<ScheduleJEntryLine, readonly ScheduleJColumn[]>> = {
  "2a": COLUMN_F_TERMS,
  "5b": ["a", "b", "c"],
  "13": ["a", "b"],
};

type Sign = "negative" | "positive";

interface SignRule {
  line: ScheduleJEntryLine;
  columns: readonly ScheduleJColumn[];
  sign: Sign;
  block: string;
}

/* The lines whose instructions fix the sign of a stated amount (irs-5471-inst-2025::sec::<block>). */
const SIGN_RULES: readonly SignRule[] = [
  // "Such amounts are reported as negative numbers": the hovering deficits and suspended taxes brought forward.
  { line: "1a", columns: ["d"], sign: "negative", block: "lines-1a-through-1c::b01" },
  { line: "2a", columns: COLUMN_F_TERMS, sign: "negative", block: "line-2a-3::b01" },
  { line: "2b", columns: ["d"], sign: "negative", block: "line-2b-3::b01" },
  { line: "4", columns: AMOUNT_COLUMNS, sign: "positive", block: "line-4-5::b01" },
  { line: "5a", columns: ["d"], sign: "negative", block: "line-5a-2::b01" },
  { line: "5b", columns: ["a", "b", "c"], sign: "positive", block: "line-5b-3::b01" },
  { line: "8", columns: ["a", "b", "c"], sign: "negative", block: "line-8-3::b01" },
  { line: "8", columns: SECTION_959C2_GROUPS, sign: "positive", block: "line-8-3::b01" },
  { line: "9", columns: AMOUNT_COLUMNS, sign: "negative", block: "line-9-3::b01" },
  { line: "10", columns: SECTION_959C2_GROUPS, sign: "negative", block: "line-10-3::b01" },
  { line: "10", columns: SECTION_959C1_GROUPS, sign: "positive", block: "line-10-3::b01" },
  { line: "11", columns: ["a", "b", "c"], sign: "negative", block: "line-11-3::b01" },
  { line: "11", columns: ["e_iii"], sign: "positive", block: "line-11-3::b01" },
  { line: "13", columns: ["a", "b"], sign: "negative", block: "line-13-2::b01" },
];

const isGap = (cell: EntryCell): cell is Unsupported => typeof cell === "object";

/* The cells added: the first gap, else blank when every cell is blank, else the sum. */
export function sumCells(cells: readonly Cell[]): Cell {
  const gap = cells.find(isGap);
  return gap ?? sumOrBlank(...cells);
}

/* Entry cells added: the first gap, else WAITING if any term waits, else blank or the sum. */
function sumEntryCells(cells: readonly EntryCell[]): EntryCell {
  const gap = cells.find(isGap);
  if (gap !== undefined) return gap;
  if (cells.includes(WAITING)) return WAITING;
  return sumOrBlank(...(cells as readonly (number | undefined)[]));
}

const negated = (cell: EntryCell): EntryCell => (typeof cell === "number" ? 0 - cell : cell);

const columnLabel = (column: ScheduleJColumn) =>
  column.startsWith("e_") ? `(e)(${column.slice(2)})` : `(${column})`;

function signGap(line: ScheduleJEntryLine, column: ScheduleJColumn, amount: number): Cell {
  const rule = SIGN_RULES.find((each) => each.line === line && each.columns.includes(column));
  if (rule === undefined) return amount;
  const wrong = rule.sign === "negative" ? amount > 0 : amount < 0;
  if (!wrong) return amount;
  return unsupported(
    `Line ${line}, column ${columnLabel(column)}: the instructions report this amount as a ${rule.sign} number (irs-5471-inst-2025::sec::${rule.block}), and the stated ${amount} has the other sign.`,
  );
}

/* One stated cell, rounded and checked; blank when the form figures it. */
export function checkedCell(
  line: ScheduleJEntryLine,
  column: ScheduleJColumn,
  value: number | undefined,
): Cell {
  if (column === "d" && FIGURED_COLUMN_D[line] !== undefined) return undefined;
  const amount = roundDollars(value);
  if (amount === undefined) return undefined;
  // "Line 3 should never have an amount entered in column (e)" (::line-3-4::b01).
  if (line === "3" && COLUMN_E.includes(column)) {
    return amount === 0
      ? undefined
      : unsupported(
          `Line 3 never has an amount in column ${columnLabel(column)} (irs-5471-inst-2025::sec::line-3-4::b01); the current year E&P goes in columns (a) to (d).`,
        );
  }
  return signGap(line, column, amount);
}

export type LineCells = Record<ScheduleJColumn, EntryCell>;
export type EntryGrid = Record<ScheduleJEntryLine, LineCells>;

function gridOf(cell: (line: ScheduleJEntryLine, column: ScheduleJColumn) => EntryCell): EntryGrid {
  const lineCells = (line: ScheduleJEntryLine) =>
    Object.fromEntries(AMOUNT_COLUMNS.map((column) => [column, cell(line, column)])) as LineCells;
  return Object.fromEntries(ENTRY_LINES.map((line) => [line, lineCells(line)])) as EntryGrid;
}

/* One separate category's stated lines, checked and rounded. */
export function categoryEntries(category: ScheduleJCategory): EntryGrid {
  return gridOf((line, column) => checkedCell(line, column, category.lines?.[line]?.[column]));
}

/*
 * A category's lines with line 3 from separate Schedule H (sources.ts): the
 * amount in column (a) only. The stated line 3 is not read.
 */
export function withLine3FromScheduleH(entries: EntryGrid, columnA: EntryCell): EntryGrid {
  const blank = Object.fromEntries(AMOUNT_COLUMNS.map((column) => [column, undefined]));
  return { ...entries, "3": { ...(blank as LineCells), a: columnA } };
}

/*
 * The TOTAL Schedule J: "a separate Schedule J using code 'TOTAL' that
 * aggregates all amounts listed for each line and column in Part I of all
 * other Schedules J" (irs-5471-inst-2025::sec::schedule-j::b03).
 */
export function totalEntries(grids: readonly EntryGrid[]): EntryGrid {
  return gridOf((line, column) => sumEntryCells(grids.map((grid) => grid[line][column])));
}

export type PrintedColumn = ScheduleJColumn | "f";
export type PartIGrid = Record<ScheduleJLine, Record<PrintedColumn, Cell>>;

function withColumnD(line: ScheduleJEntryLine, cells: LineCells): LineCells {
  const opposite = FIGURED_COLUMN_D[line];
  if (opposite === undefined) return cells;
  return { ...cells, d: negated(sumEntryCells(opposite.map((column) => cells[column]))) };
}

function combined(lines: Partial<Record<ScheduleJLine, LineCells>>, line: FiguredLine): LineCells {
  const terms = FIGURED_LINE_TERMS[line];
  const column = (each: ScheduleJColumn) => sumEntryCells(terms.map((term) => lines[term]?.[each]));
  return Object.fromEntries(AMOUNT_COLUMNS.map((each) => [each, column(each)])) as LineCells;
}

const settledCell = (cell: EntryCell): Cell => (cell === WAITING ? undefined : cell);

/*
 * DECISION (2026-11-29, by the author, 5471-schedule-j-1): column (f) prints
 * on every line. The instructions say "Use column (f) to report the opening
 * and closing balances of the foreign corporation's accumulated E&P"
 * (irs-5471-inst-2025::sec::part-i-accumulated-e-p-of-controlled-foreign::b07).
 * The form gives column (f) a box on every line under "combine columns (a),
 * (b), (c), and (e)(i) through (e)(x)" (irs-5471-schj-face-2025::sec::face-part-i-2::b01),
 * and line 9 needs it: "The total of all amounts entered in column (d) of
 * Schedule R ... must equal the amount on line 9, column (f)"
 * (irs-5471-inst-2025::sec::line-9-3::b01). The engine follows the form's
 * arithmetic, because a sentence that leaves line 9 column (f) blank breaks it.
 *
 * Column (f) of a line adds its columns (a), (b), (c) and (e). Line 14's
 * prints 0 with nothing to add: the closing balance, and "When a schedule is
 * required but all amounts are zero, the schedule should still be filed with
 * one or more zero amounts" (irs-5471-inst-2025::sec::who-must-file::b01).
 * A line waiting on an upstream schedule stays blank instead of printing 0.
 */
function withColumnF(line: ScheduleJLine, cells: LineCells): Record<PrintedColumn, Cell> {
  const total = sumEntryCells(COLUMN_F_TERMS.map((column) => cells[column]));
  const printed = Object.fromEntries(
    AMOUNT_COLUMNS.map((column) => [column, settledCell(cells[column])]),
  ) as Record<ScheduleJColumn, Cell>;
  const columnF: Cell =
    total === WAITING ? undefined : line === "14" && total === undefined ? 0 : total;
  return { ...printed, f: columnF };
}

/* Part I as printed: the stated lines, the figured column (d) cells, lines 1c, 7 and 14, and column (f). */
export function partIGrid(entries: EntryGrid): PartIGrid {
  const lines: Partial<Record<ScheduleJLine, LineCells>> = {};
  for (const line of ENTRY_LINES) lines[line] = withColumnD(line, entries[line]);
  const line1c = combined(lines, "1c");
  // "These lines of column (d) account for the balance of prior-year hovering deficits and suspended taxes ... reported as negative numbers" (::lines-1a-through-1c::b01).
  lines["1c"] =
    typeof line1c.d === "number" && line1c.d > 0
      ? {
          ...line1c,
          d: unsupported(
            `Line 1c, column (d): the instructions report hovering deficits and suspended taxes as negative numbers (irs-5471-inst-2025::sec::lines-1a-through-1c::b01), and combined lines 1a and 1b equal ${line1c.d}.`,
          ),
        }
      : line1c;
  lines["7"] = combined(lines, "7");
  lines["14"] = combined(lines, "14");
  const printed = PART_I_LINES.map((line) => [line, withColumnF(line, lines[line] as LineCells)]);
  return Object.fromEntries(printed) as PartIGrid;
}

/*
 * Line 9, column (f), of the TOTAL copy (or the only copy), with separate
 * Schedule R filed: "The total of all amounts entered in column (d) of
 * Schedule R (Form 5471), must equal the amount on line 9, column (f)", and
 * "Report actual distributions as negative numbers"
 * (irs-5471-inst-2025::sec::line-9-3::b01). Column (f) is the negative of
 * Schedule R's total. The stated line 9 cells split it by kind of E&P, and
 * their sum must be the same amount: a sum that differs is a gap. Blank while
 * Schedule R waits; Schedule R's gap carries.
 */
export function line9ColumnFWithScheduleR(
  own: Cell,
  scheduleRTotal: number | Unsupported | undefined,
): Cell {
  if (scheduleRTotal === undefined) return undefined;
  if (isGap(scheduleRTotal)) return scheduleRTotal;
  if (isGap(own)) return own;
  const fromScheduleR = 0 - scheduleRTotal;
  if ((own ?? 0) === fromScheduleR) return own;
  return unsupported(
    `Line 9, column (f): Schedule R's column (d) adds to ${scheduleRTotal}, so this line is ${fromScheduleR} (irs-5471-inst-2025::sec::line-9-3::b01), but the stated line 9 cells add to ${own ?? 0}. The distributions on Schedule J and Schedule R need to agree.`,
  );
}

/* Line 14, column (f), carries line 9 column (f)'s Schedule R gap or waits while Schedule R waits. */
export function line14ColumnFWithScheduleR(
  own14F: Cell,
  line9ColumnF: Cell,
  scheduleRTotal: number | Unsupported | undefined,
): Cell {
  if (isGap(own14F)) return own14F;
  if (scheduleRTotal === undefined) return undefined;
  if (isGap(line9ColumnF)) return line9ColumnF;
  return own14F;
}

export interface PartIILines {
  line1: Cell;
  line2: Cell;
  line3: Cell;
  line4: Cell;
}

function recaptureSign(line: string, value: number | undefined, sign: Sign): Cell {
  const amount = roundDollars(value);
  if (amount === undefined) return undefined;
  const wrong = sign === "negative" ? amount > 0 : amount < 0;
  if (!wrong) return amount;
  return unsupported(
    `Part II line ${line} is printed as a ${sign} number ("combine lines 1 through 3", irs-5471-schj-face-2025::sec::face-part-ii::b01), and the stated ${amount} has the other sign.`,
  );
}

/*
 * Part II, section 952(c)(2): lines 1 to 3 as stated; line 4 "Balance at end
 * of year (combine lines 1 through 3)" (irs-5471-schj-face-2025::sec::face-part-ii::b01).
 * Line 2 adds and line 3 subtracts, so line 3 prints as a negative number,
 * as every decrease does in Part I (QUESTIONS.md).
 */
export function partIILines(recapture: ScheduleJRecapture): PartIILines {
  const line1 = roundDollars(recapture.beginningBalance);
  const line2 = recaptureSign("2", recapture.additions, "positive");
  const line3 = recaptureSign("3", recapture.subtractions, "negative");
  return { line1, line2, line3, line4: sumCells([line1, line2, line3]) ?? 0 };
}
