import { type Cell, joined, OPENING, walk } from "./grid";
import { labelFromPrint } from "./idFields";
import { TOKEN_CHAR } from "./idText";
import { FORM_WORDS, type NameLabel, nameLabel } from "./nameLabels";
import { hasEnding } from "./orgEndings";
import { isHeading, startsPublic } from "./orgWords";
import { isSomeone, personAt, type Piece } from "./people";
import { isState } from "./placeWords";
import { isEverydayText, isGiven } from "./words";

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
  values(): Generator<{ cell: Cell; row: Cell[]; isApart: boolean }>;
}

/*
 * The cells under a label, from the first that is no part of it: right under each other, but
 * for one line that is empty or another column's (`isApart`).
 */
function* valuesOf(rows: Cell[][], row: number, label: Cell): ReturnType<Labeled["values"]> {
  let lines = 0;
  let rest = 2;
  let isApart = false;
  let isFirst = true;
  for (const { cell, row: cells } of walk(rows, row, label, 1)) {
    if (isFirst) {
      if ((lines += 1) > LINES) break;
      if (!cell || (goesOn(cell.text) && (rest -= 1) >= 0)) continue;
      isFirst = false;
    }
    if (cell) yield { cell, row: cells, isApart };
    else if (isApart) break;
    isApart = !cell;
  }
}

/* What may follow a name on its line: an aside, a mark, a number, another column. Prose goes on with a word. */
export const ENDS = new RegExp(
  `^(?:$|["\u201d*_\\])]|['\u2019](?![sS](?!\\p{L}))|\\n|  |\\t|,? ?[(|;:\\u2013\\u2014\\d${TOKEN_CHAR}-]|\\.(?:\\s|$))`,
  "u",
);
/*
 * Where the value at `start` ends, if on its line the next label follows close on a name:
 * "Haruki Nakagawa TIN: …", "Haruki Nakagawa Invoice No. 4471", "Haruki Nakagawa March 14, 2025".
 * Behind the label of a person (`isPerson`) a name ends there whatever follows.
 */
const NEXT_LABEL = /^ ?(?:[^\s:]+ ){0,3}[^\s:]*(?<!\d):/;
/* "$240.50", "Check # 8841", "Copy (1)", "Policy No. KM-884120" */
const NUMBERED = new RegExp(
  `^ ?(?:(?=\\p{Lu})(?:\\p{L}+\\.? ){1,3})?(?:# ?|\\()?(?:\\$|\\p{Lu}{1,4}-?(?=\\d))?[\\dXx*${TOKEN_CHAR}]`,
  "u",
);
const NO = /^\.? No\. ?\S{0,9}\d/i;
const COUNTS = /^\.? (?:No ?\d|[#$])/i;
export function valueEnd(src: string, start: number, isPerson = false): number {
  const newline = src.indexOf("\n", start);
  const line = newline < 0 ? src : src.slice(0, newline);
  const { words, end } = personAt(line, start);
  const isWord = ({ text, key }: Piece) => isEverydayText(text) && !isGiven(key);
  const goesOn = !ENDS.test(line.slice(end));
  const label = words.findIndex((word, index) => {
    if (index === 0) return false;
    const after = line.slice(word.end);
    if (FORM_WORDS.has(word.key) || (after[0] === ":" && isWord(word))) return true;
    /* In "Dana Lee Price $240.50" the word may be the name: only after a sure last name. A firm's may have more. */
    const { text, key } = words[index - 1];
    const isSure = !isEverydayText(text) && !isGiven(key);
    return (
      index > 1 &&
      isWord(word) &&
      (NO.test(after) || (isSure && (isPerson ? goesOn : COUNTS.test(after))))
    );
  });
  const own = label < 0 ? words : words.slice(0, label);
  const next = label < 0 ? end : words[label].start;
  const rest = line.slice(next);
  const isName = isSomeone({ words: own, end }) && (label >= 0 || goesOn);
  const isNext =
    NEXT_LABEL.test(rest) ||
    ((label >= 0 || isName) && NUMBERED.test(rest)) ||
    (isPerson && isName && !hasEnding(line.slice(start, end)));
  return own.length > 0 && isNext && line[next] !== ":" ? own.at(-1)!.end : src.length;
}

/* "Your signature: Magnus E. …": each label with a colon after it, and where its value starts and ends. */
const COLON = new RegExp(
  `((?:[^\\n|;:.,(]|\\([^\\n|;:()]{0,30}\\)){2,60}):[ \\t]*(?:${OPENING}[ \\t]*)*(?=\\S)`,
  "gu",
);
const HALF_NAME = /\b(?:first|last|middle|maiden|family|given|sur) ?name/i;
const OF_PARTY = /\b(?:payees?|paid|recipients?|residents?)\b/i;
export function afterColonsIn(src: string) {
  let last = 0;
  return [...src.matchAll(COLON)].flatMap(({ index, 0: { length }, 1: before }) => {
    /* "Client: Haruki Nakagawa Spouse: …": the value before a label is none of it. */
    const colon = index + before.length;
    const label = src
      .slice(last > index && last < colon ? last : index, colon)
      .trim()
      .split(/ {2,}|\t/)
      .at(-1)!;
    const start = index + length;
    const says = nameLabel(labelFromPrint(label));
    /* "For: Kestrel Mesa in 2024" is a thing as often. */
    last = valueEnd(src, start, !!says && says.who !== "business" && !/^(?:for|re)$/i.test(label));
    /* "Payee: Georgia $240" and "Resident: Georgia" are the state's. In "First name: Georgia" it is hers. */
    const value = src.slice(start, Math.min(last, start + 40));
    const isHers = says?.who === "person" && (HALF_NAME.test(label) || !OF_PARTY.test(label));
    const isAlone = !isHers && isState(value) && !NEXT_LABEL.test(src.slice(last, last + 80));
    if (isAlone || startsPublic(src.slice(start, start + 60))) return [];
    return [{ label: labelFromPrint(label), start, end: last }];
  });
}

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

/*
 * A label that stands before its values and not over them, with the cells behind it: "Contact
 * Dana Whitfield    Lee Okonedo", and "Last name    Whitfield    Okonedo" in two people's columns.
 */
export interface Beside {
  label: string;
  says: NameLabel;
  cells: Cell[];
  /* Whether a head over it names the other of two people: "Taxpayer    Spouse". */
  isPair: boolean;
  /* "First name    Last name    Class": the head of a table, with no value in its row. */
  isHead: boolean;
}
export const IS_OTHER =
  /^(?:(?:your|joint|secondary|co-?) ?)?(?:spouse|husband|wife|partner|secondary|(?:joint|co-?|second(?:ary)?) ?(?:taxpayer|filer|owner|applicant|borrower|client)|(?:taxpayer|filer|person|client|owner) (?:2|b|two))(?: ?\(.*\))?:?$/i;
/* The label is all of its cell: "Your signature: [NAME-1]" has its value already. */
const NAMES_BESIDE = /^(?:[^:]*(?:name|signature)[^:]*|contacts?):?$/i;
/* How far under its head a table of two people has their names, in lines. */
const MOST_ROWS = 8;
/* And how many cells are read behind a label: a line may be nothing but labels. */
const MOST_CELLS = 20;
export function besideLabelsIn(rows: Cell[][]): Beside[] {
  let head = -Infinity;
  return rows.flatMap((cells, row) => {
    if (cells.some(({ text }) => IS_OTHER.test(text))) head = row;
    return cells.flatMap(({ text }, index) => {
      if (index === cells.length - 1 || !NAMES_BESIDE.test(text) || text.length > 60) return [];
      const says = nameLabel(labelFromPrint(text));
      if (!says) return [];
      return [
        {
          label: text,
          says,
          cells: cells.slice(index + 1, index + 1 + MOST_CELLS),
          isPair: row - head <= MOST_ROWS,
          isHead: index > 0 && NAMES_BESIDE.test(cells[index - 1].text),
        },
      ];
    });
  });
}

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
