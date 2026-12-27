import type { Found } from "./idFields";
import { FORM_WORDS } from "./nameLabels";
import { isPublicAt } from "./orgWords";
import { hasFormWord, isBusiness, looksNamed, type Person, personAt, type Piece } from "./people";
import {
  fold,
  isEveryday,
  isEverydayText,
  isGiven,
  isPlaceNext,
  PLACE_BEFORE,
  sameCase,
  VERBS,
  WORD_START,
} from "./words";

/*
 * Names that no label and no question gives away, by their own form:
 *
 * - after a title: "Mr. and Mrs. Whitfield";
 * - a common given name with a capital that is no other word, and the words that
 *   go with it: "Dana's W-2", "WHITFIELD, DANA R", "Theo and Mia". Our own text has
 *   almost none, so a capital is enough;
 * - a given name that is also a word, next to a last name that is none: "Mark
 *   Whitfield". "Mark" alone says nothing;
 * - two words around an initial: "Okonedo K. Adeyemi".
 */

type Span = Pick<Found, "start" | "end">;
const spansOf = ({ words }: Person): Span[] => words.map(({ start, end }) => ({ start, end }));
const named = (src: string, start: number, person: Person) =>
  looksNamed(person) && !isBusiness(src.slice(start, person.end));

/* "Dr." after a word with a capital is a street: "12 Elm Dr. Reno". */
const TITLED =
  /(?<![\p{L}\p{M}\d])(?:(?:Mrs?|Ms|Miss|Mx|Messrs|MRS?|MS)\b\.?|(?<!\p{Lu}[\p{L}'\u2019]* )Dr\.) (?=\p{L})/gu;
/* "mrs. adeyemi called", all small: the word after it, whatever it is. */
const TITLED_SMALL = /(?<![\p{L}\p{M}\d])(?:mrs?\.?|ms\.) (?=\p{Ll}{2})/giu;
const afterTitles = (src: string): Span[] => [
  ...[...src.matchAll(TITLED)].flatMap(({ index }) => {
    const person = personAt(src, index);
    return hasFormWord(person) ? [] : spansOf(person);
  }),
  ...[...src.matchAll(TITLED_SMALL)].flatMap(({ index }) => {
    const person = personAt(src, index, { small: true });
    return spansOf({ ...person, words: person.words.slice(0, 1) });
  }),
];

/* Firms that are called after a person. Their name says nothing of the taxpayer's. */
const FIRMS =
  /(?<!\p{L})(?:charles schwab|morgan stanley|j\.? ?p\.? ?morgan|edward jones|john hancock|raymond james|marcus by|grant thornton|jackson hewitt|stanley black|morgan chase)(?!\p{L})/giu;
/* Given names that are places as often: "moved from Austin". */
const TOWNS = new Set(
  `adelaide alexandria aurora austin bethany beverly brandon brooklyn cary chandler charlotte
  chester clayton clinton dallas eugene everett florence franklin geneva helena irving jackson
  kent lawrence lincoln logan madison marion marshall odessa orlando preston ramona savannah
  sienna sierra sydney trenton troy tyler vernon victoria warren wilson`.split(/\s+/),
);
const PREPOSITION = /(?<!\p{L})(?:in|from|to|near|at|of|around|outside|between) $/iu;

/* A last name that stands before the given name: "WHITFIELD, DANA R", "Nguyen Anh". */
const BEFORE = new RegExp(`${WORD_START}(\\p{Lu}[\\p{L}\\p{M}]+(?:['\u2019-]\\p{L}+)*),? $`, "u");
function lastBefore(src: string, start: number, given: string): Span[] {
  const before = BEFORE.exec(src.slice(Math.max(0, start - 40), start));
  if (!before || isEverydayText(before[1]) || isGiven(fold(before[1]))) return [];
  if (!sameCase(before[1], given)) return [];
  const from = start - before[0].length;
  return [{ start: from, end: from + before[1].length }];
}

/*
 * The words of a person up to the first that is a form's ("Dana Whitfield Schedule
 * C") or a firm's: "Dana Whitfield Consulting LLC" holds a name, "Sierra Savings
 * Bank" none. A firm is called so by the words with capitals that go on from the name:
 * "Linda Brown is our bank manager" speaks of a person.
 */
const CAPITALS_AFTER = /^(?: (?:(?:&|and|of) )?\p{Lu}[\p{L}&'\u2019-]*)*/u;
function ownWords(src: string, { words, end }: Person): Piece[] {
  const after = CAPITALS_AFTER.exec(src.slice(end, end + 24))![0];
  const firm = isBusiness(src.slice(words[0].start, end) + after);
  const stops = ({ key, text }: Piece) => FORM_WORDS.has(key) || (firm && isEverydayText(text));
  const cut = words.findIndex((word, index) => index > 0 && stops(word));
  const own = cut < 0 ? words : words.slice(0, cut);
  return firm && own.length < 2 ? [] : own;
}

/*
 * A given name that is also a word is one before a last name that is none: "Mark
 * Whitfield", and not "Will Dana file?", "Grant Page" or "Powder River Ethanol Plant".
 */
const MORE_BEFORE = /\p{Lu}[\p{L}\p{M}]+ $/u;
const MORE_AFTER = /^ \p{Lu}[\p{L}\p{M}]/u;
const goesOn = (src: string, [, second]: Piece[]) =>
  MORE_AFTER.test(src.slice(second.end, second.end + 3));
function isSurnamed(src: string, words: Piece[]): boolean {
  const [first, second] = words;
  if (!second || VERBS.has(first.key) || isGiven(second.key)) return false;
  if (isEverydayText(second.text) || !sameCase(first.text, second.text)) return false;
  const more = MORE_BEFORE.test(src.slice(Math.max(0, first.start - 24), first.start));
  return !more && !goesOn(src, words);
}

const WORD = new RegExp(`${WORD_START}\\p{Lu}[\\p{L}\\p{M}]+`, "gu");
function byGiven(src: string): Span[] {
  const found: Span[] = [];
  const firms = [...src.matchAll(FIRMS)].map(({ index, 0: firm }) => [index, index + firm.length]);
  let done = 0;
  for (const { index, 0: word } of src.matchAll(WORD)) {
    if (index < done || firms.some(([start, end]) => index >= start && index < end)) continue;
    const key = fold(word);
    if (!isGiven(key)) continue;
    const before = src.slice(Math.max(0, index - 14), index);
    if (PLACE_BEFORE.test(before) || (TOWNS.has(key) && PREPOSITION.test(before))) continue;
    const person = personAt(src, index);
    if (person.words[0]?.start !== index || isPublicAt(src, person)) continue;
    const words = ownWords(src, person);
    const [first, second] = words;
    if (!first || words.some(({ end }) => isPlaceNext(src, end))) continue;
    if (isEveryday(key) && !isSurnamed(src, words)) continue;
    /* "Austin," alone in the box for a city. */
    if (TOWNS.has(key) && !second && /^,?(?: {2}|\t|\n|$)/.test(src.slice(first.end))) continue;
    /* "Sierra Bouldering Park" */
    if (TOWNS.has(key) && second && goesOn(src, words)) continue;
    done = words.at(-1)!.end;
    found.push(...lastBefore(src, index, word), ...spansOf({ words, end: done }));
  }
  return found;
}

/*
 * In small letters a common given name and a word nobody knows right after it: "dana
 * whitfield and lee okonkwo, married". Not a word that is only misspelled, "recieved",
 * and nobody is called "a stuart chair" or "our jackson hole condo".
 */
const SMALL = new RegExp(
  `${WORD_START}(?<![._/]|(?<!\\p{L})(?:an?|the|this|that|my|our|your|his|her|their|some|any|each|new|old) )(?=(\\p{Ll}{3,}) (\\p{Ll}{3,}(?:['\u2019-]\\p{Ll}+)*)(?![\\p{L}\\d_/-]))`,
  "gu",
);
const VERBAL = /(?:ed|ing|ly)$/;
function smallPairs(src: string): Span[] {
  return [...src.matchAll(SMALL)].flatMap(({ index, 1: given, 2: last }) => {
    if (!isGiven(given) || isEveryday(given) || isEverydayText(last) || VERBAL.test(last))
      return [];
    const words = personAt(src, index, { small: true }).words.slice(0, 2);
    return words.length > 1 ? spansOf({ words, end: words[1].end }) : [];
  });
}

/* "Heather K. Whitcomb": an initial with a period between two capitalized words, where no street or place follows. */
const INITIAL = new RegExp(
  `(?<!\\.)${WORD_START}\\p{Lu}[\\p{L}\\p{M}'\u2019-]+ \\p{Lu}\\. (?=\\p{Lu})`,
  "gu",
);
const STREET =
  /(?<!\p{L})(?:street|ave|avenue|blvd|boulevard|rd|road|dr|drive|ln|lane|way|hwy|highway|pkwy|parkway|library|airport|building|bridge|park|stadium|memorial|vs?\.)(?!\p{L})/iu;
const aroundInitial = (src: string): Span[] =>
  [...src.matchAll(INITIAL)].flatMap(({ index }) => {
    const person = personAt(src, index);
    const street = STREET.test(src.slice(index, person.end + 12));
    return named(src, index, person) && !street ? spansOf(person) : [];
  });

export const namesByShape = (src: string): Span[] => [
  ...afterTitles(src),
  ...byGiven(src),
  ...smallPairs(src),
  ...aroundInitial(src),
];
