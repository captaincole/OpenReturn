import {
  addressLines,
  type Beside,
  besideLabelsIn,
  IS_OTHER,
  type Labeled,
  labeledIn,
  LONGEST_ADDRESS,
  overAddressesIn,
} from "./columns";
import { bare, type Cell, rowsOf } from "./grid";
import { TOKEN_CHAR } from "./idText";
import { isPublicAt } from "./orgWords";
import {
  hasFormWord,
  isBusiness,
  isPerson,
  isSomeone,
  looksNamed,
  type Person,
  personAt,
} from "./people";
import { isState } from "./placeWords";
import { isGiven } from "./words";

/*
 * Names by the columns of a text (columns.ts): under "RECIPIENT'S name", in every row
 * of a table of dependents, and over an address.
 */

/* The person whose name is all of a cell, and none for the next label or a firm. */
function whole(src: string, cell: Cell, listed = false): Person | undefined {
  if (isBusiness(cell.text)) return undefined;
  const { lead, value } = bare(cell.text, listed);
  const person = personAt(src, cell.start + lead);
  const all = person.words.length > 0 && person.end >= cell.start + lead + value.length;
  return all && !hasFormWord(person) ? person : undefined;
}

/* An SSN, a date or a token in the same row, or "Spouse" before it: a table that lists people. */
const LISTED = new RegExp(`\\d{3}-\\d{2}-\\d{4}|\\d[-/]\\d{1,2}[-/]\\d|${TOKEN_CHAR}`);

const isHidden = ({ text }: Cell) => text.includes(TOKEN_CHAR);

/* The label over or before half of a name. */
const HALF = /\b(?:first|last) name\b/i;

function underLabel(src: string, { label, says, values }: Labeled): Person[] {
  const found: Person[] = [];
  const half = HALF.test(label);
  let isList = false;
  for (const { cell, row, isApart } of pastAddress(values())) {
    const listed = LISTED.test(row.map(({ text }) => text).join(" ")) || IS_OTHER.test(row[0].text);
    const person = whole(src, cell, listed);
    if (!person || (isApart && found.length > 0 && !listed && isState(cell.text))) break;
    /*
     * Two words with capitals under "RECIPIENT'S name" are one, whatever words they
     * are, and so is one word under "Last name" or "First name". Else it must look like a name.
     */
    const isWhole = person.words.length > 1 || half;
    /* "Rose" and right under it "Young", as in names.ts. */
    const isLast =
      !isApart && found.length === 1 && found[0].words.length + person.words.length === 2 && !half;
    const sure =
      says.who === "person" &&
      ((isWhole && (found.length === 0 || listed)) || isLast || (listed && isGivenAll(person)));
    const looks = says.who === "business" ? isPerson(person) : looksNamed(person);
    if (says.said ? !(looks || sure) : !listed) break;
    /* Under "Child" one row with a name for sure makes all of them a list of people. */
    isList ||= looks && (person.words.length > 1 || isGivenAll(person));
    found.push(person);
  }
  return says.said || isList ? found : [];
}
const isGivenAll = ({ words }: Person) => words.every(({ key }) => isGiven(key));

/* The cells after the address, where a form prints that first. */
function* pastAddress(values: ReturnType<Labeled["values"]>): typeof values {
  const read = [];
  for (let next = values.next(); !next.done; next = values.next()) {
    if (read.push(next.value) === LONGEST_ADDRESS) break;
  }
  yield* read.slice(addressLines(read.map(({ cell }) => cell.text)));
  yield* values;
}

function overAddress(src: string, cells: Cell[]): Person[] {
  const found: Person[] = [];
  for (const cell of cells) {
    const person = whole(src, cell);
    if (person && isSomeone(person)) found.push(person);
    else if (!isBusiness(cell.text)) break;
  }
  return found;
}

/* Nothing, a token or the next label. */
const isLabel = (next?: Cell) => !next || isHidden(next) || hasFormWord(personAt(next.text, 0));
/* Two cells of as many words, and after them nothing or the next label: no label and its value. */
function areTwo([one, other, next]: Cell[], half: boolean): boolean {
  const size = one.text.split(" ").length;
  const isSame = size === other.text.split(" ").length && (half || size > 1);
  return isSame && isLabel(next);
}

/*
 * Behind the name the next label may stand, "Employee name    Lee Okonedo    Location    Denver",
 * so each cell must look like a name by itself. Of two people the other one is a name too,
 * whatever its words: under a head for them, or alone with the first: "Name    Lee Okonedo
 * Per Oh", "Last name    Okonedo    Price".
 */
function besideLabel(src: string, { label, says, cells, isPair, isHead }: Beside): Person[] {
  const row: Person[] = [];
  let count = 0;
  for (const cell of cells) {
    /* "Supervisor    Lee Okonedo" is no name with a gap in it, as the first cell may be. */
    const text = count > 0 ? src.slice(0, cell.start + cell.text.length) : src;
    const person = isHidden(cell) ? undefined : whole(text, cell);
    if (!person && !isHidden(cell)) break;
    count += 1;
    /* "Employee name    Lee Okonedo    Location    Georgia": a first name too, but not there. */
    const isPlace = count > 2 && !isPair && isState(cell.text);
    if (person && !isPlace && !isPublicAt(src, person)) row.push(person);
  }
  if (isPair && says.who !== "business") return row;
  /* A label that says no more than "name" may stand before other things. */
  const isPerson = says.who === "person";
  /* "Last name    Brown    First name": the first cell is one whatever word it is, as after a colon. */
  const half = HALF.test(label);
  const own = half && !isHead && isLabel(cells[1]) ? row[0] : undefined;
  const isSure = isPerson
    ? !!own || row.some(looksNamed) || count > row.length
    : row.some(isSomeone);
  if (!says.said || !isSure) return row.filter(isSomeone);
  if (count === 2 && areTwo(cells, half)) return row;
  const isFirst = ({ words }: Person) => words[0].start < cells[0].start + cells[0].text.length;
  return row.filter(
    (person) =>
      person === own ||
      isSomeone(person) ||
      (looksNamed(person) && (person.words.length > 1 || (isPerson && isFirst(person)))),
  );
}

export const namesInColumns = (src: string, rows = rowsOf(src)): Person[] => [
  ...labeledIn(rows).flatMap((labeled) => underLabel(src, labeled)),
  ...overAddressesIn(rows).flatMap((cells) => overAddress(src, cells)),
  ...besideLabelsIn(rows).flatMap((beside) => besideLabel(src, beside)),
];
