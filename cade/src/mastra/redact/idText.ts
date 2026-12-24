import { PLACEHOLDER_KINDS, PLACEHOLDER_YEAR } from "@openreturn/engine";

/*
 * How the ID matcher reads text: separators and digits made plain, what nobody
 * sees dropped, and every run of digits listed once with what joins it to
 * the run before. The rules (idMatcher.ts, idKnown.ts) work on that list, so a
 * long paste costs one pass, however many numbers it holds.
 */

/*
 * A token in the text ("[SSN-12]") stands for a number that is dealt with. Each
 * of its characters is read as this one, which is no letter, digit or space, so
 * its kind word is not a label for the next number and its index is not a
 * number. Lower case too: a token in a field's name. A longer index is no token
 * of ours, so "[SSN-666123456]" is still a number in brackets.
 */
export const TOKEN_CHAR = "\uE000";
const KINDS = PLACEHOLDER_KINDS.join("|");
const TOKEN = new RegExp(`\\[(?:${KINDS})-${PLACEHOLDER_YEAR}[1-9]\\d{0,3}[a-z]{0,2}\\]`, "gi");
const RUN = new RegExp(`\\d+|${TOKEN_CHAR}+`, "g");
/* After a value of a document that was hard to read. Cade asks the taxpayer to confirm it. */
export const UNSURE = " (?)";
/* A token's name without its brackets, as a model may copy it: "ACCT-1", "ssn 2". */
export const TOKEN_NAME = new RegExp(
  `^(?:${KINDS}|bank)[-_ ]?${PLACEHOLDER_YEAR}\\d{1,3}[a-z]?$`,
  "i",
);

/*
 * Dash, space and star look-alikes as ASCII, one character for one, so
 * offsets in the result are offsets in the original: an en dash, the minus sign,
 * a no-break or thin space, the bullets of a masked number (our own page shows
 * "•••-••-3826"). An em dash stays: it joins the
 * groups of a number (gapBetween), but next to one it is punctuation
 * ("666-12-3456\u2014that's it").
 */
export const plainText = (text: string) =>
  text
    .replaceAll(TOKEN_CHAR, " ")
    .replace(/[\u2010-\u2013\u2212\uFE58\uFE63\uFF0D]/g, "-")
    .replace(/[\u00A0\u2002-\u200A\u202F\u205F\u3000]/g, " ")
    .replace(/[\u2022\u25CF]/g, "*");

/*
 * What takes no place of its own: marks that join a line, break it or give its
 * direction, anywhere, and what is drawn over a digit (the digit keys of a phone are
 * emoji). An accent over a letter stays: it is a part of a name.
 */
const UNSEEN = String.raw`(?<=\p{Nd})[\p{Cf}\p{Mn}\p{Me}]+|\p{Cf}+`;
/* A space of no width is one between two words: the cells of a web table may have no other. */
const NO_WIDTH = String.raw`(?<=[\p{L}\p{N}])\u200B+(?=[\p{L}\p{N}(])`;
const UNSEEN_OR_DIGIT = new RegExp(`(${NO_WIDTH})|(${UNSEEN})|(?![0-9])\\p{Nd}`, "gu");
/* "٦": every script has its ten digits in a row, from zero. */
function valueOf(digit: string): string {
  const at = digit.codePointAt(0)!;
  let zero = at;
  while (/\p{Nd}/u.test(String.fromCodePoint(zero - 1))) zero -= 1;
  return String((at - zero) % 10);
}

/* A text without what nobody sees, with our digits; and where each character stood, if that changed any. */
function seen(text: string): { body: string; kept?: number[] } {
  if (!/[^\0-\x7f]/.test(text)) return { body: text };
  const kept: number[] = [];
  let from = 0;
  const keep = (to: number) => {
    for (; from < to; from += 1) kept.push(from);
  };
  const body = text.replace(UNSEEN_OR_DIGIT, (found, space?: string, unseen?: string, at = 0) => {
    keep(at);
    from = at + found.length;
    if (unseen) return "";
    kept.push(at);
    return space ? " " : valueOf(found);
  });
  if (body === text) return { body };
  keep(text.length);
  return { body, kept };
}

/* A number as a field or a comparison needs it: plain digits and dashes, nothing invisible. */
export const plainNumber = (value: string) =>
  plainText(seen(value).body).replace(/[\u2014\u2015]/g, "-");
/* The same for comparing: one space for many, small letters; and with no separators at all. */
export const spelling = (value: string) => plainNumber(value).replace(/\s+/g, " ").toLowerCase();
/* Account letters matter. A numeric suffix alone is a different account. */
export const compact = (value: string) => spelling(value).replace(/[-./_ ]/g, "");

/*
 * What joins a run of digits to the run before it: nothing ("" starts a chain),
 * a dash, another separator (. / _), one space, or wider white space (several
 * spaces, a tab, a line break) and the line between two cells. A dash or separator
 * may have a space each side.
 */
export type Gap = "" | "-" | "p" | " " | "w";

export interface Run {
  start: number;
  end: number;
  gap: Gap;
  /* A number that is a token already: it stands between the numbers around it and is not read again. */
  token: boolean;
}

export interface Reading {
  /* The context, a colon, then the text, made plain, with its tokens blanked. */
  src: string;
  /* Where the text starts in src. */
  from: number;
  runs: Run[];
  /* A span of src as a span of the original text. */
  span(start: number, end: number): { start: number; end: number };
  /* Where a place in the original text stands in src. */
  at(place: number): number;
}

function gapBetween(src: string, from: number, to: number): Gap {
  const length = to - from;
  if (length === 0 || length > 60) return "";
  const gap = src.slice(from, to);
  const tight = /^ ?([-\u2014\u2015./_]) ?$/.exec(gap);
  if (tight) return /[./_]/.test(tight[1]) ? "p" : "-";
  if (gap === " ") return " ";
  return /^\s*[-./_|]?\s*$/.test(gap) ? "w" : "";
}

export function read(text: string, context = ""): Reading {
  const prefix = context ? `${context}: ` : "";
  const { body, kept: positions } = seen(text);
  const src = plainText(prefix + body).replace(TOKEN, (token) => TOKEN_CHAR.repeat(token.length));
  const from = prefix.length;
  const runs: Run[] = [];
  let last = -1;
  for (const match of src.matchAll(RUN)) {
    const start = match.index;
    const end = start + match[0].length;
    const token = match[0][0] === TOKEN_CHAR;
    const gap = last < 0 || token ? "" : gapBetween(src, last, start);
    runs.push({ start, end, gap, token });
    last = token ? -1 : end;
  }
  const span = (start: number, end: number) => {
    if (!positions) return { start: start - from, end: end - from };
    const last = positions[end - 1 - from];
    /* A digit of some scripts is two characters long. */
    const length = text.codePointAt(last)! > 0xffff ? 2 : 1;
    return { start: positions[start - from], end: last + length };
  };
  const at = (place: number) =>
    from + (positions ? positions.filter((each) => each < place).length : place);
  return { src, from, runs, span, at };
}

export interface Value {
  start: number;
  end: number;
  raw: string;
}

/* A word of letters and digits joined by single dashes, or digit groups joined by single spaces. */
const WORD = /[a-z0-9]+(?:-[a-z0-9]+)*/iy;
const GROUPS = /\d{2,6}(?: \d{2,6}){1,4}(?:-\d+)?(?!\w|-\d)/y;

/*
 * The word that starts at `at`, whole, as a possible account number or labeled
 * identifier: a value is never cut into a clear part and a token. Not a word
 * that goes on as a date, a decimal, a grouped amount or a rate ("12/31/2024",
 * "1,200", "5 percent"). A slash after a longer number joins no date.
 * `afterDash`: a dash before it parts it from a whole number.
 */
export function valueAt(src: string, at: number, afterDash = false): Value | undefined {
  if ((afterDash ? /[a-z0-9]/i : /[a-z0-9-]/i).test(src[at - 1] ?? "")) return undefined;
  GROUPS.lastIndex = at;
  WORD.lastIndex = at;
  const raw = (GROUPS.exec(src) ?? WORD.exec(src))?.[0];
  if (!raw || !/\d/.test(raw)) return undefined;
  const end = at + raw.length;
  if (raw.length <= 4 && /^\/\d/.test(src.slice(end, end + 2))) return undefined;
  if (/^(?:[.,]\d|%|\s*(?:percent|dollars?|usd|bucks)(?![a-z]))/i.test(src.slice(end, end + 10))) {
    return undefined;
  }
  return { start: at, end, raw };
}

/*
 * A number the SSA has issued or could (not area 000, group 00 or serial 0000):
 * what tells nine bare digits from an amount. A number written as an SSN or
 * called one is covered without it, since eight of its digits may be right. 666
 * and 9xx stay: covered on purpose.
 */
export function ssaShapeValid(digits: string): boolean {
  return digits.slice(0, 3) !== "000" && digits.slice(3, 5) !== "00" && digits.slice(5) !== "0000";
}

/* An SSN-shaped number by its digits: ITIN middle ranges, the ATIN's 93, else SSN. */
export function ssnFamilyKind(digits: string): "SSN" | "ITIN" | "ATIN" {
  if (digits[0] !== "9") return "SSN";
  const middle = Number(digits.slice(3, 5));
  if (middle === 93) return "ATIN";
  const itin =
    (middle >= 50 && middle <= 65) ||
    (middle >= 70 && middle <= 88) ||
    (middle >= 90 && middle <= 92) ||
    middle >= 94;
  return itin ? "ITIN" : "SSN";
}

/* The ABA routing-number checksum: 3, 7, 1 weights, a multiple of 10. */
export function abaChecksumValid(digits: string): boolean {
  if (!/^\d{9}$/.test(digits)) return false;
  const weights = [3, 7, 1, 3, 7, 1, 3, 7, 1];
  const total = weights.reduce((sum, weight, index) => sum + weight * Number(digits[index]), 0);
  return total % 10 === 0;
}

/* Whether a list of sales stands here, as a 1099-B or a broker has it: its head is some way above. */
const SALES = /\bcusip\b|\bdate sold\b[^]*\bproceeds\b|\bproceeds\b[^]*\bdate sold\b/i;
export const inSales = (src: string, start: number) =>
  SALES.test(src.slice(Math.max(0, start - 6000), start));

/* A CUSIP by its check digit: the public number of a security, nine digits and letters. */
export function cusipValid(cusip: string): boolean {
  if (!/^[0-9A-Z*@#]{8}\d$/.test(cusip)) return false;
  const sum = [...cusip.slice(0, 8)].reduce((total, char, index) => {
    const value = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ*@#".indexOf(char) * (index % 2 ? 2 : 1);
    return total + Math.floor(value / 10) + (value % 10);
  }, 0);
  return (10 - (sum % 10)) % 10 === Number(cusip[8]);
}

/* Written as an amount: a dollar sign or "USD" before, cents or a money word after, or a decimal's tail. */
export function writtenAsAmount(src: string, start: number, end: number): boolean {
  if (/(?:\$|usd)\s*$/i.test(src.slice(Math.max(0, start - 5), start))) return true;
  if (src[start - 1] === "." && /\d/.test(src[start - 2] ?? "")) return true;
  return /^(?:\.\d{1,2}(?!\d)|\s*(?:dollars?|usd|bucks)(?![a-z]))/i.test(src.slice(end, end + 12));
}

/* An eight-digit date: "20240115", "01152024". */
const MONTH_DAY = "(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\\d|3[01])";
const YEAR = "(?:19[2-9]|20[0-4])\\d";
const DATE = new RegExp(`^(?:${YEAR}${MONTH_DAY}|${MONTH_DAY}${YEAR})$`);
export const dateLike = (digits: string) => DATE.test(digits);

/* A filename often joins a form and a tax ID with underscores or dashes. */
export function filenameAt(src: string, end: number): boolean {
  return /^(?:[-_.][\w.-]*)?\.(?:pdf|png|jpe?g|tiff?|heic|webp|csv|txt)\b/i.test(
    src.slice(end, end + 100),
  );
}

/*
 * Which characters of a text are already part of a match. Rules run from the
 * surest to the least sure and a later one never overlaps an earlier one.
 */
export class Claims {
  private readonly taken: Uint8Array;
  constructor(length: number) {
    this.taken = new Uint8Array(length);
  }
  free(start: number, end: number): boolean {
    for (let index = start; index < end; index += 1) if (this.taken[index]) return false;
    return true;
  }
  take(start: number, end: number): boolean {
    if (!this.free(start, end)) return false;
    this.taken.fill(1, start, end);
    return true;
  }
}
/* Nine digits that no label calls anything, in such a list: what was sold, and nobody's number. */
export const isSold = (src: string, start: number, end: number) =>
  cusipValid(src.slice(start, end)) && inSales(src, start);
