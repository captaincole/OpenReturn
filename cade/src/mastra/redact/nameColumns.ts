import {
  addressLines,
  type Cell,
  type Labeled,
  labeledIn,
  overAddressesIn,
  type Rows,
  rowsOf,
} from "./columns";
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
function whole(src: string, cell: Cell): Person | undefined {
  if (isBusiness(cell.text)) return undefined;
  const person = personAt(src, cell.start);
  const all = person.words.length > 0 && person.end >= cell.start + cell.text.length;
  return all && !hasFormWord(person) ? person : undefined;
}

/* An SSN, a date or a token in the same row: a table that lists people. */
const LISTED = new RegExp(`\\d{3}-\\d{2}-\\d{4}|\\d[-/]\\d{1,2}[-/]\\d|${TOKEN_CHAR}`);

function underLabel(src: string, { label, says, values }: Labeled): Person[] {
  const found: Person[] = [];
  const half = /\b(?:first|last) name\b/i.test(label);
  const address = addressLines(values.map(({ cell }) => cell.text));
  const rows = values.slice(address).map(({ cell, row }) => ({
    person: whole(src, cell),
    listed: LISTED.test(row.map(({ text }) => text).join(" ")),
  }));
  const isGivenAll = ({ words }: Person) => words.every(({ key }) => isGiven(key));
  /* Under "Child" one row with a name for sure makes all of them a list of people. */
  const isList = rows.some(
    ({ person, listed }) =>
      person && listed && looksNamed(person) && (person.words.length > 1 || isGivenAll(person)),
  );
  for (const [index, { person, listed }] of rows.entries()) {
    if (!person) break;
    /*
     * Two words with capitals under "RECIPIENT'S name" are one, whatever words they
     * are, and so is one word under "Last name" or "First name". Else it must look like a name.
     */
    const isWhole = person.words.length > 1 || half;
    /* "Rose" and under it "Young", as in names.ts. */
    const isLast = found.length === 1 && found[0].words.length + person.words.length === 2 && !half;
    const first = index + address === 0;
    const sure =
      says.who === "person" &&
      ((isWhole && (first || listed)) || isLast || (listed && isGivenAll(person)));
    const looks = says.who === "business" ? isPerson(person) : looksNamed(person);
    if (says.said ? !(looks || sure) : !(isList && listed)) break;
    found.push(person);
  }
  return found;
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

export const namesInColumns = (src: string, rows: Rows = rowsOf(src)): Person[] => [
  ...labeledIn(rows).flatMap((labeled) => underLabel(src, labeled)),
  ...overAddressesIn(rows).flatMap((cells) => overAddress(src, cells)),
];
