import {
  isFormWord,
  isState,
  STATE_CODES,
  stateOfZip,
  SUFFIX,
  UNIT_WORD,
  zipFits,
} from "../redact/placeWords";
import { isEverydayText, isShortName } from "../redact/words";
import { layOut } from "./layout";
import type { Page, Word } from "./page";

/*
 * Addresses that OCR misread: "2847 Stuart 5treet", "Denver, C0 8O212". The rules
 * that hide an address know it by its house number, its street word, its state and
 * its ZIP code, and miss it when one of these is off by a letter.
 *
 * Each is mended only where the words beside it say what it must be, and a digit or
 * a state is marked unsure, so that Cade asks. "BIvd" is "Blvd" to anyone, and
 * is not marked.
 */

/* A word without the punctuation around it, and that punctuation. */
interface Print {
  word: Word;
  lead: string;
  core: string;
  rest: string;
}
const PARTS = /^(["'(]*)(.*?)([^\p{L}\d]*)$/u;
function printOf(word: Word): Print {
  const [, lead, core, rest] = PARTS.exec(word.text)!;
  return { word, lead, core, rest };
}
function change(print: Print, core: string, unsure = true): void {
  /* A page's own text beside a picture on it was not misread. */
  if (!print.word.ocr) return;
  print.core = core;
  const text = print.lead + core + print.rest;
  print.word = { ...print.word, text, ...(unsure ? { unsure: true as const } : {}) };
}

/* Characters that OCR takes for each other: a digit and what looks like it. */
const LOOKS = ["0OoQD", "1Iil|!", "2Zz", "4A", "5Ss", "6Gb", "7T", "8B", "9gq"];
const DIGIT_OF = new Map(LOOKS.flatMap(([digit, ...all]) => all.map((each) => [each, digit])));
/* The likeliest digit is enough: the taxpayer is asked. */
const asDigits = (text: string) => text.replace(/[^\d-]/g, (each) => DIGIT_OF.get(each) ?? each);
/* One spelling for all that look the same: "BIvd" and "Blvd", "5treet" and "Street". */
const LIKE = new Map(
  ["o0q", "i1l|!", "z2", "s5$", "b86", "g9"].flatMap(([one, ...all]) =>
    all.map((each) => [each, one]),
  ),
);
const LETTER_OF = new Map(
  [..."0o1l2z4a5s6b7t8b9g".matchAll(/(.)(.)/g)].map(([, digit, letter]) => [digit, letter]),
);
const looks = (text: string) =>
  [...text.toLowerCase()]
    .filter((each) => each !== ".")
    .map((each) => LIKE.get(each) ?? each)
    .join("");

const STATES = new Map(STATE_CODES.map((code) => [looks(code), code]));
const WORDS = new Map(
  ["box", ...`${SUFFIX}|${UNIT_WORD}`.split("|")].map((word) => [looks(word), word]),
);

/* ---- "Denver, CQ 80212" ---- */

const ZIP = /^\d{5}(?:-\d{4})?$/;
/* Four to six characters, most of them digits. A form's name ("1099R") is no ZIP code. */
const NEARLY_ZIP = /^(?=(?:.*\d){3})(?!1[01]\d\d[A-Z]$)[\dA-Za-z|!]{4,6}(?:-\w{3,5})?$/;
/* A line or a speck by a ZIP code or in it, where its five digits were all read: "|99508", "9.9508". */
const withoutSpecks = (text: string) => {
  const digits = text.replace(/[^\w\u2013\u2014-]/g, "");
  return ZIP.test(digits) ? digits : text;
};
const isCity = ({ core }: Print) =>
  /^[\p{Lu}\d][\p{L}\d'\u2019.-]*\p{L}[\p{L}\d]*$/u.test(core) && !isFormWord(core);

/* What OCR leaves of a state's code, "O", "CQ", "OII", and no word: "Box", "No", "May". Behind a comma "CD" is one too. */
const isCode = (text: string, comma: boolean) =>
  /\p{Lu}/u.test(text) &&
  (text.length < 3
    ? !/^\p{L}{2}$/u.test(text) || isShortName(text) || (comma && !/\p{Ll}/u.test(text))
    : /^[^\p{Ll}]{3}$/u.test(text) && !isEverydayText(text));
/* Neither a word nor a number, nor a form's name: "Austin, 12,8 78745", "Portland, ui! 97210". */
const SCRAP = /^(?=.*[^\p{L}\d])[^\p{Lu}]{3,4}$/u;

/* The state between a city and a ZIP code, by its letters or by the ZIP code. */
function stateFrom(city: Print, { core, rest }: Print, zip?: string): string | undefined {
  const belongs = zip && stateOfZip(zip);
  const alike = STATES.get(looks(core));
  if (!belongs || alike === belongs) return alike;
  const comma = city.rest.includes(",");
  const near = [...looks(core)].some((each) => looks(belongs).includes(each));
  if (near && isCode(core, comma)) return belongs;
  return comma && SCRAP.test(core + rest) && !isEverydayText(city.core) ? belongs : undefined;
}

function mendState(city: Print, state: Print, zip: Print): void {
  const printed = withoutSpecks(zip.core);
  if (!NEARLY_ZIP.test(printed) || !isCity(city)) return;
  const digits = asDigits(printed);
  const read = ZIP.test(digits) ? digits : undefined;
  const comma = /[,.]/.test(city.rest);
  const known = isState(state.core);
  const right = known ? state.core : stateFrom(city, state, read);
  /* "CO" in one box of a W-2 and "80,212" in the next are a state and its wages. */
  const isFar = zip.word.x0 - state.word.x1 > 0.9 * (zip.word.y1 - zip.word.y0);
  const isSpecked = printed !== zip.core;
  if (!right || (isSpecked && isFar)) return;
  const fits = !!read && zipFits(right, read);
  /* "1040-NR, or 1041" */
  const isCode = /^[a-z]{2}$/i.test(right) && (comma || /[A-Z]/.test(right));
  if (!fits && (!comma || isSpecked || !/[A-Z]/.test(right))) return;
  /* Nothing stands between the two, and "in" is a state's code only behind a comma. */
  state.rest = "";
  change(state, isCode ? right.toUpperCase() : right, !known);
  if (read && read !== zip.core) change(zip, read, read !== printed);
  /* A digit too few or too many, or a ZIP code of another state: something was misread. */
  if (!fits) change(zip, zip.core);
  if (/\d/.test(city.core)) change(city, asLetters(city.core));
}
/* "A K 99508": the state's code in two pieces. */
function joinState(prints: Print[]): Print[] {
  return prints.filter((print, at) => {
    const [state, zip] = [prints[at - 1], prints[at + 1]];
    const isCut = [state, print].every((each) => /^[A-Z]$/.test(each?.core ?? ""));
    if (!isCut || !zip || !zipFits(state.core + print.core, withoutSpecks(zip.core))) return true;
    state.word = { ...state.word, x1: print.word.x1 };
    change(state, state.core + print.core, false);
    return false;
  });
}
/* "0akland", in the case of the letters beside it. */
function asLetters(text: string): string {
  const upper = text === text.toUpperCase();
  return text.replace(/\d/g, (digit, at) => {
    const letter = LETTER_OF.get(digit) ?? digit;
    return upper || at === 0 ? letter.toUpperCase() : letter;
  });
}

/* Letters that look the same small and large, but for their size. */
export const ALIKE = /^[cklopsuvwxz](?=\p{Ll}{2})/u;
/* "overland Park, KS 66210", with nothing before it. */
function mendTown([first, second, ...rest]: Print[]): void {
  if (!second || !isCity(second) || !ALIKE.test(first.core)) return;
  if (rest.length < 4 && rest.some(({ core }, at) => at && ZIP.test(core)))
    change(first, first.core[0].toUpperCase() + first.core.slice(1), false);
}

/* ---- "2847 Stuart 5treet", "P.0. 8ox 12", "5uite 400" ---- */

/* A street word, a unit's or "Box" with characters misread, in the case it was printed in. */
function mendWord(print: Print): boolean {
  const right = WORDS.get(looks(print.core));
  if (!right) return false;
  if (right === print.core.toLowerCase().replaceAll(".", "")) return true;
  const digit = /\d/.test(print.core);
  /* "Wintergreen PI": a small l, since in capitals it is an L. */
  const isPl = print.core === "PI";
  if (!digit && !isPl && print.core.length < 3) return false;
  const small = isPl || /[a-z]/.test(print.core.slice(1).replaceAll("l", ""));
  change(print, small ? right[0].toUpperCase() + right.slice(1) : right.toUpperCase(), digit);
  return true;
}

const NUMBER = /^#?(?=.*\d)[\dA-Za-z|!-]{1,6}$/;
/* A piece of the box's line before it, or a speck in it: "|-1700", "9,545". */
const LINE = /^[|!]?[-_~=.]+(?=\d)/;
const SPECKED = /^\d{1,4}[.,]\d{1,4}$/;
const isMisread = (text: string) => /\D/.test(text) && /^\d{2,6}$/.test(asDigits(text));
/* "221B" is a house's number too. */
const isPlainHouse = (text: string) => /^\d+[A-Za-z]?$/.test(text);

function mendStreet(prints: Print[]): void {
  prints.forEach((print, at) => {
    const next = prints[at + 1];
    if (next && /^P\.?[O0Q]$/i.test(print.core) && looks(next.core) === looks("box")) {
      if (/[0Q]/.test(print.core)) change(print, print.core.replace(/[0Q]/, "O"));
    }
    const from = Math.max(0, at - 6);
    /* "1,250 Main Street Capital" is a number of shares: with a speck, the street has to be all there is. */
    const isHouse = ({ core }: Print, index: number) =>
      NUMBER.test(core) || (index === 0 && !next && SPECKED.test(core));
    const house = prints.slice(from, at).findIndex(isHouse) + from;
    const names = house < from ? [] : prints.slice(house + 1, at);
    const named =
      names.length > 0 && names.every(({ core }) => /^[\p{Lu}\d]/u.test(core) && !isFormWord(core));
    const counts = print.core.length > 2 && !!next && NUMBER.test(next.core);
    if (!(named || counts) || !mendWord(print) || !named) return;
    const core = prints[house].core.replace(LINE, "").replace(/[.,]/, "");
    if (core !== prints[house].core) change(prints[house], core, false);
    if (!isPlainHouse(core) && isMisread(core)) change(prints[house], asDigits(core));
  });
}

/* The page with the parts of its addresses as they must have been printed. */
export function placesMended(page: Page): Page {
  const words = layOut(page).lines.flatMap((line) => {
    const phrases = line.map((phrase) => joinState(phrase.words.map(printOf)));
    const all = phrases.flat();
    for (let at = 2; at < all.length; at += 1) mendState(all[at - 2], all[at - 1], all[at]);
    phrases.forEach(mendTown);
    phrases.forEach(mendStreet);
    return all.map(({ word }) => word);
  });
  return { ...page, words };
}
