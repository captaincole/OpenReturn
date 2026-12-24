import { indexer, type KnownId, type Span } from "./idKnown";
import { type Reading, TOKEN_CHAR } from "./idText";
import { COMPANY_AFTER } from "./orgEndings";
import { isUnit } from "./placeForms";
import { isRulesPlace, saidBy } from "./placeLabels";
import {
  ALSO_WORDS,
  cityKey,
  isState,
  isStreet,
  spellingsOf,
  streetKey,
  streetName,
} from "./placeWords";

/*
 * Addresses the filing already holds, found again however they are written: in
 * capitals, with "St" for "Street", across a line break, as the slug a tool makes of
 * one for a fact key ("rental.418-camino-del-monte-sol").
 *
 * - A street is swept everywhere, and so is its name without the number ("the
 *   Stuart Street rental"). A unit is not: "Suite 400" stands in many addresses.
 * - A city is swept only before a state or a ZIP code. It may be an ordinary word
 *   (Mobile, Orange), and a city alone names nobody.
 * - A ZIP code is swept only after a city on file: five digits are an amount.
 */

interface Entry {
  kind: "ADDR" | "CITY";
  /* The place in one spelling, and how many words it has. */
  key: string;
  words: number;
}
interface Index {
  /* By the first word, in every way it may be written, in small letters. */
  entries: Map<string, Entry[]>;
  zips: Set<string>;
  /* Every street and city on file, for a field that holds one and nothing else. */
  whole: Map<string, Entry["kind"]>;
  pattern?: RegExp;
}

const WORD = String.raw`[\p{L}\d]+(?:['\u2019]\p{L}+)*`;
/* Between two words of a place: a space, a comma or a slug's dash, or the end of a line, with an empty line after it at most. */
const NEXT = new RegExp(
  String.raw`(?:[^\p{L}\d\n${TOKEN_CHAR}]{1,3}|[ \t]*\n(?:[ \t]*\n)?[ \t]*)${WORD}`,
  "uy",
);
const COMPANY_NEXT = new RegExp(String.raw`^ (?:\p{L}+ )?(?:${COMPANY_AFTER})(?!\p{L})`, "iu");

function addEntry(index: Index, kind: Entry["kind"], text: string, key: string): void {
  const first = new RegExp(WORD, "u").exec(text)?.[0];
  if (!first) return;
  const entry = { kind, key, words: text.match(new RegExp(WORD, "gu"))!.length };
  for (const each of spellingsOf(first)) {
    index.entries.set(each, [...(index.entries.get(each) ?? []), entry]);
  }
  index.pattern = undefined;
}

function add(index: Index, { kind, value }: KnownId): void {
  if (kind === "ZIP") index.zips.add(value);
  if (kind === "CITY") addEntry(index, kind, value, cityKey(value));
  if (kind === "CITY" || kind === "ADDR") index.whole.set(streetKey(value), kind);
  /* A unit, or a name with no number and no street word, stands in too many texts. */
  if (kind !== "ADDR" || isUnit(value) || !isStreet(value)) return;
  addEntry(index, kind, value, streetKey(value));
  /* A slug parts "O'Neill" in two. */
  const parted = value.replace(/['\u2019]/g, " ");
  if (parted !== value) addEntry(index, kind, parted, streetKey(parted));
  const name = streetName(value);
  if (name) addEntry(index, kind, name, name);
}

const indexOf = indexer<Index>(
  () => ({ entries: new Map(), zips: new Set(), whole: new Map() }),
  add,
);
/* What starts a place on file, the longest first. Made again when one was added. */
function patternOf(index: Index): RegExp | undefined {
  if (!index.pattern && index.entries.size > 0) {
    const firsts = [...index.entries.keys()].sort((left, right) => right.length - left.length);
    index.pattern = new RegExp(`(?<![\\p{L}\\d])(?:${firsts.join("|")})(?![\\p{L}\\d])`, "giu");
  }
  return index.pattern;
}

/* Where the place of `words` words that starts with the one that ends at `end` ends, or -1. */
function endOf(src: string, end: number, words: number): number {
  let at = end;
  for (let count = 1; count < words; count += 1) {
    NEXT.lastIndex = at;
    const next = NEXT.exec(src);
    if (!next) return -1;
    at += next[0].length;
  }
  return at;
}

/* A state after a city: "Mobile, AL", "mobile al 36602", but not "Mobile or". */
const AFTER = /^(?:, ?| |\. )([A-Za-z][A-Za-z.]*(?: [A-Za-z]+){0,2})/;
function beforeState(rest: string): boolean {
  const words = AFTER.exec(rest)?.[1].split(" ") ?? [];
  return [3, 2, 1].some((count) => {
    const state = words.slice(0, count).join(" ");
    if (words.length < count || !isState(state)) return false;
    if (state.length > 2) return true;
    return /^[A-Z.]+$/.test(state) || !ALSO_WORDS.has(state.toUpperCase());
  });
}

export function knownPlaces(
  { src, from }: Reading,
  known: ReadonlyArray<KnownId>,
  context = "",
): Span[] {
  const index = indexOf(known);
  const text = src.slice(from).trim();
  const kind = saidBy(context) && text.length > 3 && index.whole.get(streetKey(text));
  if (kind) {
    const start = src.indexOf(text, from);
    return [{ kind, start, end: start + text.length }];
  }
  const pattern = patternOf(index);
  if (!pattern) return [];
  const found: Span[] = [];
  let past = from;
  for (const match of src.matchAll(pattern)) {
    const start = match.index;
    if (start < past) continue;
    for (const { kind, key, words } of index.entries.get(match[0].toLowerCase()) ?? []) {
      const last = endOf(src, start + match[0].length, words);
      if (last < 0) continue;
      const isPlace = (text: string) => (kind === "CITY" ? cityKey(text) : streetKey(text)) === key;
      const text = src.slice(start, last);
      /* "2847 Stuart Street's roof". */
      const own = isPlace(text) ? text : text.replace(/['\u2019]s$/i, "");
      if (!isPlace(own)) continue;
      const end = start + own.length;
      const rest = src.slice(end, end + 40);
      const zip = /^,? (\d{5}(?:-\d{4})?)(?!\d|[.,]\d)/.exec(rest);
      if (kind === "CITY" && (isRulesPlace(context) || !(zip || beforeState(rest)))) continue;
      /* "Main Street Capital" is a company; with its number it is the street. */
      if (kind === "ADDR" && !/^\d/.test(key) && COMPANY_NEXT.test(rest)) continue;
      found.push({ kind, start, end });
      if (kind === "CITY" && zip && index.zips.has(zip[1])) {
        const at = end + zip[0].length;
        found.push({ kind: "ZIP", start: at - zip[1].length, end: at });
      }
      past = end;
      break;
    }
  }
  return found;
}
