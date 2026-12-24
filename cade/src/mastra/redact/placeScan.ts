import { walk } from "./grid";
import type { Found } from "./idFields";
import { Claims, TOKEN_CHAR } from "./idText";
import { isKindOfStreet, isLetters, streetBefore, streetWords, unitWords } from "./placeForms";
import { isEnd, type PlaceCell, type PlaceWord, wordRowsOf } from "./placeLines";
import {
  ALSO_SUFFIX,
  ALSO_WORDS,
  isState,
  startsState,
  STREET_FIRST,
  STREET_LAST,
  SUFFIX,
  zipFits,
} from "./placeWords";

/*
 * A text as the address rules look at it: its cells, and what was found in them so far. A word is part of one value only.
 */

export type Part = "ADDR" | "CITY" | "ZIP";

export const IS_ZIP = /^\d{5}(?:-\d{4})?$/;
/* No post office has a ZIP code that ends in 00: "Phoenix, AZ 85000" is an amount, if it is no line of its own. */
export const ROUND = /^\d{3}00$/;
/* The post office of military mail is no city, and every return from abroad may have it. */
const IS_MILITARY = /^[AFD]PO$/i;
/* A line without any of these holds no part of an address. */
const HINT = new RegExp(
  [
    String.raw`(?<![\d$.,])\d{5}(?!\d|[.,]\d)`,
    String.raw`,\s*[A-Za-z]{2}\b`,
    String.raw`\b(?:live[sd]?|living|resid\w+|mov(?:ed|ing|e)|relocated|born|raised) (?:in|to|from|near)\b`,
    `(?<![\\p{L}\\d])(?:${SUFFIX}|${ALSO_SUFFIX}|${STREET_FIRST}|box|route|rt|rr|hcr?|c\\/o|zip|postal|address|residence|city|town)(?![\\p{L}\\d])`,
    `(?:${STREET_LAST}) \\d`,
    String.raw`\d (?:n|s|e|w|north|south|east|west|fm|cr|sr|rm)\.? \d`,
    String.raw`[A-Z]\d[A-Z\d]? ?\d[A-Z]`,
  ].join("|"),
  "iu",
);
/* One word is no address; most strings of a tool's output are one. */
export const mayHoldPlace = (text: string) => /[\s,]/.test(text) && HINT.test(text);

export class Scan {
  readonly found: Found[] = [];
  private readonly claims: Claims;
  rows: PlaceCell[][];
  private readonly lines: string[];
  private readonly hints: boolean[] = [];
  constructor(
    readonly src: string,
    readonly from: number,
  ) {
    this.claims = new Claims(src.length);
    this.rows = wordRowsOf(src, from);
    this.lines = src.slice(from).split("\n");
  }
  hinted(index: number): boolean {
    return (this.hints[index] ??= mayHoldPlace(this.lines[index]));
  }
  isFree({ start, end }: PlaceWord): boolean {
    return this.claims.free(start, end);
  }
  /* Words `from` up to `end` as one value, if nothing took them before. */
  add(kind: Part, words: PlaceWord[], from: number, end: number, explicit = true): boolean {
    if (end <= from) return false;
    const [start, stop] = [words[from].start, words[end - 1].end];
    const line = this.src.slice(start, stop).indexOf("\n");
    if (kind === "CITY" && IS_MILITARY.test(words[end - 1].text)) return false;
    if (line >= 0) {
      if (!words.slice(from, end).every((word) => this.isFree(word))) return false;
      const next = words.findIndex((word) => word.start > start + line);
      return [words.slice(from, next), words.slice(next, end)]
        .map(
          (part) =>
            part.some(isLetters) &&
            !isKindOfStreet(part) &&
            this.add(kind, part, 0, part.length, explicit),
        )
        .some(Boolean);
    }
    if (start < this.from || !this.claims.take(start, stop)) return false;
    this.found.push({ kind, start, end: stop, explicit });
    return true;
  }
}

export const textOf = (words: PlaceWord[]) => words.map(({ text }) => text).join(" ");

/* A state at `at`: how many words it has, 0 for none. */
export function stateWords(words: PlaceWord[], at: number): number {
  if (!words[at] || !startsState(words[at].text)) return 0;
  for (const count of [3, 2, 1]) {
    const part = words.slice(at, at + count);
    if (part.length < count || part.slice(0, -1).some(isEnd)) continue;
    const text = textOf(part);
    /* "New York City" and "Kansas City" are none. */
    if (
      !isState(text) ||
      /^city$/i.test(isEnd(part[count - 1]) ? "" : (words[at + count]?.text ?? ""))
    )
      continue;
    /* "in" and "or" are states only before a ZIP code, and so is "XYZ Co.". */
    const word = text === "Co" || (/^[a-z]/.test(text) && ALSO_WORDS.has(text.toUpperCase()));
    return word && !IS_ZIP.test(words[at + count]?.text ?? "") ? 0 : count;
  }
  return 0;
}

/* "VT 05401" with no city beside it: no amount starts with a zero. */
const NORTHEAST = /(?<![\p{L}\d])([A-Z]{2}),? +(0\d{4}(?:-\d{4})?)(?![\d-]|[.,]\d)/gu;
export function readZeros(scan: Scan): void {
  for (const match of scan.src.matchAll(NORTHEAST)) {
    const end = match.index + match[0].length;
    const [, state, text] = match;
    if (zipFits(state, text))
      scan.add("ZIP", [{ text, start: end - text.length, end, after: "" }], 0, 1);
  }
}

/* ---- The lines above a city ---- */

/* Where the unit starts that ends these words ("333 N 3rd Apt 897"), or their end. */
function unitStart(scan: Scan, words: PlaceWord[], from: number, end: number): number {
  for (let at = from + 2; at < end; at += 1) {
    if (unitWords(scan.src, words, at) === end - at) return at;
  }
  return end;
}

export function addStreet(scan: Scan, words: PlaceWord[], from: number, end: number): void {
  const unit = unitStart(scan, words, from, end);
  scan.add("ADDR", words, from, unit);
  scan.add("ADDR", words, unit, end);
}

const isToken = ({ text }: PlaceWord) => text.includes(TOKEN_CHAR);
/*
 * One line of an address by itself: a unit, a street with a number, a name that ends as streets
 * do. Or one that is hidden already, with nothing beside it.
 */
function addLine(scan: Scan, { words, line }: PlaceCell): boolean {
  if (/^c\/o$/i.test(words[0].text)) return false;
  if (scan.rows[line].every((cell) => cell.words.every(isToken))) return true;
  const end = words.length;
  const unit = unitStart(scan, words, 0, end);
  const alone = unitWords(scan.src, words, 0) === end;
  if (alone || streetBefore(words, 0, unit) === unit) {
    addStreet(scan, words, 0, end);
    return true;
  }
  return streetWords(scan.src, words, 0) > 0;
}

/* The street of a city that has a line of its own: up to three lines above it, in its column. */
export function addAbove(scan: Scan, cell: PlaceCell): boolean {
  let gap = 0;
  let found = 0;
  for (const { cell: over, isEmpty } of walk(scan.rows, cell.line, cell, -1)) {
    if (isEmpty && gap === 0) gap += 1;
    else if (over && found < 3 && addLine(scan, over)) found += 1;
    else break;
  }
  return found > 0;
}
