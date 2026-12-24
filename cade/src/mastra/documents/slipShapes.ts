import { stateBefore } from "../redact/idEvidence";
import { cusipValid, dateLike } from "../redact/idText";
import type { Kind } from "../redact/kinds";

/*
 * What a misread number still looks like, with no label near: OCR may have lost
 * the label too. An SSN with a letter in it, one digit short or long, or with other
 * marks for its dashes has nearly its form, and nothing else on a tax form does
 * but a date, a telephone number, an amount and a security's CUSIP. Those stay.
 */

/* The digit a character was, where it looks like one digit only. "b" may be a 6 or an 8, "g" a 6 or a 9. */
const DIGIT_OF: Record<string, string> = Object.fromEntries(
  ["0OoQD", "1Iil|!", "2Zz", "5Ss", "6G", "8B"].flatMap(([digit, ...looks]) =>
    looks.map((look) => [look, digit]),
  ),
);
export const asDigits = (text: string) => text.replace(/\D/g, (each) => DIGIT_OF[each] ?? each);
/* Any character that a digit is read as, one digit's or not. */
export const GLYPHS = "\\dOoQDIilZzSsGBbgqATH?/$\u00A7&";
export const isGlyphs = (text: string) => new RegExp(`^[${GLYPHS}]+$`).test(text);
export const digitCount = (text: string) => text.match(/\d/g)?.length ?? 0;

/* Amounts with separators or cents, also with a letter for a digit; decimals and percents. */
const AMOUNT = /^[^\w$]*\$?(?:\d{1,3}(?:[,.]\d{3})+(?:[.,]\d{2})?|\d{0,6}\.\d+|\$[\d,.]+)%?\W*$/;
export const isAmount = (word: string) => AMOUNT.test(asDigits(word));
/*
 * An amount that can be wrong by its look alone: a letter in it, or a point where a
 * comma belongs. "7.000" is seven thousand on a page of whole dollars; where amounts
 * have cents (`cents`), it is a number of shares.
 */
export const hasCents = (word: string) => /\d\.\d{2}[^\w%]*$/.test(word);
export const isOddAmount = (word: string, cents: boolean) =>
  isAmount(word) &&
  digitCount(word) > 1 &&
  (/[A-Za-z]/.test(word) ||
    (/^[^\w%]*[1-9]\d{0,2}\.\d{3}[^\w%]*$/.test(word) && (!cents || word.includes("$"))));
/* An amount that lost its point, with a column to itself: "$487,294 18". */
export const POINTLESS = /^(\W*(?:\$\d{1,3}|\d{1,3}(?=,))(?:,\d{3})*) (\d{2}\)?)$/;
export const isDate = (text: string) =>
  /^(?:(?:0?[1-9]|1[0-2])\D{1,3}(?:0?[1-9]|[12]\d|3[01])\D{1,3}(?:19|20)\d{2}|(?:19|20)\d{2}-\d{2}-\d{2})$/.test(
    asDigits(text),
  );

/*
 * What is left of a number that the form masks. The stars come out as anything,
 * and the last four characters are digits still: "*kk_kk_9158", "x%.5067",
 * "wok 5067". With a box to itself (`alone`) it may be that far gone. In a line
 * of text the four hang on what was a mark: "SSN on Form 1040" is no such number.
 */
const STAR = "*\\u2022\\u25CF";
const LAST_FOUR = `[${GLYPHS}]{3}[^\\w\\s.,]?[${GLYPHS}](?![\\w-])`;
/* "wrx 44.5104": two of the stars may come out as digits behind others that did not. */
const ALONE = new RegExp(
  `^(?:(?:[^\\s\\d]{1,4} ){0,3}?[^\\s\\d]{0,8}|[^\\s\\d]{2,4}[- ]\\d\\d[-.])${LAST_FOUR}$`,
);
const IN_LINE = new RegExp(
  `^(?:[^\\s\\d]{1,4} ){0,2}?(?=\\S*[${STAR}_%+^~#]|[xk]+[-.])[^\\s\\d]{1,9}${LAST_FOUR}`,
  "i",
);
/* In a box, enough of the stars themselves will do: "**k _**_2Q5q1". */
const STARRED = new RegExp(`^(?=.*\\d)(?:\\S* ?[${STAR}_%+^~#]){3}\\S{0,8}$`);
const OF_A_PLACE = /\b(?:form|rev|box|copy|page|line|omb|pub|apt|suite|ste|unit|room|floor)\b/i;
const YEAR = /^\W*(?:[a-z]+ )*(?:19|20)\d{2}$/i;
export function maskedIn(text: string, alone: boolean): string | undefined {
  if (alone && text.length < 20 && STARRED.test(text)) return text;
  const raw = (alone ? ALONE : IN_LINE).exec(text)?.[0];
  if (!raw || digitCount(raw) < 3 || OF_A_PLACE.test(raw) || YEAR.test(raw)) return undefined;
  return raw;
}
/* The same with no label, where the marks still stand in their two groups. */
const STARS = new RegExp(
  `(?<![\\w*])(?=[^\\d\\n]*[${STAR}xk])(?:[${STAR}xkh#%+_~]{1,3}[-_. ~:]{1,2}){2}${LAST_FOUR}`,
  "gi",
);

/*
 * A code of letters and digits joined by dashes ("LMCC-STU-9482731"). Its label may
 * be lost as well, and nothing else is written so but a date and a form's name.
 */
const CODE =
  /(?<![\w$/-]|\d\.)(?:[A-Z]{2,}-[A-Z]{2,} \d{6,}|[A-Z\d]+(?: ?\|?-\|? ?[A-Z\d]+)+(?:[a-z]\w*)?)(?![\w/])/g;
const DATED = /\b(?:JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC)[A-Z]*\b/;
/* A form's name, a year, and the number that the OMB gave a form. */
export const FORMS =
  /(?<!\d)(?:(?:1545|0960)-\d{1,4}|19\d\d|20\d\d|10(?:40|65|95|98|99)|1120|5498|8949)(?!\d)/g;
const isOwn = (raw: string) => digitCount(raw.replace(FORMS, "")) > 3;
const isCode = (raw: string) =>
  /[A-Z]/.test(raw) && raw.includes("-") && digitCount(raw) > 4 && isOwn(raw) && !DATED.test(raw);

/* A group of a number: its place, and its digits without the specks in it. Any other word parts two numbers. */
interface Group {
  start: number;
  end: number;
  core: string;
}
export const MARKS = "-\\u2013\\u2014~=_:|\\u2022\\u00B7\\u00AB\\u00BB";
const MARK = new RegExp(`[${MARKS}]`);
const PIECE = new RegExp(`[^\\s${MARKS}]+`, "g");
const JOIN = new RegExp(`^ ?[${MARKS}'\`*"]{0,2} ?$`);

function groupsIn(text: string): Array<Group | undefined> {
  return [...text.matchAll(PIECE)].map(({ 0: piece, index }) => {
    const word = text.slice(0, index).match(/\S*$/)![0] + text.slice(index).match(/^\S*/)![0];
    const start = index + Math.max(0, piece.search(/[\w$\u00A7&?/]/));
    /* "58?-62-1337", but no mark after the number. */
    const isLast = /^(?:\s|$)/.test(text.slice(index + piece.length));
    const end = index + piece.replace(isLast ? /[^\w$\u00A7&]+$/ : /[^\w$\u00A7&?/]+$/, "").length;
    const core = text.slice(start, end).replace(/[^\w$\u00A7&?/]/g, "");
    /* "SGl-5520075": letters alone are a group of the number that they are joined to, but not in "HSA-5520075". */
    const isPart = /\d/.test(core) || (/\d/.test(word) && /[^A-Z]/.test(core));
    /* One stroke in a number with a dash may be a 7. Any other parts a date or a fraction. */
    const isParted = word.includes("/") && (word.split("/").length > 2 || !MARK.test(word));
    const isTime = /^\W*\d{1,2}:\d{2}(?!\d)/.test(word);
    const isNone = isParted || isTime || isAmount(word) || /\d,\d{3}(?!\d)/.test(piece);
    return isGlyphs(core) && isPart && !isNone ? { start, end, core } : undefined;
  });
}

/*
 * "Toas-11-8837", "S4q-II-8837": the first groups are guesses, and the four digits that every
 * form prints of an SSN are right.
 */
const TAILED = new RegExp(
  `(?<![\\w-])[^\\s-]{2,4}[-\\u2013][${GLYPHS}]{2}[-\\u2013]\\d{4}(?![\\w-])`,
  "g",
);

/* An SSN with at most one digit lost or added; "3-3-3" is an account as often. An EIN the same way. */
const PERSON = new Set(["3-2-4", "2-2-4", "3-1-4", "3-2-3", "4-2-4", "3-3-4", "3-2-5"]);
const BUSINESS = new Set(["2-7", "1-7", "2-6", "2-8", "3-7"]);
/* A telephone number, by the form of its area and its exchange. */
export const isPhone = (text: string) =>
  /^(?:1\W)?[2-9]\d{2}\W{0,2}[2-9]\d{2}\W?\d{4}$/.test(asDigits(text));

/* Nine digits that part at these places, and at others only with a space: "666-2 5-6681" at 3 and 5. */
function isSplit(lengths: number[], marks: number, ...places: number[]): boolean {
  let at = 0;
  const ends = lengths.map((length) => (at += length));
  return at === 9 && marks <= places.length && places.every((place) => ends.includes(place));
}

export interface Shape {
  kind: Kind;
  start: number;
  end: number;
  /* How many groups it is written in. */
  groups: number;
}

/* `apart`: no other number stands beside these groups, so spaces are enough to join them. */
function shapeOf(text: string, groups: Group[], apart: boolean): Shape | undefined {
  const [{ start }, { end }] = [groups[0], groups.at(-1)!];
  const raw = text.slice(start, end);
  const shape = (kind: Kind): Shape => ({ kind, start, end, groups: groups.length });
  const cores = groups.map(({ core }) => core);
  if (digitCount(raw) < 6 || isDate(raw) || !isOwn(asDigits(raw))) return undefined;
  const lengths = cores.map((core) => core.length);
  const form = lengths.join("-");
  const between = groups.slice(1).map((group, index) => text.slice(groups[index].end, group.start));
  const marks = between.filter((each) => MARK.test(each)).length;
  if (apart || marks > 0) {
    const phone = form === "3-3-4" && isPhone(cores.join(""));
    if (isSplit(lengths, marks, 3, 5) || (PERSON.has(form) && !phone)) return shape("SSN");
  }
  if (!MARK.test(between[0])) return apart && form === "2-7" ? shape("EIN") : undefined;
  if (BUSINESS.has(form) || isSplit(lengths, marks, 2)) return shape("EIN");
  if (form === "5-4" && !stateBefore(text, start)) return shape("SSN");
  return undefined;
}

/*
 * Groups in no form at all: "621-447382", "H1-8826073". Seven characters that a digit is read
 * as, in groups that a mark joins, are most of someone's number, unless the form says that they
 * are a date, a telephone number, its own name or the end of an address.
 */
function restOf(text: string, groups: Group[]): Shape | undefined {
  const [{ start }, { end }] = [groups[0], groups.at(-1)!];
  const raw = text.slice(start, end);
  const isJoined = groups.slice(1).some((_, at) => MARK.test(text[groups[at].end]));
  const size = groups.reduce((sum, { core }) => sum + core.length, 0);
  const isOther =
    isDate(raw) ||
    isPhone(raw) ||
    /\d\) ?$/.test(text.slice(0, start)) ||
    stateBefore(text, start) ||
    !isOwn(asDigits(raw).replace(/[.,]/g, "")) ||
    /* A section of the regulations: "1.6050S-1". */
    /^\d{1,3}\.\d{3,4}[A-Z]?-/.test(raw);
  if (!isJoined || size < 7 || digitCount(raw) < 6 || isOther) return undefined;
  return { kind: "ID", start, end, groups: groups.length };
}

/*
 * The words with eight digits or more in a row, or as many characters that are
 * read for digits: an account, or an SSN without its dashes.
 */
const LONG = new RegExp(`[${GLYPHS}]{8,}`);
function longWords(text: string): Shape[] {
  return [...text.matchAll(/[^\s/]+/g)].flatMap(({ 0: word, index }): Shape[] => {
    const start = index + Math.max(0, word.search(/[\w$\u00A7&]/));
    const end = index + word.replace(/[^\w$\u00A7&]+$/, "").length;
    const raw = text.slice(start, end);
    /* Without the specks in it. A dash or a line between cells is none. */
    const core = raw.replace(/[.,'`*"^|]/g, "");
    const long = LONG.exec(core)?.[0] ?? "";
    /* "81.9297721": the dash of an EIN. No amount and no number of shares has seven decimals. */
    if (/^\d{2}\.\d{7}$/.test(raw)) return [{ kind: "EIN", start, end, groups: 1 }];
    /* "35847200": an amount that lost its comma and its point. */
    const cents = /^\d{6}00$/.test(core);
    /* A CUSIP has one letter before its digits at most: "PO1847293" is a preparer's number. */
    const isCusip = cusipValid(raw) && /^[A-Z\d]\d/.test(raw);
    if (digitCount(long) < 6 || isAmount(word) || cents || dateLike(raw) || isCusip) return [];
    const person = long === core && [8, 9, 11].includes(core.length);
    return [{ kind: person ? "SSN" : "ID", start, end, groups: 1 }];
  });
}

/* The numbers in one phrase that OCR may have misread, by their form alone. */
export function shapesIn(text: string): Shape[] {
  const groups = groupsIn(text);
  const found: Shape[] = [];
  const runs: Group[][] = [];
  for (let first = 0; first < groups.length; first += 1) {
    let best: { shape: Shape; last: number } | undefined;
    const run: Group[] = [];
    for (let last = first; last < groups.length && last - first < 9; last += 1) {
      const next = groups[last];
      if (!next || (run.length && !JOIN.test(text.slice(run.at(-1)!.end, next.start)))) break;
      run.push(next);
      const apart = !groups[first - 1] && !groups[last + 1];
      const shape = run.length > 1 && shapeOf(text, run, apart);
      if (shape) best = { shape, last };
    }
    if (run.length && !runs.at(-1)?.includes(run[0])) runs.push(run);
    if (!best) continue;
    found.push(best.shape);
    first = best.last;
  }
  const matches = (pattern: RegExp, kind: Kind): Shape[] =>
    [...text.matchAll(pattern)].map(({ 0: raw, index }) => ({
      kind,
      start: index,
      end: index + raw.length,
      groups: 1,
    }));
  const codes = matches(CODE, "ID").filter(({ start, end }) => isCode(text.slice(start, end)));
  const tailed = matches(TAILED, "SSN").filter(({ start, end }) => {
    const raw = text.slice(start, end);
    return !isDate(raw) && !DATED.test(raw.toUpperCase()) && isOwn(raw);
  });
  /* In this order, since the first to take a place has it. */
  const rest = runs.flatMap((run) => restOf(text, run) ?? []);
  return [...matches(STARS, "SSN"), ...found, ...codes, ...tailed, ...rest, ...longWords(text)];
}
