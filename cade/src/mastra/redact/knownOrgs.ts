import type { KnownId, Span } from "./idKnown";
import type { Reading } from "./idText";
import { ENDING_AFTER, ENDING_WORDS, hasEnding } from "./orgWords";
import { isWrap } from "./people";
import {
  type Atom,
  fold,
  hasCapital,
  isEveryday,
  isGiven,
  isOwnWord,
  isPlaceNext,
  runsOf,
} from "./words";

/*
 * The names of employers and payers that the filing holds, found again: in any case,
 * with or without "Inc.", in a slug ("account.first-street-bank.interest"), and a
 * long name by its first word when that is a word of nobody else ("Pinnacle").
 *
 * Such a name can be ordinary words: Best Buy, Self Storage LLC, Target. Then it
 * counts only with a capital on every word or as a slug, and one word alone ("Target")
 * only with its ending. Elsewhere it is found by what stands around it (orgs.ts).
 */

/* The words a name is known by: no "The", no "and", no ending. "Acme, Inc." is Acme. */
const JOINS = new Set(["and", "of", "the", "for"]);
const WORD = /[\p{L}\p{M}]+(?:['\u2019](?=\p{L})\p{L}+)*/gu;
function wordsOf(name: string): string[] {
  const words = (name.match(WORD) ?? []).map(fold).filter((word) => word && !JOINS.has(word));
  /* "N.A." is two letters, "Credit Union" two words. */
  const isEnd = (word: string) => ENDING_WORDS.has(word) || word.length === 1 || word === "union";
  while (words.length > 1 && isEnd(words.at(-1)!)) {
    if (words.pop() === "union" && words.length > 1 && words.at(-1) === "credit") words.pop();
  }
  return words;
}
/* "Acme, Inc.", "ACME INC" and "acme-inc" are one company. */
export const sameOrg = (left: string, right: string) => {
  const key = wordsOf(left).join(" ");
  return key !== "" && key === wordsOf(right).join(" ");
};

/* free: as it stands. capital: every word with one, or a slug. ending: only with "Inc." after it. */
type Weight = "free" | "capital" | "ending";
interface Name {
  words: string[];
  weight: Weight;
  /* The number a name begins with, which is no word: "1st Source Bank", "5 Star Cleaning". */
  digits?: string;
}
function namesOf(value: string): Name[] {
  const digits = /^\s*(\d+)/.exec(value)?.[1];
  return byWords(value).map((name) => ({ ...name, digits }));
}
function byWords(value: string): Name[] {
  const words = wordsOf(value);
  if (words.length === 0) return [];
  const [first] = words;
  if (words.length === 1) {
    if (isOwnWord(first)) return [{ words, weight: "ending" }];
    return [{ words, weight: isEveryday(first) || isGiven(first) ? "capital" : "free" }];
  }
  const weight = words.every(isEveryday) ? "capital" : "free";
  const alone = first.length > 4 && !isEveryday(first) && !isGiven(first);
  return [{ words, weight }, ...(alone ? [{ words: [first], weight: "capital" as const }] : [])];
}

interface Index {
  count: number;
  /* By their first word, the longest first. */
  names: Map<string, Name[]>;
}
const INDEXES = new WeakMap<ReadonlyArray<KnownId>, Index>();
function indexOf(known: ReadonlyArray<KnownId>): Index {
  let index = INDEXES.get(known);
  if (!index) INDEXES.set(known, (index = { count: 0, names: new Map() }));
  /* A vault's list only grows. */
  for (; index.count < known.length; index.count += 1) {
    const { kind, value } = known[index.count];
    if (kind !== "ORG") continue;
    for (const name of namesOf(value)) {
      const list = [...(index.names.get(name.words[0]) ?? []), name];
      index.names.set(
        name.words[0],
        list.sort((left, right) => right.words.length - left.words.length),
      );
    }
  }
  return index;
}

/* What may stand between two words of a name. */
const GAP = /^(?:[ ,.'\u2019&-]|\n *){1,4}$/;
/* The atoms from `first` on that are the words of a name, "and" and the like passed over. */
function atomsAt(src: string, atoms: Atom[], first: number, words: string[]): Atom[] | undefined {
  const found: Atom[] = [];
  let next = first;
  while (found.length < words.length) {
    const atom = atoms[next];
    const last = atoms[next - 1];
    if (!atom || (found.length > 0 && !GAP.test(src.slice(last.end, atom.start)))) return undefined;
    if (atom.key === words[found.length]) found.push(atom);
    else if (found.length === 0 || !JOINS.has(atom.key)) return undefined;
    next += 1;
  }
  return found;
}

/* How much of an ending follows a name, also where prose breaks the line before it. */
function endingAt(src: string, at: number): number {
  const gap = /^\n */.exec(src.slice(at, at + 60))?.[0].length ?? 0;
  if (gap > 0 && !isWrap(src, at)) return 0;
  const from = gap > 0 ? ` ${src.slice(at + gap, at + gap + 60)}` : src.slice(at, at + 60);
  const length = ENDING_AFTER.exec(from)?.[0].length ?? 0;
  return length && gap ? length - 1 + gap : length;
}

/* A name in small letters is a slug where it is part of a key, a path or a file's name. */
function isSlug(src: string, start: number, end: number): boolean {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)+$/.test(src.slice(start, end))) return false;
  const before = src.slice(Math.max(0, start - 1), start);
  return /^$|[._/"'`:-]/.test(before) || /^[._/-]\w/.test(src.slice(end, end + 2));
}

export function knownOrgs(reading: Reading, known: ReadonlyArray<KnownId>): Span[] {
  const { names } = indexOf(known);
  if (names.size === 0) return [];
  const { src } = reading;
  const atoms = runsOf(reading);
  const found: Span[] = [];
  let done = 0;
  for (const [first, atom] of atoms.entries()) {
    if (atom.start < done) continue;
    for (const { words, weight, digits } of names.get(atom.key) ?? []) {
      const parts = atomsAt(src, atoms, first, words);
      if (!parts) continue;
      const before = digits && new RegExp(`(?<!\\d)${digits}[ -]?$`).exec(src.slice(0, atom.start));
      const start = atom.start - (before ? before[0].length : 0);
      const { end: last } = parts.at(-1)!;
      const ending = endingAt(src, last);
      const end = last + ending;
      const capitals = parts.every(({ text }) => hasCapital(text));
      const sure =
        weight === "free" ||
        (ending > 0 && capitals && hasEnding(src.slice(start, end))) ||
        (weight === "capital" &&
          !(parts.length === 1 && isPlaceNext(src, last)) &&
          !src.slice(start, last).includes(",") &&
          (capitals || isSlug(src, start, last)));
      if (!sure) continue;
      found.push({ start, end, kind: "ORG" });
      done = end;
      break;
    }
  }
  return found;
}
