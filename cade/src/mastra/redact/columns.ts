import { labelFromPrint } from "./idFields";
import { type NameLabel, nameLabel } from "./nameLabels";
import { isHeading } from "./orgWords";

/*
 * What stands below a label or above an address, by the lines and columns of a text
 * alone. A form often prints a label and its value in one size and from one edge, so
 * on the page they are one block and not a box with a value (documents/boxes.ts), and
 * a form pasted into the chat has no page at all.
 */

/* A piece of a line between wide gaps: where it starts in the text, and its columns. */
export interface Cell {
  start: number;
  text: string;
  from: number;
  to: number;
}
export type Rows = Cell[][];

function cellsOf(line: string, at: number): Cell[] {
  return [...line.matchAll(/\S+(?: \S+)*/g)].map(({ index, 0: text }) => ({
    start: at + index,
    text,
    from: index,
    to: index + text.length,
  }));
}

export function rowsOf(src: string): Rows {
  let at = 0;
  return src.split("\n").map((line) => {
    const cells = cellsOf(line, at);
    at += line.length + 1;
    return cells;
  });
}

/* How far below its label a value may stand, empty lines and other columns' lines included. */
const LINES = 7;
/* A label goes on in the next line in small letters: "or foreign postal code, and telephone no." */
const goesOn = (text: string) => /^\(?[\p{Ll}]/u.test(text) || /^ZIP\b/.test(text);
/* A neighbour of the label may reach a little under it, a value starts at its edge. */
const under = (cells: Cell[], label: Cell) =>
  cells.find((each) => each.from < label.to && each.to > label.from);

/* The row of the first cell below `label` in its columns that is no part of it. */
function below(rows: Rows, row: number, label: Cell): number {
  let left = 2;
  for (let next = row + 1; next <= row + LINES && next < rows.length; next += 1) {
    const cell = under(rows[next], label);
    if (!cell) continue;
    if (!goesOn(cell.text) || left === 0) return next;
    left -= 1;
  }
  return rows.length;
}

/* A label over names (NAMES_UNDER), and the cells below it with the whole row of each. */
export interface Labeled {
  label: string;
  says: NameLabel;
  values: Array<{ cell: Cell; row: Cell[] }>;
}

/* The cells right under each other from the first value on; one empty line between two is allowed. */
function valuesOf(rows: Rows, row: number, label: Cell): Labeled["values"] {
  const values: Labeled["values"] = [];
  let next = below(rows, row, label);
  while (next < rows.length) {
    const cell = under(rows[next], label);
    if (!cell) break;
    values.push({ cell, row: rows[next] });
    next += rows[next + 1]?.length === 0 ? 2 : 1;
  }
  return values;
}

const LONGEST_LABEL = 160;
/* Over a column that lists people one such word is enough: "Child    Date of birth". */
const NAMES_UNDER = /name|signature|^(?:child(?:ren)?|(?:dependent|student|patient|employee)s?)$/i;
export const labeledIn = (rows: Rows): Labeled[] =>
  rows.flatMap((cells, row) =>
    cells.flatMap((cell) => {
      if (!NAMES_UNDER.test(cell.text) || cell.text.length > LONGEST_LABEL) return [];
      const says = nameLabel(labelFromPrint(cell.text));
      return says ? [{ label: cell.text, says, values: valuesOf(rows, row, cell) }] : [];
    }),
  );

const CITY = /^\p{L}[\p{L}.' -]+,? +[A-Z]{2},? +\d{5}(?:-\d{4})?$/u;
const STREET =
  /^(?:\d|p\.? ?o\.? ?box|one |two |three |(?:apt|suite|ste|unit|floor|fl|rm|room|dept)\b)/i;
export const isStreetLine = (text: string) => STREET.test(text) || CITY.test(text);
/* How many lines are an address, where one stands first: a form may print a name under it. */
export function addressLines(lines: string[]): number {
  const texts = lines.map((line) => line.trim());
  const city = texts.findIndex((text) => CITY.test(text));
  return texts.slice(0, city + 1).every(isStreetLine) ? city + 1 : 0;
}
/* On one line with its street, as a letterhead has it: "88 Mill St, Bend, OR 97701 | (541) 555-0177". */
const IN_ONE =
  /^(?:\d|P\.? ?O\.? ?B(?:ox|OX) )[^|]{3,60}[ ,] ?\p{L}[\p{L}.' -]+,? +[A-Z]{2},? +\d{5}(?![\d,.])/u;
/* From one edge, or around one middle. */
const isInLine = (one: Cell, other: Cell) =>
  Math.abs(one.from - other.from) <= 2 || Math.abs(one.from + one.to - other.from - other.to) <= 4;
const CARE_OF = /^(?:c\/o|attn:?|(?:(?:mail|bill|sent?|pay|remit) )?to:|from:) +/i;
const MOST_ABOVE = 6;
/* Rows between them that hold only what stands in another column, or nothing. */
const MOST_EMPTY = 2;

/*
 * The lines right over each address, from the closest up: over a street and "Reno, NV
 * 89501" stands who it is sent to, as in the window of an envelope, with no label at all.
 */
export const overAddressesIn = (rows: Rows): Cell[][] =>
  rows.flatMap((cells, row) =>
    cells.flatMap((city) => {
      const inOne = IN_ONE.test(city.text);
      if (!inOne && !CITY.test(city.text)) return [];
      let street = inOne;
      const above: Cell[] = [];
      let empty = 0;
      for (let next = row - 1; next >= Math.max(0, row - MOST_ABOVE); next -= 1) {
        const cell = rows[next].find((each) => isInLine(each, city));
        if (!cell && above.length === 0 && (empty += 1) <= MOST_EMPTY) continue;
        if (!cell || (above.length > 0 && STREET.test(cell.text))) break;
        if (STREET.test(cell.text)) street = true;
        else {
          const care = CARE_OF.exec(cell.text)?.[0].length ?? 0;
          const text = cell.text.slice(care);
          /* Over one line a heading is as likely: "Rental Property / 12 Elm St, Reno, NV 89501". */
          if (inOne && isHeading(text)) break;
          above.push({ ...cell, start: cell.start + care, text });
        }
      }
      return street && above.length > 0 ? [above] : [];
    }),
  );
