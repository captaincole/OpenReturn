import { type Cell, type Labeled, labeledIn, overAddressesIn, type Rows, rowsOf } from "./columns";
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
  for (const { cell, row } of values) {
    const person = whole(src, cell);
    if (!person) break;
    /*
     * Two words with capitals under "RECIPIENT'S name" are one, whatever words they
     * are, and so is one word under "Last name" or "First name". Else it must look like a name.
     */
    const { words } = person;
    const first = found.length === 0;
    const listed = !first && LISTED.test(row.map(({ text }) => text).join(" "));
    const sure =
      says.who === "person" &&
      (words.length > 1 || half || (listed && words.every(({ key }) => isGiven(key))));
    const named = says.who === "business" ? isPerson(person) : looksNamed(person);
    if (!(named || (sure && (first || listed)))) break;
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
