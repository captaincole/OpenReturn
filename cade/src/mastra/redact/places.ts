import { walk } from "./grid";
import { fieldLike } from "./idEvidence";
import { type Found, labelFromKey, labelFromPrint } from "./idFields";
import type { Reading } from "./idText";
import { isSomeone, personAt } from "./people";
import { inCapitals, isCapital, isLetters, isSmall, unitWords } from "./placeForms";
import { asked, isRulesPlace, type Said, saidBy } from "./placeLabels";
import { isEnd, joinedRowsOf, type PlaceCell, type PlaceWord, wordRowsOf } from "./placeLines";
import { addRest, isLabel, isRest, readCountry, segmentsOf } from "./placeParts";
import { readBreak, readCell, readColumns } from "./placeRead";
import {
  IS_ZIP,
  mayHoldPlace,
  type Part,
  readZeros,
  ROUND,
  Scan,
  stateWords,
  textOf,
} from "./placeScan";
import { isFormWord, isState, isStreet } from "./placeWords";
import { isEverydayText } from "./words";

/*
 * Finds addresses: the street, the unit, the city and the ZIP code, each a value
 * of its own, because the return has a field for each. The state stays readable:
 * it decides the return, and names nobody.
 *
 * An address has a form, and its parts vouch for each other:
 *
 * - a ZIP code after a state, with a city before it. That is the anchor: what
 *   stands before the city on the line, or on the lines above it, is the street;
 * - a number, a name and a street word ("2847 Stuart Street"), a P.O. box, a rural
 *   route: a street on its own;
 * - a label ("ZIP code"), a tool's field ("line1") or Cade's question says what a
 *   value is that has no form ("The Old Mill", "80212").
 *
 * Five digits alone are an amount. They are a ZIP code only next to a state, after
 * the word, or in its field. A find stays on one line; a street known already is
 * found across lines (knownPlaces.ts).
 */

const POSTAL = /^(?=.*\d)[a-z\d][a-z\d -]{2,9}$/i;
/* A cell that a label or a field calls an address, a unit, a city or a ZIP code. */
function addSaid(scan: Scan, cell: PlaceCell, said: Said, skip = 0): void {
  const { words } = cell;
  /* "TX 78745" in a column of its own. */
  const state = stateWords(words, 0);
  if (said !== "unit" && state && IS_ZIP.test(words[state]?.text ?? "")) {
    scan.add("ZIP", words, state, state + 1);
    return;
  }
  if (said === "zip") {
    if (IS_ZIP.test(words[0].text)) scan.add("ZIP", words, 0, 1);
    else if (POSTAL.test(textOf(words))) scan.add("ZIP", words, 0, words.length);
    return;
  }
  if (unitWords(scan.src, words, 0) === words.length) scan.add("ADDR", words, 0, words.length);
  readCell(scan, cell);
  if (said === "city") {
    const [[, end]] = segmentsOf(words);
    const name = words.slice(0, end);
    const plain = scan.isFree(words[0]) && isRest(name) && name.length <= 5 && !name.some(isLabel);
    if (plain && isLetters(words[0])) scan.add("CITY", words, 0, end);
  }
  /* "B" or "12": it names nothing by itself, and would be found in every text. */
  if (said !== "unit" || textOf(words).length > 3) addRest(scan, words, skip);
}

/* The whole text is the value: every line of it, up to the one with the city. */
function readSaid(scan: Scan, said: Said, label: string): void {
  /* The name stands before the address: on a line of its own, or before a comma. */
  const named = /\bnames?\b/.test(label);
  let skip = named ? (scan.rows.length > 1 ? Infinity : 1) : 0;
  for (let index = 0; index < scan.rows.length; index += 1) {
    const [cell] = scan.rows[index];
    if (!cell) continue;
    addSaid(scan, cell, said, skip);
    skip = 0;
    if (said !== "address" || scan.found.some(({ kind }) => kind === "ZIP")) return;
  }
}

/* "Address: 12 Rue Cler", "City: Denver", "ZIP code is 80212", and a field written out in JSON. */
const ZIP_AFTER =
  /\bzip(?:[ -]?codes?)?(?:['\u2019]s)?["']?\s*(?:is|was|:|=|#)?\s*["']?(\d{5}(?:-?\d{4})?)(?![\d-]|[.,]\d)/gi;
const ZIP_BEFORE =
  /(?<![\d$.,-])(\d{5}(?:-\d{4})?) (?:is|was) (?:my|our|the|her|his|their) (?:new |old )?zip\b/gi;
const WRITTEN = /["']([a-z][a-z_ ]{2,40}\d?)\\?["']\s*:\s*\\?["']([^"'\\\n]{2,90})/gi;
function readLabels(scan: Scan): void {
  const { src, from } = scan;
  for (const match of [...src.matchAll(ZIP_AFTER), ...src.matchAll(ZIP_BEFORE)]) {
    const [, text] = match;
    const start = match.index + match[0].lastIndexOf(text);
    if (start >= from)
      scan.add("ZIP", [{ text, start, end: start + text.length, after: "" }], 0, 1);
  }
  for (const match of src.matchAll(WRITTEN)) {
    const said = saidBy(labelFromKey(match[1]));
    const start = match.index + match[0].length - match[2].length;
    if (!said || start < from) continue;
    for (const cell of wordRowsOf(src, start, start + match[2].length)[0])
      addSaid(scan, cell, said);
  }
}

/* "Street address: The Old Mill" within a line: the label ends in a colon, the value at the next comma or column. */
function readColons(scan: Scan, cell: PlaceCell): void {
  const { words } = cell;
  words.forEach(({ after }, at) => {
    if (!after.includes(":") || at === words.length - 1) return;
    let start = at;
    while (start > 0 && at - start < 5 && !isEnd(words[start - 1])) start -= 1;
    const said = saidBy(textOf(words.slice(start, at + 1)).toLowerCase());
    if (!said) return;
    const next = words.findIndex((word, index) => index > at && word.after.includes(":"));
    const value = words.slice(at + 1, next < 0 ? undefined : next);
    if (value.length) addSaid(scan, { ...cell, words: value }, said);
  });
}

/*
 * "City or town" on a line of its own, as a form prints it, and "Oakland" under it.
 * What comes after its first sentence is advice: "If you have a foreign address, …".
 */
const isHeadWord = (word: PlaceWord) =>
  isFormWord(word.text) || isSmall(word) || /^(?:post|office|..?)$/i.test(word.text);
function readHeading(scan: Scan, cell: PlaceCell): void {
  const stop = cell.words.findIndex(({ after }) => after.includes("."));
  const words = stop > 1 ? cell.words.slice(0, stop + 1) : cell.words;
  if (!words.every(isHeadWord)) return;
  const said = saidBy(labelFromPrint(textOf(words)));
  if (!said) return;
  /* Under it, past one empty line at most. */
  const [next, second] = walk(scan.rows, cell.line, cell, 1);
  const value = (next?.isEmpty ? second : next)?.cell;
  if (!value || value.words.every(isLabel) || value.words.at(-1)!.after.includes(":")) return;
  if (said === "city" && isRest(value.words, true) && value.words.length <= 3) {
    scan.add("CITY", value.words, 0, value.words.length);
  }
  if (said === "zip" || isStreet(textOf(value.words))) addSaid(scan, value, said);
}

/* ---- What Cade asked for ---- */

/* As long as an answer gets, in characters. */
const ANSWER = 300;
const SPOKEN =
  /^(?:it['\u2019]?s|i['\u2019]?m|i|we|is|am|are|was|in|at|live|lives|living|my|the|address|city|zip|code|sure|yes|yeah|ok|okay)$/i;
/* A reply to a question for an address, a city or a ZIP code: "2847 stuart, denver 80212". */
function readAnswer(scan: Scan, said: Set<Said>): void {
  for (let index = 0; index < scan.rows.length; index += 1) {
    for (const cell of scan.rows[index]) {
      readCell(scan, cell, true);
      const first = cell.words.findIndex(({ text }) => !SPOKEN.test(text));
      if (first < 0) continue;
      const words = cell.words.slice(first);
      const has = (part: Part) => scan.found.some(({ kind }) => kind === part);
      if (said.has("address")) addSpoken(scan, words);
      if (said.has("city") && scan.isFree(words[0]) && !has("ADDR")) {
        const [[, end]] = segmentsOf(words);
        const name = words.slice(0, end);
        /* A guess: Cade may have asked for the name as well, and it comes first. */
        if (name.length <= 3 && name.every(isLetters) && !name.some(isSmall) && isRest(name, true))
          scan.add("CITY", words, 0, end, false);
      }
      if (!has("ZIP")) addSpokenZip(scan, words, said);
    }
  }
}

/* Asked for by name, or right after the rest of the address; the rent said with it is an amount. */
function addSpokenZip(scan: Scan, words: PlaceWord[], said: Set<Said>): void {
  const zips = words.flatMap(({ text }, at) => (IS_ZIP.test(text) ? [at] : []));
  const only = said.size === 1 && zips.length === 1;
  const after = (at: number) =>
    at > 0
      ? !scan.isFree(words[at - 1]) || stateWords(words, at - 1) > 0
      : words.length === 1 && scan.found.length > 0;
  const zip = zips.find((at) =>
    said.has("zip")
      ? only || !ROUND.test(words[at].text)
      : after(at) && !ROUND.test(words[at].text),
  );
  if (zip !== undefined) scan.add("ZIP", words, zip, zip + 1);
}

/*
 * The parts of a spoken address: a number and a name, then a city; one of them in
 * each part between commas. What stands before the number is somebody's name.
 */
function addSpoken(scan: Scan, words: PlaceWord[]): void {
  const streets = scan.found.filter(({ kind }) => kind === "ADDR").map(({ start }) => start);
  let street = Math.min(...streets);
  const later = /\d+[a-z]? \p{L}/iu.test(textOf(words));
  for (const [start, end] of segmentsOf(words)) {
    let last = end;
    if (IS_ZIP.test(words[last - 1].text)) last -= 1;
    const state = last - start > 1 && isState(words[last - 1].text);
    if (state) last -= 1;
    const part = words.slice(start, last);
    if (part.length === 0 || part.length > 7 || !part.every((word) => scan.isFree(word))) continue;
    if (part.some(isSmall) || !isRest(part, true)) continue;
    const numbered = /\d/.test(textOf(part));
    const follows = part[0].start > street;
    if (numbered || (!follows && !later && !state && part.length > 1)) {
      if (scan.add("ADDR", words, start, last, numbered)) street = Math.min(street, part[0].start);
    } else if ((follows || state) && part.length <= 3) scan.add("CITY", words, start, last);
  }
}

/* Each line in its turn, and one that a narrow gap parts (grid.ts) first as if it had none. */
function readRows(scan: Scan): void {
  const { rows } = scan;
  const whole = joinedRowsOf(scan.src, rows);
  rows.forEach((row, index) => {
    if (row.length === 0 || !scan.hinted(index)) return;
    for (const all of whole[index] === row ? [rows] : [whole, rows]) {
      scan.rows = all;
      const cells = all[index];
      for (const cell of cells) {
        readCell(scan, cell);
        readCountry(scan, cell);
        readColons(scan, cell);
      }
      readColumns(scan, cells);
    }
  });
}

/* "I live at", "We moved to", "My new address is", "it's". Not "The rental at": what follows is its rent. */
const LIVES_AT =
  /\b(?:(?:live[sd]?|living|reside[sd]?|residing|mov(?:ed?|ing)|relocated|(?:address|home) (?:is|was))\b[^.;:!?]{0,30}|it['\u2019]?s|i['\u2019]?m (?:staying )?at|\bi rent|(?:send|mail) (?:it|them) to)$/i;
/* Whether an address follows on these words: "Mailing address", or a person's name and no more. */
function leadsIn({ src }: Scan, words: PlaceWord[]): boolean {
  if (saidBy(labelFromPrint(textOf(words))) === "address") return true;
  if (LIVES_AT.test(src.slice(words[0].start, words.at(-1)!.end))) return true;
  const person = personAt(src, words[0].start);
  return isSomeone(person) && person.end >= words.at(-1)!.end;
}

/*
 * "789 Elm St" and right under it "Springfield 62704", with no state: the last line of an
 * address with a name or a label. Else it is as likely what a house earned, "Airbnb 38214".
 */
function readStateless(scan: Scan): void {
  const isIn = ({ start, end }: PlaceWord, part: Part) =>
    scan.found.some((each) => each.kind === part && start >= each.start && end <= each.end);
  for (const cell of scan.rows.flat()) {
    const { words, line } = cell;
    const city = words.slice(0, -1);
    const zip = words.at(-1)!;
    if (city.length === 0 || city.length > 3 || !IS_ZIP.test(zip.text) || ROUND.test(zip.text))
      continue;
    /* "IBM: 88214", "DoorDash - 12650" */
    if (!/^,?\s*$/.test(scan.src.slice(city.at(-1)!.end, zip.start))) continue;
    if (!city.every(isLetters) || city.some(isSmall) || isEverydayText(textOf(city))) continue;
    /* "Walmart paid me 38214" */
    if (isCapital(city[0]) && !inCapitals(city)) continue;
    if (!scan.isFree(zip) || scan.rows[line + 1]?.length) continue;
    const above = walk(scan.rows, line, cell, -1);
    const [street, over] = [above.next().value?.cell?.words, above.next().value?.cell?.words];
    const at = street?.findIndex((word) => isIn(word, "ADDR")) ?? -1;
    if (!street || at < 0 || !street.slice(at).every((word) => isIn(word, "ADDR"))) continue;
    /* The label may stand before the street: "Address: 789 Elm St". */
    const head = at > 0 ? street.slice(0, at) : over;
    if (!head || !leadsIn(scan, head)) continue;
    scan.add("CITY", words, 0, city.length);
    scan.add("ZIP", words, city.length, words.length);
  }
}

/* The parts of the addresses in a text that nobody has seen yet, in no particular order. */
export function findPlaces({ src, from }: Reading, context: string): Found[] {
  const field = fieldLike(context);
  const said = field ? saidBy(context) : undefined;
  /* A pasted form answers no question. */
  const short = src.length - from <= ANSWER;
  const questions = !field && short ? asked(context) : new Set<Said>();
  if (!said && questions.size === 0 && !mayHoldPlace(src.slice(from))) return [];
  const scan = new Scan(src, from);
  if (said) readSaid(scan, said, context);
  else if (questions.size > 0) readAnswer(scan, questions);
  readRows(scan);
  for (let index = 1; index < scan.rows.length; index += 1) {
    if (scan.hinted(index - 1)) for (const cell of scan.rows[index - 1]) readHeading(scan, cell);
    if (scan.hinted(index - 1) || scan.hinted(index)) readBreak(scan, index - 1);
  }
  readLabels(scan);
  readZeros(scan);
  readStateless(scan);
  return field && isRulesPlace(context)
    ? scan.found.filter(({ kind }) => kind === "ADDR")
    : scan.found;
}
