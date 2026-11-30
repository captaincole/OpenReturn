/*
 * Where each amount of Schedule J (Form 1118) prints: the columns and rows as
 * data, and one function that lays a part out as the catalog's short field
 * ids. A box the form prints in parentheses ("( )") holds the amount without
 * its sign (irs-1118-schj-face-2025::sec::face-part-i::b01).
 */

import {
  FORM_1118_SCHEDULE_J_COLUMNS as COLUMNS,
  type Form1118ScheduleJColumn as Column,
  type Form1118CategoryCode,
} from "../../facts/index.js";
import type { Grid, Line } from "./lines.js";
import type { ScheduleJLines } from "./parts.js";

export type Cells = Record<string, number | string | undefined>;

/* Column (i) to (v) of every part, and the row letter of lines 2, 9 and Part II. */
const ROMAN: Readonly<Record<Column, string>> = {
  section951A: "i",
  foreignBranch: "ii",
  passive: "iii",
  general: "iv",
  other: "v",
};
const ROW_LETTER: Readonly<Record<Column, string>> = {
  section951A: "a",
  foreignBranch: "b",
  passive: "c",
  general: "d",
  other: "e",
};
const US_COLUMN = "vi";

/*
 * The column of each Form 1118 category (line a code,
 * irs-1118-inst-2025::sec::code-category-of-income::b01). Column (v) is
 * "Other income": a section 901(j) country and the income resourced by treaty
 * (irs-1118-schj-inst-2025::sec::computer-generated-schedule::b01).
 */
export const COLUMN_OF_CODE: Readonly<Record<Form1118CategoryCode, Column>> = {
  "951A": "section951A",
  FB: "foreignBranch",
  PAS: "passive",
  GEN: "general",
  "901j": "other",
  "RBT PAS": "other",
  "RBT GEN": "other",
  "RBT FB": "other",
  "RBT 951A": "other",
};

/* The separate category an RBT code resources ("RBT - Country X, Passive", ::computer-generated-schedule::b02). */
const RBT_CATEGORY: Readonly<Record<string, string>> = {
  "RBT PAS": "Passive",
  "RBT GEN": "General",
  "RBT FB": "Foreign branch",
  "RBT 951A": "Section 951A",
};

/*
 * How each line of Part I prints. `sign` is the box's printed parentheses:
 * "columns" in columns (i) to (v), "us" in column (vi), "own" on the row's own
 * column of a grid (line 9), "others" on the other columns (line 2).
 */
type Parentheses = "none" | "columns" | "us" | "own" | "others";
const LINES: ReadonlyArray<[string, keyof ScheduleJLines, Parentheses]> = [
  ["1", "line1", "none"],
  ["3", "line3", "none"],
  ["4", "line4", "us"],
  ["5", "line5", "columns"],
  ["6", "line6", "none"],
  ["7", "line7", "columns"],
  ["8", "line8", "none"],
  ["10", "line10", "us"],
];
const GRIDS: ReadonlyArray<[string, "line2" | "line9", Parentheses]> = [
  ["2", "line2", "others"],
  ["9", "line9", "own"],
];

const printed = (value: number, inParentheses: boolean) =>
  inParentheses ? Math.abs(value) : value;

/* One line of Part I: `0.part1.<line>_col_<roman>`. */
function lineCells(line: string, values: Line, parentheses: Parentheses): Cells {
  const cells: Cells = {};
  for (const column of COLUMNS) {
    const value = values.columns[column];
    if (value !== undefined)
      cells[`0.part1.${line}_col_${ROMAN[column]}`] = printed(value, parentheses === "columns");
  }
  if (values.us !== undefined)
    cells[`0.part1.${line}_col_${US_COLUMN}`] = printed(values.us, parentheses === "us");
  return cells;
}

/* A grid: `<prefix><row letter>_col_<roman>` (lines 2 and 9, Part II). */
function gridCells(prefix: string, grid: Grid, parentheses: Parentheses): Cells {
  const cells: Cells = {};
  for (const row of COLUMNS) {
    for (const column of COLUMNS) {
      const value = grid[row]?.[column];
      if (value === undefined) continue;
      const own = row === column;
      const inParentheses = (parentheses === "own" && own) || (parentheses === "others" && !own);
      cells[`${prefix}${ROW_LETTER[row]}_col_${ROMAN[column]}`] = printed(value, inParentheses);
    }
  }
  return cells;
}

/* Part III or Part IV: `1.<part>.<line>_col_<roman>`. */
function accountCells(part: string, accounts: ScheduleJLines["partIII"]): Cells {
  const cells: Cells = {};
  for (const column of COLUMNS) {
    for (const [line, value] of Object.entries(accounts[column] ?? {})) {
      if (value !== undefined) cells[`1.${part}.${line}_col_${ROMAN[column]}`] = value;
    }
  }
  return cells;
}

/* Part III lines 3 and 4 and Part IV line 3 print in parentheses (irs-1118-schj-face-2025::sec::face-part-iii::b01, ::face-part-iv::b01). */
const ACCOUNT_PARENTHESES = ["part3.3", "part3.4", "part4.3"];

/* Every box the form prints in parentheses, from the same data as the cells. */
export function parenthesizedFields(): string[] {
  const ids: string[] = [];
  for (const [line, , parentheses] of LINES) {
    if (parentheses === "us") ids.push(`0.part1.${line}_col_${US_COLUMN}`);
    if (parentheses === "columns")
      ids.push(...COLUMNS.map((column) => `0.part1.${line}_col_${ROMAN[column]}`));
  }
  for (const [line, , parentheses] of GRIDS) {
    for (const row of COLUMNS) {
      const columns = COLUMNS.filter((column) => (column === row) === (parentheses === "own"));
      ids.push(
        ...columns.map((column) => `0.part1.${line}${ROW_LETTER[row]}_col_${ROMAN[column]}`),
      );
    }
  }
  for (const line of ACCOUNT_PARENTHESES)
    ids.push(...COLUMNS.map((column) => `1.${line}_col_${ROMAN[column]}`));
  return ids;
}

/* Every amount of the schedule. */
export function amountCells(lines: ScheduleJLines): Cells {
  const cells: Cells = { ...lineCells("11", { columns: lines.line11 }, "none") };
  for (const [line, key, parentheses] of LINES)
    Object.assign(cells, lineCells(line, lines[key] as Line, parentheses));
  for (const [line, key, parentheses] of GRIDS)
    Object.assign(cells, gridCells(`0.part1.${line}`, lines[key], parentheses));
  return {
    ...cells,
    ...gridCells("1.part2.", lines.partII, "none"),
    ...accountCells("part3", lines.partIII),
    ...accountCells("part4", lines.partIV),
  };
}

/*
 * The label of column (v) and of rows 2e, 9e and e: "901(j) - name of
 * sanctioned country", or "RBT - name of treaty country and separate category
 * of items of income" (irs-1118-schj-inst-2025::sec::computer-generated-schedule::b02).
 * The label's first line is the short space after "identify ▶", so it holds
 * the code and the second line the country.
 */
export function otherIncomeLabel(code: Form1118CategoryCode, country: string): [string, string] {
  if (code === "901j") return ["901(j) -", country];
  return ["RBT -", `${country}, ${RBT_CATEGORY[code]}`];
}

/* The label cells: column (v) of Parts I and II whenever column (v) has a category, a row's label when its row has an amount. */
export function labelCells(label: [string, string], cells: Cells): Cells {
  const labelled: Cells = {
    "0.part1.col_v_identify_1": label[0],
    "0.part1.col_v_identify_2": label[1],
    "1.part2.col_v_identify_1": label[0],
    "1.part2.col_v_identify_2": label[1],
  };
  for (const prefix of ["0.part1.2e", "0.part1.9e", "1.part2.e"]) {
    const hasAmount = Object.keys(cells).some((key) => key.startsWith(`${prefix}_col_`));
    if (!hasAmount) continue;
    labelled[`${prefix}_identify_1`] = label[0];
    labelled[`${prefix}_identify_2`] = label[1];
  }
  return labelled;
}
