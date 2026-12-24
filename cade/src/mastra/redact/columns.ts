import { type Cell, joined, OPENING, walk } from "./grid";
import { labelFromPrint } from "./idFields";
import { type NameLabel, nameLabel } from "./nameLabels";
import { isHeading } from "./orgWords";

/*
 * What stands below a label or above an address, by the lines and columns of a text
 * alone. A form often prints a label and its value in one size and from one edge, so
 * on the page they are one block and not a box with a value (documents/boxes.ts), and
 * a form pasted into the chat has no page at all.
 */

/* How far below its label a value may stand, empty lines and other columns' lines included. */
const LINES = 7;
/* A label goes on in the next line in small letters: "or foreign postal code, and telephone no." */
const goesOn = (text: string) => /^\(?[\p{Ll}]/u.test(text) || /^ZIP\b/.test(text);
/* A label over names (NAMES_UNDER), and the cells below it with the whole row of each. */
export interface Labeled {
  label: string;
  says: NameLabel;
  /* Read as far as they are asked for: each of a thousand labels may stand over all lines after it. */
  values(): Generator<{ cell: Cell; row: Cell[] }>;
}

/*
 * The cells under a label, from the first that is no part of it: right under each other, but
 * for one empty line. A neighbor's value may reach a little under the label.
 */
function* valuesOf(rows: Cell[][], row: number, label: Cell): ReturnType<Labeled["values"]> {
  let lines = 0;
  let rest = 2;
  let isApart = false;
  let isFirst = true;
  for (const { cell, isEmpty, row: cells } of walk(rows, row, label, 1)) {
    if (isFirst) {
      if ((lines += 1) > LINES) break;
      if (!cell || (goesOn(cell.text) && (rest -= 1) >= 0)) continue;
      isFirst = false;
    }
    if (cell) yield { cell, row: cells };
    else if (!isEmpty || isApart) break;
    isApart = isEmpty;
  }
}

/* "Your signature: Magnus E. …": each label with a colon after it, and where its value starts. */
const COLON = new RegExp(
  `((?:[^\\n|;:.,(]|\\([^\\n|;:()]{0,30}\\)){2,60}):[ \\t]*(?:${OPENING}[ \\t]*)*(?=\\S)`,
  "gu",
);
export const afterColonsIn = (src: string) =>
  [...src.matchAll(COLON)].map(({ index, 0: { length }, 1: label }) => ({
    label: labelFromPrint(
      label
        .trimEnd()
        .split(/ {2,}|\t/)
        .at(-1)!,
    ),
    start: index + length,
  }));

const LONGEST_LABEL = 160;
/* Over a column that lists people one such word is enough: "Child    Date of birth". */
const NAMES_UNDER = /name|signature|^(?:child(?:ren)?|(?:dependent|student|patient|employee)s?)$/i;
export const labeledIn = (rows: Cell[][]): Labeled[] =>
  rows.flatMap((cells, row) =>
    cells.flatMap((cell) => {
      if (!NAMES_UNDER.test(cell.text) || cell.text.length > LONGEST_LABEL) return [];
      const says = nameLabel(labelFromPrint(cell.text));
      return says ? [{ label: cell.text, says, values: () => valuesOf(rows, row, cell) }] : [];
    }),
  );

/* A label that stands before its values and not over them: "Contact    Dana Whitfield    Lee Okonedo". */
const NAMES_BESIDE = /^(?:contact|name)s?:?$/i;
export const besideLabelsIn = (rows: Cell[][]): Cell[][] =>
  rows.filter(([first, ...cells]) => first && NAMES_BESIDE.test(first.text) && cells.length > 0);

const CITY = /^\p{L}[\p{L}.' -]+,? +[A-Z]{2},? +\d{5}(?:-\d{4})?$/u;
const STREET =
  /^(?:\d|p\.? ?o\.? ?box|one |two |three |(?:apt|suite|ste|unit|floor|fl|rm|room|dept)\b)/i;
export const isStreetLine = (text: string) => STREET.test(text) || CITY.test(text);
/* How many lines are an address, where one stands first: a form may print a name under it. */
export const LONGEST_ADDRESS = 6;
export function addressLines(lines: string[]): number {
  const texts = lines.slice(0, LONGEST_ADDRESS).map((line) => line.trim());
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
export const overAddressesIn = (rows: Cell[][]): Cell[][] =>
  joined(rows).flatMap((cells, row) =>
    [...new Set([...rows[row], ...cells])].flatMap((city) => {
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
