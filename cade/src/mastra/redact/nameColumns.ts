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
import {
  hasFormWord,
  isBusiness,
  isPerson,
  isSomeone,
  looksNamed,
  type Person,
  personAt,
} from "./people";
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

function underLabel(src: string, { label, says, values }: Labeled): Person[] {
  const found: Person[] = [];
  const half = /\b(?:first|last) name\b/i.test(label);
  let isList = false;
  for (const { cell, row } of pastAddress(values())) {
    const listed = LISTED.test(row.map(({ text }) => text).join(" ")) || IS_OTHER.test(row[0].text);
    const person = whole(src, cell, listed);
    if (!person) break;
    /*
     * Two words with capitals under "RECIPIENT'S name" are one, whatever words they
     * are, and so is one word under "Last name" or "First name". Else it must look like a name.
     */
    const isWhole = person.words.length > 1 || half;
    /* "Rose" and under it "Young", as in names.ts. */
    const isLast = found.length === 1 && found[0].words.length + person.words.length === 2 && !half;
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

/*
 * In a row of names with one for sure the others are too, whatever they are: "Name    Lee
 * Okonedo    Per Oh", "Last name    Okonedo    Price". A label that says no more than "name"
 * may stand before other things, so there one word is none.
 */
function besideLabel(src: string, { says, cells, isPair }: Beside): Person[] {
  const isHidden = ({ text }: Cell) => text.includes(TOKEN_CHAR);
  const row: Person[] = [];
  for (const cell of cells) {
    if (isHidden(cell)) continue;
    const person = whole(src, cell);
    if (!person) break;
    row.push(person);
  }
  const isPeople =
    says.said && says.who === "person" && (row.some(looksNamed) || cells.some(isHidden));
  if (isPeople || (isPair && says.who !== "business")) return row;
  const isRow = says.said && row.some(isSomeone);
  return row.filter((person) => isSomeone(person) || (isRow && person.words.length > 1));
}

export const namesInColumns = (src: string, rows = rowsOf(src)): Person[] => [
  ...labeledIn(rows).flatMap((labeled) => underLabel(src, labeled)),
  ...overAddressesIn(rows).flatMap((cells) => overAddress(src, cells)),
  ...besideLabelsIn(rows).flatMap((beside) => besideLabel(src, beside)),
];
