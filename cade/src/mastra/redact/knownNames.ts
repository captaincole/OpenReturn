import type { KnownId, Span } from "./idKnown";
import type { Reading } from "./idText";
import {
  type Atom,
  atomsOf,
  fold,
  hasCapital,
  isAscii,
  isCaseless,
  isEveryday,
  isEverydayText,
  isGiven,
  isOwnWord,
  PARTICLES,
  PLACE_BEFORE,
  sameCase,
  slugOf,
  VERBS,
  WORD_START,
} from "./words";

/*
 * Names the filing already holds, found again wherever they stand: in any case,
 * with or without accents, in a slug ("dependents.theo-whitfield"), a file name
 * ("DanaWhitfield_W2.pdf") or an email's name.
 *
 * This sweep runs over every string of every request, Cade's own instructions
 * among them, and a name can be an ordinary word: Grant, Will, Page, May Long. So
 * how a name is swept depends on what else it can be:
 *
 * - no other word ("Whitfield"): everywhere;
 * - an everyday word that our own text does not use ("Hope", "Brown"): with a capital;
 * - a word of our own text ("Grant", "Page"), or one of one or two letters ("Ng",
 *   "Al"): only beside another known name ("Grant Whitfield", "LONG, MAY",
 *   "may-long"), or where a given name with a capital does what a person does
 *   ("Grant earned") or stands in the middle of a sentence ("and Grant have").
 *
 * What it leaves is found where a label, a field or a question says that a name
 * stands there (names.ts), whatever word it is.
 */

/* How freely a known name is swept: the three cases above, in order. */
type Weight = "free" | "capital" | "beside";
const weightOf = (key: string): Weight => {
  if (isCaseless(key)) return key.length > 1 ? "free" : "beside";
  if (isOwnWord(key)) return "beside";
  return isEveryday(key) ? "capital" : "free";
};

/*
 * A long name with one letter wrong, as a scan reads it or a person types it
 * ("Thorfield", "Whitfeild"), is still that name when it has a capital and is no
 * other word. Two words are that close when they are the same with a letter left out
 * of one or of both.
 */
const LEAST_CLOSE = 7;
const without = (key: string) =>
  key.length < LEAST_CLOSE ? [] : Array.from(key, (_, at) => key.slice(0, at) + key.slice(at + 1));
const isClose = ({ text, key }: Atom, { close }: Index) =>
  close.size > 0 &&
  key.length >= LEAST_CLOSE - 1 &&
  hasCapital(text) &&
  (close.has(key) || without(key).some((part) => close.has(part))) &&
  !isEverydayText(text);

const isNear = (left: string, right: string) => {
  const parts = new Set([left, ...without(left)]);
  return left !== right && [right, ...without(right)].some((part) => parts.has(part));
};
/*
 * Which of the names on one scanned page were not read as they stand there: one with
 * a digit in it ("HALV0RSEN"), and one that is another name with a letter wrong,
 * unless it is the one that stands there more often.
 */
export function misreadNames(names: string[]): Set<string> {
  const count = (key: string) => names.filter((name) => fold(name) === key).length;
  const keys = new Set(names.map(fold));
  const isWrong = (name: string) => {
    const key = fold(name);
    const near = [...keys].filter((other) => isNear(key, other));
    return /\d/.test(name) || near.some((other) => count(other) >= count(key));
  };
  return new Set(names.filter(isWrong));
}

interface Index {
  count: number;
  /* The names nobody could take for another word, each with one letter left out. */
  close: Set<string>;
  /* By the name's letters. `spaced`: the name itself has a space ("de la Cruz"). */
  names: Map<string, { weight: Weight; spaced: boolean }>;
  /* The first two letters of each, to pass over other words quickly. */
  heads: Set<string>;
}

function add(index: Index, value: string): void {
  const put = (text: string, weight?: Weight) => {
    const key = fold(text);
    if (!key || (index.names.has(key) && weight)) return;
    const entry = { weight: weight ?? weightOf(key), spaced: / /.test(text) };
    index.names.set(key, entry);
    index.heads.add(key.slice(0, 2));
    if (entry.weight === "free") for (const part of [key, ...without(key)]) index.close.add(part);
  };
  put(value);
  /* "Halvorsen" for "Halvorsen-Ng", "Cruz" for "de la Cruz". */
  const parts = value.split(/[- ]+/);
  if (parts.length > 1)
    for (const part of parts) if (fold(part).length > 2 && !isParticle(part)) put(part);
  if (!isAscii(value)) put(slugOf(value), "beside");
}

const PARTICLE = new RegExp(`^(?:${PARTICLES}|la|las|los|der|den)$`, "i");
const isParticle = (word: string) => PARTICLE.test(word);

const INDEXES = new WeakMap<ReadonlyArray<KnownId>, Index>();
function indexOf(known: ReadonlyArray<KnownId>): Index {
  let index = INDEXES.get(known);
  if (!index)
    INDEXES.set(
      known,
      (index = { count: 0, close: new Set(), names: new Map(), heads: new Set() }),
    );
  /* A vault's list only grows. */
  for (; index.count < known.length; index.count += 1) {
    if (known[index.count].kind === "NAME") add(index, known[index.count].value);
  }
  return index;
}

/* A place where a known name's letters stand. */
interface Place extends Span {
  text: string;
  key: string;
  weight: Weight;
  sure: boolean;
}

/* What may stand between the parts of one name, a line break after its hyphen included. */
const INSIDE = /^(?:|[-'\u2019](?:\n *)?)$/;
const MOST_PARTS = 4;

/* The longest known name that starts at the atom `first`: which atom ends it, and how it is swept. */
interface Match {
  last: number;
  key: string;
  weight: Weight;
}
function matchAt(src: string, atoms: Atom[], first: number, index: Index): Match | undefined {
  const { names, heads } = index;
  if (!heads.has(atoms[first].key.slice(0, 2)) && atoms[first].key.length > 1) return undefined;
  let key = "";
  let spaced = false;
  let found: Match | undefined;
  for (let last = first; last < atoms.length && last - first < MOST_PARTS; last += 1) {
    const gap = last > first ? src.slice(atoms[last - 1].end, atoms[last].start) : "";
    if (/^\.? $/.test(gap)) spaced = true;
    else if (!INSIDE.test(gap)) break;
    key += atoms[last].key;
    const name = names.get(key);
    if (name && (name.spaced || !spaced)) found = { last, key, weight: name.weight };
  }
  return found;
}

function placesOf(src: string, atoms: Atom[], index: Index): Place[] {
  const places: Place[] = [];
  for (let first = 0; first < atoms.length; first += 1) {
    const close = (): Match | undefined =>
      isClose(atoms[first], index)
        ? { last: first, key: atoms[first].key, weight: "free" }
        : undefined;
    const found = matchAt(src, atoms, first, index) ?? close();
    if (!found) continue;
    const { start } = atoms[first];
    const { end } = atoms[found.last];
    const text = src.slice(start, end);
    const weight = PLACE_BEFORE.test(src.slice(Math.max(0, start - 8), start))
      ? "beside"
      : found.weight;
    const sure = weight === "free" || (weight === "capital" && hasCapital(text));
    places.push({ start, end, kind: "NAME", text, key: found.key, weight, sure });
    first = found.last;
  }
  return places;
}

/* Between two names: a space, a comma ("LONG, MAY"), an initial, or what joins the parts of a slug. */
const SLUG_JOINT = /^-$/;
const FILE_JOINT = /^[_.]$/;
const BESIDE = /^(?: |\n *|,[ \n]?| \p{Lu}\.? |, ?\p{Lu}\.? )$/u;
const AND = /^ ?(?:&|and|or|\/) ?$/;
const MONTHS = new Set(["january", "april", "may", "june", "august"]);

/* Whether a name that is also a word stands as a name next to one that is sure, or next to another such. */
function goesWith(src: string, left: Place, right: Place, other: Place, own: Place): boolean {
  const gap = src.slice(left.end, right.start);
  if (gap.length > 6) return false;
  if (SLUG_JOINT.test(gap)) return true;
  const capital = hasCapital(own.text);
  if (FILE_JOINT.test(gap)) return other.sure || (capital && hasCapital(other.text));
  /* "Whitfield, Page 3", "Dana, May 15". */
  const numbered = own === right && /^ \d/.test(src.slice(own.end, own.end + 2));
  if (numbered && gap !== " ") return false;
  if (!BESIDE.test(gap)) return AND.test(gap) && capital && other.sure;
  /* Both in one case: "Will Price" and "PRICE, WILL", not "Roth IRA". */
  if (!other.sure) return capital && hasCapital(other.text) && sameCase(own.text, other.text);
  if (VERBS.has(own.key) && own === left) return capital && !isGiven(other.key);
  return capital || (!VERBS.has(own.key) && !hasCapital(other.text));
}

/* "Grant's W-2", "May works", "Grant and I": only a person does that, also where a sentence begins. */
const PERSON_DOES =
  /^(?:['\u2019]s [\p{L}\d]| (?:has|had|works|worked|earns|earned|gets|got|makes|made|lives|lived|pays|paid|receives|received|turns|turned|does|doesn|did|didn|goes|went|started|retired|moved)(?!\p{L})| (?:is|was) (?:\d|my|our|also|married|single|disabled|self|turning)| (?:and|&) (?:I|me)(?!\p{L}))/u;
const isSubject = (src: string, { end, text, key }: Place) =>
  isGiven(key) && /^\p{Lu}\p{Ll}+$/u.test(text) && PERSON_DOES.test(src.slice(end, end + 14));

/* "and Grant have", "Grace's": a given name with a capital, where a sentence is under way. */
const ARTICLE = /(?:^|[^\p{L}])(?:the|an?|this|that|each|every|any|another|per|your|no)$/iu;
function inSentence(src: string, { start, end, text, key }: Place): boolean {
  if (!isGiven(key) || !/^\p{Lu}\p{Ll}+$/u.test(text) || MONTHS.has(key)) return false;
  const before = src.slice(Math.max(0, start - 12), start);
  if (!/[\p{Ll},;] $/u.test(before) || PLACE_BEFORE.test(before)) return false;
  if (ARTICLE.test(before.trimEnd())) return false;
  return /^(?:['\u2019]s\b|[ ]\p{Ll}|[.,;!?)](?!\p{L})|$)/u.test(src.slice(end, end + 3));
}

function settle(src: string, places: Place[]): Place[] {
  for (const place of places) place.sure ||= isSubject(src, place) || inSentence(src, place);
  const pass = (own: Place, left: Place, right: Place) => {
    if (own.sure || !goesWith(src, left, right, own === left ? right : left, own)) return;
    own.sure = true;
  };
  /* Two words that make a name only together: neither is sure before the other. */
  for (let index = 1; index < places.length; index += 1) {
    const [left, right] = [places[index - 1], places[index]];
    const both = goesWith(src, left, right, right, left) && goesWith(src, left, right, left, right);
    if (both && !left.sure && !right.sure) left.sure = right.sure = true;
  }
  for (let index = 1; index < places.length; index += 1)
    pass(places[index], places[index - 1], places[index]);
  for (let index = places.length - 1; index > 0; index -= 1)
    pass(places[index - 1], places[index - 1], places[index]);
  return places.filter((place) => place.sure);
}

/*
 * A name nobody has seen, next to names that are known: the middle name in "Dana
 * Rosario Whitfield", and a given name before a known last name: a common one, or a
 * word nobody uses for anything else ("Theo Whitfield", "Imke Whitfield").
 */
const MIDDLE = /^ (\p{Lu}[\p{L}\p{M}]+(?:[-'\u2019]\p{L}+)*) $/u;
const GIVEN_BEFORE = new RegExp(`${WORD_START}(\\p{Lu}[\\p{L}\\p{M}]+)(?: \\p{Lu}\\.?)? $`, "u");
const GIVEN_AFTER = /^, ?(\p{Lu}[\p{L}\p{M}]+)(?![\p{L}\p{M}\d'\u2019-])/u;
function newBeside(src: string, from: number, sure: Place[]): Span[] {
  const found: Span[] = [];
  const add = (start: number, text: string) =>
    found.push({ start, end: start + text.length, kind: "NAME" });
  const isName = (text: string) => isGiven(fold(text)) || !isEveryday(fold(text));
  /* A first name beside a last one: a common one, or a word nobody uses for anything else. */
  const isFirst = (text: string, last: Place) =>
    isGiven(fold(text)) || (!isEveryday(fold(text)) && sameCase(text, last.text));
  sure.forEach((place, index) => {
    const last = sure[index - 1];
    const gap = last ? src.slice(last.end, place.start) : "";
    const middle = MIDDLE.exec(gap);
    if (middle && isName(middle[1])) add(last.end + 1, middle[1]);
    if (isGiven(place.key) || place.weight === "beside" || !hasCapital(place.text)) return;
    const head = src.slice(Math.max(from, last?.end ?? 0, place.start - 24), place.start);
    const given = GIVEN_BEFORE.exec(head);
    const isAfterFirst = given && isFirst(given[1], place) && !VERBS.has(fold(given[1]));
    if (isAfterFirst) add(place.start - given[0].length, given[1]);
    /* "Whitfield, Imke", and not the town in "Dana Whitfield, Boise". */
    const after = GIVEN_AFTER.exec(src.slice(place.end, place.end + 24));
    if (!after || MONTHS.has(fold(after[1]))) return;
    const isTurned = !isAfterFirst && !(last && /^(?: \p{Lu}\.?)? $/u.test(gap));
    if (isGiven(fold(after[1])) || (isTurned && isFirst(after[1], place)))
      add(place.end + after[0].length - after[1].length, after[1]);
  });
  return found;
}

export function knownNames(reading: Reading, known: ReadonlyArray<KnownId>): Span[] {
  const index = indexOf(known);
  if (index.names.size === 0) return [];
  const { src, from } = reading;
  const sure = settle(src, placesOf(src, atomsOf(reading), index));
  return [
    ...sure.map(({ start, end, kind }) => ({ start, end, kind })),
    ...newBeside(src, from, sure),
  ];
}
