import { TOKEN_CHAR } from "./idText";
import { CORPORATE } from "./orgEndings";
import {
  inCapitals,
  isCounty,
  isHouse,
  isJoined,
  isLetters,
  isNumberedRoad,
  isSmall,
} from "./placeForms";
import type { PlaceCell, PlaceWord } from "./placeLines";
import { addStreet, IS_ZIP, type Scan, stateWords, textOf } from "./placeScan";
import { isCounted, isCountry, isFormWord, isMonth, isProvince, isState } from "./placeWords";

/*
 * The parts of an address that have no form of their own: "The Old Mill", "5013
 * Bergen". Each is one because of what stands around it: its field's name, a label,
 * or a street before it and a country after it.
 */

/* The parts between commas: [first word, one past the last]. */
export function segmentsOf(words: PlaceWord[]): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  let start = 0;
  words.forEach((word, at) => {
    if (!word.after.includes(",") && !word.after.includes(";") && at < words.length - 1) return;
    out.push([start, at + 1]);
    start = at + 1;
  });
  return out;
}

const NOTHING =
  /^(?:same(?: as .*)?|(?:see|enter|if|check|attach|add|multiply|subtract|include) .*|n\/?a|none|unknown|various|not .*|tel|phone|fax|email|yes|no(?: .*)?|ok(?:ay)?|sure|thanks?.*)$/i;
const ASIDE = /^(?:tel|phone|telephone|fax|e-?mail)$/i;
const TITLE = /^(?:n\.?a|cpa|esq|jr|sr|trustee|executor)$/i;
export const isLabel = (word: PlaceWord) =>
  isFormWord(word.text) && !isSmall(word) && !/^city$/i.test(word.text);
const BOX_NUMBER = /^\d{1,2}[a-z]?$/i;

/*
 * A part of an address with no form of its own, and no state, country, remark or
 * label. What someone types (`typed`) needs no capitals.
 */
export function isRest(words: PlaceWord[], typed = false): boolean {
  const text = textOf(words);
  if (!/\p{L}/u.test(text) || text.includes(TOKEN_CHAR) || ASIDE.test(words[0].text)) return false;
  if (NOTHING.test(text) || isState(text) || isProvince(text) || isCountry(text)) return false;
  if (isNumberedRoad(words)) return true;
  /* "100 sh", "4 Commercial": a count, or a choice of a form. */
  if (/^\d/.test(words[0].text) && words[1] && isCounted(words[1].text)) return false;
  /* "14 State", "X Yes". */
  if (words.every(({ text: word }) => isFormWord(word) || word.length < 3)) return false;
  if (isCounty(words) || /^c\/o$/i.test(text) || TITLE.test(text) || CORPORATE.test(text))
    return false;
  /* A phone number, an ID with its state, an amount. */
  if (/\d{3}[-. ]\d{4}$|(?<![\d-])(?!\d{5}-\d{4}$)(?:\d-?){7}|[$%]/.test(text)) return false;
  const house = isHouse(words[0]) && !BOX_NUMBER.test(words[0].text);
  if (!house && words.some((word) => isLabel(word) || isMonth(word.text))) return false;
  const capital = house || typed || inCapitals(words);
  return words.length <= 9 && (capital || (/\d/.test(text) && !BOX_NUMBER.test(words[0].text)));
}

/* A post code abroad: "8001", "75002", "018960", "1100-053". */
const POST_CODE = /^\d{4,6}(?:-\d{3,4})?$/;
const isName = (words: PlaceWord[]) =>
  words.length > 0 && words.length < 5 && words.every(isLetters) && inCapitals(words);

/*
 * After a street: "Stowe VT", "5013 Bergen", "Singapore 018960", "5651 GV
 * Eindhoven", or a ZIP code alone. Whether `words` were one of these.
 */
function addCity(scan: Scan, words: PlaceWord[]): boolean {
  const end = words.length;
  for (let at = 1; at < end; at += 1) {
    if (stateWords(words, at) === end - at && isName(words.slice(0, at)))
      return scan.add("CITY", words, 0, at);
  }
  if (!scan.found.some(({ kind }) => kind === "ADDR")) return false;
  if (end === 1) return IS_ZIP.test(words[0].text) && scan.add("ZIP", words, 0, 1);
  if (POST_CODE.test(words[0].text)) {
    /* The two letters of a Dutch code. */
    const from = /^[A-Z]{2}$/.test(words[1].text) && end > 2 ? 2 : 1;
    return (
      isName(words.slice(from)) &&
      scan.add("ZIP", words, 0, from) &&
      scan.add("CITY", words, from, end)
    );
  }
  const last = end - 1;
  return (
    POST_CODE.test(words[last].text) &&
    isName(words.slice(0, last)) &&
    scan.add("CITY", words, 0, last) &&
    scan.add("ZIP", words, last, end)
  );
}

/* What is left of an address that is one because its field says so. A name in front of it is not the address. */
export function addRest(scan: Scan, words: PlaceWord[], skip = 0): void {
  for (const [start, end] of segmentsOf(words).slice(skip)) {
    for (let at = start; at < end; at += 1) {
      const first = at;
      while (at < end && scan.isFree(words[at])) at += 1;
      const rest = words.slice(first, at);
      if (rest.length === 0 || addCity(scan, rest)) continue;
      if (isRest(rest)) addStreet(scan, words, first, at);
    }
  }
}

/* How many of the last words before `end` are a country: "United Kingdom". */
function countryWords(words: PlaceWord[], start: number, end: number): number {
  for (let count = Math.min(4, end - start); count > 0; count -= 1) {
    if (isCountry(textOf(words.slice(end - count, end)))) return count;
  }
  return 0;
}

/*
 * "Rua Augusta 24, 1100-053 Lisbon, Portugal" in running text: a post code with a
 * city, after a part that is a street or has a number, and before a country. A
 * street like "Havenkade 22" needs no country.
 */
export function readCountry(scan: Scan, { words }: PlaceCell): void {
  const parts = segmentsOf(words);
  parts.forEach(([start, end], index) => {
    if (index === 0) return;
    const own = countryWords(words, start, end);
    const next = parts[index + 1];
    const abroad = own > 0 || (next && countryWords(words, ...next) === next[1] - next[0]);
    const place = words.slice(start, end - own);
    const letters = place.filter(isLetters);
    if (letters.length === place.length || !isName(letters)) return;
    if (!place.some(({ text }) => POST_CODE.test(text))) return;
    for (const [from, past] of parts.slice(Math.max(0, index - 3), index).reverse()) {
      const street = words.slice(from, past);
      const known = !scan.isFree(street.at(-1)!);
      if (!abroad && !street.some((_, at) => isJoined(street, at))) continue;
      if (!known && !(street.length > 1 && /\d/.test(textOf(street)) && isRest(street))) continue;
      addRest(scan, words.slice(known ? past : from, end - own));
      return;
    }
  });
}
