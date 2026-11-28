/*
 * What Form 8275 prints where. The form has no arithmetic: every content line
 * is a stated answer of one disclosure statement
 * (facts/kinds/disclosureStatement.ts), or a line of the return that an item
 * names as its amount. This file lays the text out: the six rows of Part I, the
 * six lines of Part II, and Part IV for what does not fit. "Use Part IV on page
 * 2 if you need more space for Parts I and/or II. Include the corresponding
 * part and line number from page 1" (irs-8275-inst-2025::sec::specific-instructions::b01).
 */

import type { DisclosureItem } from "../../facts/index.js";
import { formatDollars } from "../../money.js";

/* Part I and Part II each have six numbered lines (irs-8275-face-2025::sec::face-part-i::b01). */
export const PRINTED_LINES = 6;
/* Each Part II line has three rows on the form. */
export const PART_II_ROWS = 3;
/* Part IV has 27 one-line rows (face-part-iv::b01). */
export const PART_IV_ROWS = 27;

/*
 * Characters that fit at the form's 8-point font, about 4.4 points each: Part
 * II rows 1 and 2 are 518 points wide, row 3 is 540; Part IV rows are 540.
 * Column (c) is a two-row box 214 points wide.
 */
export const PART_II_ROW_CHARACTERS: readonly number[] = [115, 115, 120];
export const PART_IV_ROW_CHARACTERS = 120;
export const COLUMN_C_ROWS = 2;
export const COLUMN_C_ROW_CHARACTERS = 45;

/*
 * The one-line columns: the renderer shrinks a text that is too wide, so a
 * column holds the characters that fit at 6 points (columns (a) 100 points, (b)
 * 63, (d) 50). Column (e) takes 3 characters (the widget's maximum length).
 * Longer text prints in Part IV, and the column points there.
 */
export const SHORT_COLUMNS = {
  a: { characters: 29, pointer: "See Part IV" },
  b: { characters: 18, pointer: "See Part IV" },
  d: { characters: 14, pointer: "See Part IV" },
  e: { characters: 3, pointer: "IV" },
} as const;

export type ShortColumn = keyof typeof SHORT_COLUMNS;

const SHORT_COLUMN_FIELD = {
  a: "authority",
  b: "item",
  d: "formOrSchedule",
  e: "line",
} as const satisfies Record<ShortColumn, keyof DisclosureItem>;

export type Item = Partial<DisclosureItem>;

/* A paragraph's words: tabs count as spaces, and a run of spaces is one break. */
const wordsOf = (paragraph: string): string[] =>
  paragraph
    .replaceAll("\t", " ")
    .split(" ")
    .filter((word) => word !== "");

/*
 * Adds one word to the row being filled: a word that does not fit starts the
 * next row, and a word longer than a whole row is cut at the row's width.
 * Returns the row still being filled; full rows go into `rows`.
 */
function placeWord(
  rows: string[],
  current: string,
  word: string,
  widthOf: (row: number) => number,
): string {
  let line = current;
  let rest = word;
  while (rest !== "") {
    const width = widthOf(rows.length);
    const joined = line === "" ? rest : `${line} ${rest}`;
    if (joined.length <= width) return joined;
    if (line !== "") {
      rows.push(line);
      line = "";
    } else {
      rows.push(rest.slice(0, width));
      rest = rest.slice(width);
    }
  }
  return line;
}

/* The text in rows, as many as it needs; a line break starts a new row, an empty paragraph takes none. */
export function wrapRows(text: string, widthOf: (row: number) => number): string[] {
  const rows: string[] = [];
  for (const paragraph of text.split("\n")) {
    const last = wordsOf(paragraph).reduce(
      (line, word) => placeWord(rows, line, word, widthOf),
      "",
    );
    if (last !== "") rows.push(last);
  }
  return rows;
}

/* The rows a box of `widths` holds, and the text left over for Part IV ("" when it all fits). */
export function fitRows(text: string, widths: readonly number[]): { rows: string[]; rest: string } {
  const last = widths[widths.length - 1];
  const rows = wrapRows(text, (row) => widths[row] ?? last);
  return { rows: rows.slice(0, widths.length), rest: rows.slice(widths.length).join(" ") };
}

/* An amount as text: whole dollars, a negative amount in parentheses. */
export const amountText = (amount: number): string =>
  amount < 0 ? `(${formatDollars(-amount)})` : formatDollars(amount);

/* A one-line column of a printed line: the text, or the pointer to Part IV; blank when not stated. */
export function shortColumnOf(item: Item, column: ShortColumn): string | undefined {
  const text = item[SHORT_COLUMN_FIELD[column]];
  if (text === undefined) return undefined;
  const { characters, pointer } = SHORT_COLUMNS[column];
  return text.length <= characters ? text : pointer;
}

const COLUMN_C_WIDTHS = Array.from({ length: COLUMN_C_ROWS }, () => COLUMN_C_ROW_CHARACTERS);

/* Column (c) of a printed line: its two rows, one line break between them. */
export function columnCOf(item: Item): string | undefined {
  return item.description === undefined
    ? undefined
    : fitRows(item.description, COLUMN_C_WIDTHS).rows.join("\n");
}

/* Row `row` (1 to 3) of a printed Part II line; blank when the explanation is shorter. */
export function partIIRowOf(item: Item, row: number): string | undefined {
  if (item.explanation === undefined) return undefined;
  return fitRows(item.explanation, PART_II_ROW_CHARACTERS).rows[row - 1];
}

/* What a printed Part I line (1 to 6) sends to Part IV: each column that does not fit. */
function printedPartIOverflow(item: Item, line: number): string[] {
  const shortColumn = (column: ShortColumn): string[] => {
    const text = item[SHORT_COLUMN_FIELD[column]];
    return text !== undefined && text.length > SHORT_COLUMNS[column].characters
      ? [`Part I, line ${line}, column (${column}): ${text}`]
      : [];
  };
  const rest = item.description ? fitRows(item.description, COLUMN_C_WIDTHS).rest : "";
  const columnC = rest === "" ? [] : [`Part I, line ${line}, column (c), continued: ${rest}`];
  return [
    ...shortColumn("a"),
    ...shortColumn("b"),
    ...columnC,
    ...shortColumn("d"),
    ...shortColumn("e"),
  ];
}

/* A Part I line after line 6, written out in Part IV with its column letters. */
function laterPartILine(item: Item, line: number, amount: number): string {
  const columns: Array<[string, string | undefined]> = [
    ["a", item.authority],
    ["b", item.item],
    ["c", item.description],
    ["d", item.formOrSchedule],
    ["e", item.line],
    ["f", amountText(amount)],
  ];
  const stated = columns.filter(([, text]) => text !== undefined);
  return `Part I, line ${line}: ${stated.map(([letter, text]) => `(${letter}) ${text}`).join("; ")}`;
}

/* What Part II line `line` sends to Part IV: the rest of a printed line, or a whole later line. */
function partIIParagraph(item: Item, line: number): string[] {
  if (item.explanation === undefined) return [];
  if (line > PRINTED_LINES) return [`Part II, line ${line}: ${item.explanation}`];
  const { rest } = fitRows(item.explanation, PART_II_ROW_CHARACTERS);
  return rest === "" ? [] : [`Part II, line ${line}, continued: ${rest}`];
}

/*
 * Part IV's paragraphs in form order: Part I's lines, then Part II's. Each
 * names its part and line number from page 1; an item after line 6 continues
 * the numbering (QUESTIONS.md item 3). `amounts` holds each item's column (f).
 */
export function partIVParagraphs(items: readonly Item[], amounts: readonly number[]): string[] {
  const partI = items.flatMap((item, index) =>
    index < PRINTED_LINES
      ? printedPartIOverflow(item, index + 1)
      : [laterPartILine(item, index + 1, amounts[index])],
  );
  const partII = items.flatMap((item, index) => partIIParagraph(item, index + 1));
  return [...partI, ...partII];
}

/* Part IV: the rows, or how many rows the text needs when the form's 27 do not hold it. */
export type PartIV = { kind: "rows"; rows: string[] } | { kind: "overflow"; rowsNeeded: number };

/* Each paragraph starts on a new row. */
export function partIVOf(items: readonly Item[], amounts: readonly number[]): PartIV {
  const rows = partIVParagraphs(items, amounts).flatMap((paragraph) =>
    wrapRows(paragraph, () => PART_IV_ROW_CHARACTERS),
  );
  return rows.length <= PART_IV_ROWS
    ? { kind: "rows", rows }
    : { kind: "overflow", rowsNeeded: rows.length };
}

/* Part III line 3: a YYYY-MM-DD date in the MM, DD and YYYY boxes. */
export interface DateBoxes {
  month: string;
  day: string;
  year: string;
}

export const dateBoxesOf = (parts: [string, string, string] | undefined): DateBoxes | undefined =>
  parts === undefined ? undefined : { year: parts[0], month: parts[1], day: parts[2] };

/* "If the pass-through entity filed its return electronically using e-file, enter 'e-file' on line 4" (line-4::b01). */
export const E_FILE = "e-file";
