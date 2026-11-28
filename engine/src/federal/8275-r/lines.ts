/*
 * What Form 8275-R prints where. The form has no arithmetic: every content line
 * is a stated answer (facts/kinds/regulationDisclosure.ts). This file lays the
 * text out: the six rows of Part I, the six lines of Part II, and Part IV,
 * which holds what does not fit: "Use Part IV on page 2 if you need more space
 * for Parts I and/or II. Include the corresponding part and line number from
 * page 1" (irs-8275r-inst-2025::sec::specific-instructions::b01).
 */

import { formatDollars } from "../../money.js";

/* Part I and Part II have six lines each (irs-8275r-face-2025::sec::face-part-i::b01). */
export const PRINTED_LINES = 6;
/* Part IV has 28 rows (face-part-iv::b01). */
export const PART_IV_ROWS = 28;

/*
 * Characters that fit in each box. Columns (a), (b), (d) and (e) take the
 * maxLength of their widget on the blank PDF (19, 12, 10, 4): a longer text
 * loses its punctuation when the PDF is filled. The other boxes have no
 * maxLength: about 4.44 points a character at the form's 8-point font, for a
 * row of column (c) of 214 points, Part II row 1 of 526, and its rows 2 and 3
 * and each row of Part IV of 540.
 */
export const COLUMN_A_CHARACTERS = 19;
export const COLUMN_B_CHARACTERS = 12;
export const COLUMN_C_CHARACTERS = 47;
export const COLUMN_C_ROWS = 2;
export const COLUMN_D_CHARACTERS = 10;
export const COLUMN_E_CHARACTERS = 4;

/* What a one-row column prints when its text is in Part IV (QUESTIONS.md item 4). */
export const SEE_PART_IV = "See Part IV";
export const PART_II_FIRST_ROW_CHARACTERS = 118;
export const FULL_ROW_CHARACTERS = 121;
export const PART_II_ROWS = 3;

/* The text a box prints, and the words that did not fit ("" when all did). */
export interface Fitted {
  rows: string[];
  rest: string;
}

const PARAGRAPH = "\n";

/* The text as words and paragraph breaks: tabs count as spaces, and empty paragraphs drop. */
function tokensOf(text: string): string[] {
  const paragraphs = text
    .split(PARAGRAPH)
    .map((paragraph) =>
      paragraph
        .replaceAll("\t", " ")
        .split(" ")
        .filter((word) => word !== ""),
    )
    .filter((words) => words.length > 0);
  return paragraphs.flatMap((words, index) => (index === 0 ? words : [PARAGRAPH, ...words]));
}

const textOfTokens = (tokens: string[]): string =>
  tokens.reduce((text, token) => {
    if (token === PARAGRAPH) return `${text}${PARAGRAPH}`;
    return text === "" || text.endsWith(PARAGRAPH) ? `${text}${token}` : `${text} ${token}`;
  }, "");

/*
 * Fills the rows in order, `widths[i]` characters on row i: the words of a
 * paragraph fill a row, then the next; a paragraph break starts a new row; a
 * word longer than a whole row is cut at the row's width. What does not fit
 * comes back as `rest`.
 */
export function fitText(text: string, widths: readonly number[]): Fitted {
  const tokens = tokensOf(text);
  const rows: string[] = [];
  let line = "";
  let index = 0;
  while (index < tokens.length && rows.length < widths.length) {
    const token = tokens[index]!;
    const width = widths[rows.length]!;
    if (token === PARAGRAPH) {
      if (line !== "") rows.push(line);
      line = "";
      index += 1;
      continue;
    }
    const joined = line === "" ? token : `${line} ${token}`;
    if (joined.length <= width) {
      line = joined;
      index += 1;
    } else if (line !== "") {
      rows.push(line);
      line = "";
    } else {
      rows.push(token.slice(0, width));
      tokens[index] = token.slice(width);
    }
  }
  if (line !== "" && rows.length < widths.length) rows.push(line);
  const rest = tokens.slice(index);
  // A paragraph break right where the rows end starts nothing: the rest begins with its words.
  while (rest[0] === PARAGRAPH) rest.shift();
  return { rows, rest: textOfTokens(rest) };
}

/* `count` rows of one width. */
const sameWidths = (count: number, width: number): number[] =>
  Array.from({ length: count }, () => width);

/* Text laid over as many rows of one width as it needs. */
export function rowsOf(text: string, width: number): string[] {
  const rows: string[] = [];
  let rest = text;
  while (rest !== "") {
    const fitted = fitText(rest, [width]);
    rows.push(...fitted.rows);
    rest = fitted.rest;
  }
  return rows;
}

/* One item as the layout sees it: the stated texts and the amount already settled. */
export interface LayoutItem {
  regulationSection?: string;
  itemName?: string;
  description?: string;
  formOrSchedule?: string;
  lineNumber?: string;
  amount?: number;
  explanation?: string;
}

/* What one line of Parts I and II prints. */
export interface PrintedLine {
  columnA?: string;
  columnB?: string;
  columnC: string[];
  columnD?: string;
  columnE?: string;
  amount?: number;
  explanation: string[];
}

/* One entry of Part IV: its label ("Part II, line 1 (continued):") and its text. */
export interface ContinuedEntry {
  label: string;
  text: string;
}

export type PartIV = { kind: "rows"; rows: string[] } | { kind: "overflow"; rowsNeeded: number };

export interface Layout {
  lines: PrintedLine[];
  partIV: PartIV;
}

/*
 * A one-row column. Text that fits prints. Longer text goes to Part IV whole
 * (a citation cut in two misleads), and the box prints "See Part IV", or the
 * words that fit when the box is too narrow for that (columns (d) and (e)).
 */
function oneRow(
  text: string | undefined,
  width: number,
  label: string,
): { printed?: string; entry?: ContinuedEntry } {
  if (text === undefined) return {};
  const fitted = fitText(text, [width]);
  if (fitted.rest === "") return { printed: fitted.rows[0] };
  return {
    printed: SEE_PART_IV.length <= width ? SEE_PART_IV : fitted.rows[0],
    entry: { label, text },
  };
}

/* Line `line` (1 to 6) of Parts I and II, and the Part IV entries of what does not fit. */
function printedLine(
  item: LayoutItem,
  line: number,
): { printed: PrintedLine; partI: ContinuedEntry[]; partII: ContinuedEntry[] } {
  const columnLabel = (column: string) => `Part I, line ${line}, column (${column}):`;
  const label = (column: string) => `Part I, line ${line}, column (${column}) (continued):`;
  const section = oneRow(item.regulationSection, COLUMN_A_CHARACTERS, columnLabel("a"));
  const name = oneRow(item.itemName, COLUMN_B_CHARACTERS, columnLabel("b"));
  const description = fitText(
    item.description ?? "",
    sameWidths(COLUMN_C_ROWS, COLUMN_C_CHARACTERS),
  );
  const form = oneRow(item.formOrSchedule, COLUMN_D_CHARACTERS, columnLabel("d"));
  const lineNumber = oneRow(item.lineNumber, COLUMN_E_CHARACTERS, columnLabel("e"));
  const explanation = fitText(item.explanation ?? "", [
    PART_II_FIRST_ROW_CHARACTERS,
    ...sameWidths(PART_II_ROWS - 1, FULL_ROW_CHARACTERS),
  ]);
  const descriptionEntry =
    description.rest === "" ? undefined : { label: label("c"), text: description.rest };
  const explanationEntry =
    explanation.rest === ""
      ? undefined
      : { label: `Part II, line ${line} (continued):`, text: explanation.rest };
  return {
    printed: {
      columnA: section.printed,
      columnB: name.printed,
      columnC: description.rows,
      columnD: form.printed,
      columnE: lineNumber.printed,
      amount: item.amount,
      explanation: explanation.rows,
    },
    partI: [section.entry, name.entry, descriptionEntry, form.entry, lineNumber.entry].filter(
      (entry): entry is ContinuedEntry => entry !== undefined,
    ),
    partII: explanationEntry ? [explanationEntry] : [],
  };
}

/* A column of an item past line 6, as Part IV writes it: "(a) 1.163-9T(b)(2)(i)(A)". */
const column = (letter: string, text: string | undefined): string[] =>
  text === undefined ? [] : [`(${letter}) ${text}`];

/* An item past line 6: every column of Part I on one entry, and its explanation on another. */
function laterItem(
  item: LayoutItem,
  line: number,
): { partI: ContinuedEntry; partII?: ContinuedEntry } {
  const amount = item.amount === undefined ? undefined : formatDollars(item.amount);
  const columns = [
    ...column("a", item.regulationSection),
    ...column("b", item.itemName),
    ...column("c", item.description),
    ...column("d", item.formOrSchedule),
    ...column("e", item.lineNumber),
    ...column("f", amount),
  ];
  return {
    partI: { label: `Part I, line ${line}:`, text: columns.join("; ") },
    partII:
      item.explanation === undefined
        ? undefined
        : { label: `Part II, line ${line}:`, text: item.explanation },
  };
}

/* Part IV: each entry starts a new row, Part I's entries first, then Part II's. */
export function partIVOf(entries: readonly ContinuedEntry[]): PartIV {
  const rows = entries.flatMap((entry) =>
    rowsOf(`${entry.label} ${entry.text}`, FULL_ROW_CHARACTERS),
  );
  return rows.length <= PART_IV_ROWS
    ? { kind: "rows", rows }
    : { kind: "overflow", rowsNeeded: rows.length };
}

/*
 * The whole form's text: lines 1 to 6 from the first six items, and Part IV
 * with what does not fit on them, then each later item as "Part I, line 7"
 * and "Part II, line 7" (QUESTIONS.md item 1).
 */
export function layOut(items: readonly LayoutItem[]): Layout {
  const printed = items.slice(0, PRINTED_LINES).map((item, index) => printedLine(item, index + 1));
  const later = items
    .slice(PRINTED_LINES)
    .map((item, index) => laterItem(item, PRINTED_LINES + index + 1));
  const partI = [...printed.flatMap((line) => line.partI), ...later.map((item) => item.partI)];
  const partII = [
    ...printed.flatMap((line) => line.partII),
    ...later.flatMap((item) => (item.partII ? [item.partII] : [])),
  ];
  return { lines: printed.map((line) => line.printed), partIV: partIVOf([...partI, ...partII]) };
}

/* Part III line 1: the name, then the address. */
export const entityNameAndAddress = (name: string, address: string): string =>
  `${name}${PARAGRAPH}${address}`;

/* Part III line 3: a "YYYY-MM-DD" date as the form's three boxes, month, day and year. */
export function dateBoxes(isoDate: string): { month: string; day: string; year: string } {
  const [year = "", month = "", day = ""] = isoDate.split("-");
  return { month, day, year };
}
