import { isTax as isTaxLabel, labelHits, type LabelClass } from "../redact/idEvidence";
import { labelFromPrint, type Found } from "../redact/idFields";
import { namedKind } from "../redact/idPrinted";
import { abaChecksumValid, Claims, read, ssaShapeValid } from "../redact/idText";
import { fieldKind, isMasked, type Kind } from "../redact/kinds";
import { boxesOf } from "./boxes";
import type { Layout, Phrase, PlacedWord } from "./layout";
import type { Edit, Span } from "./slips";
import {
  asDigits,
  digitCount,
  FORMS,
  GLYPHS,
  hasCents,
  isAmount,
  isDate,
  isGlyphs,
  isOddAmount,
  isPhone,
  maskedIn,
  POINTLESS,
  shapesIn,
} from "./slipShapes";

/*
 * Numbers that OCR misread. It takes a 6 for a G or a dash for a period, loses a
 * digit or adds one, and what is left no longer looks like an SSN to the rules
 * that hide one. Two things can be done about it:
 *
 * - "6G6-47-3826" beside the label of an SSN can only be 666-47-3826. The number
 *   is mended and marked unsure, because it goes on a tax form.
 * - "666-47-382" can't be mended, and eight digits of an SSN are as private as
 *   nine. It is hidden as it was read, and no field for an SSN takes it
 *   (`explicit: false`): the taxpayer has to give the number.
 *
 * A mended number is no longer than what was read, and spaces make up the rest, so
 * everything keeps its place in the layout.
 */

export interface MendedNumbers {
  edits: Edit[];
  /* What can't be mended, as spans of the layout's text. */
  hidden: Found[];
  /* Read badly, hidden or not. */
  unsure: Span[];
}

/* With more letters than this it is a word or a code. The limit is that of an earlier redaction tool. */
const MOST_LETTERS = 3;
const letterCount = (text: string) => text.match(/[A-Za-z]/g)?.length ?? 0;

type TaxKind = "SSN" | "ITIN" | "ATIN" | "EIN" | "TIN" | "RTN";
const KIND_OF: Partial<Record<LabelClass, Kind>> = {
  ssn: "SSN",
  itin: "ITIN",
  atin: "ATIN",
  ein: "EIN",
  tin: "TIN",
  rtn: "RTN",
  acct: "ACCT",
  id: "ID",
};
const isTax = (kind: Kind): kind is TaxKind => /^(?:SSN|[IA]?TIN|EIN|RTN)$/.test(kind);

/* What is no number, and a number under its label is something else. */
const IS_WORDS = /^(?:NAME|ORG|ADDR|CITY|EMAIL)$/;

/* Without the marks at its ends, but for those of a masked number. */
export function trimmed(text: string, start: number, end: number): Span {
  const raw = text.slice(start, end);
  const from = start + /^[^\w*\u2022\u25CF]*/.exec(raw)![0].length;
  return { start: from, end: Math.max(from, end - /[^\w]*$/.exec(raw)![0].length) };
}

/* The lines between the cells of a form, read as a letter or as a one: "666|47|3826", "66614713826". */
const CELLS = /^(\S{3})[|IlJ1!](\S{2})[|IlJ1!](\S{4})$/;
const LONE_LINE = /^[|IlJ!]$/;

/* The one number that the text can be, written as its kind usually is. */
function numberFrom(text: string, kind: TaxKind): string | undefined {
  if (letterCount(text) > MOST_LETTERS) return undefined;
  const groups = text.split(/[^\w|!]+|_/).filter((group) => group && !LONE_LINE.test(group));
  const joined = groups.join("").replace(CELLS, "$1$2$3");
  const number = asDigits(joined);
  if (!/^\d{9}$/.test(number) || (kind === "RTN" && !abaChecksumValid(number))) return undefined;
  if (kind === "RTN" || text.length < 10) return number;
  const business = kind === "EIN" || (kind === "TIN" && groups[0].length === 2);
  if (business) return `${number.slice(0, 2)}-${number.slice(2)}`;
  const written = `${number.slice(0, 3)}-${number.slice(3, 5)}-${number.slice(5)}`;
  return written.length > text.length ? number : written;
}

/* "***-**-9158" for what OCR made of the stars: whose number it is still shows. */
function maskFrom(text: string): string | undefined {
  const last = asDigits(text.slice(-4));
  if (!/^\d{4}$/.test(last) || text.length < 9 || isGlyphs(text.at(-5)!)) return undefined;
  return `${text.length < 11 ? "*****" : "***-**-"}${last}`;
}

/*
 * What the rules of redact/ read without help: nine digits, grouped as they are
 * printed, one of the SSA's claim numbers, a preparer's number.
 */
const CLEAN =
  /^(?:\d{3}([- ])\d{2}\1\d{4}(?:-?[A-Z]\d?)?|\d{3} +\d{2} +\d{4}|\d{2}-\d{7}|\d{9}|\d{3}-\d{6}|P\d{8})$/;
/*
 * Nine bare digits with no label are an amount to them, if no SSN has those. Here
 * they may be one misread, but no slip makes four zeros: "250000000". Under the label of a birth
 * date they are the date with its slashes lost or read as ones: "122712018".
 */
const isRead = (kind: Kind, raw: string, sure: boolean) =>
  isMasked(raw) ||
  (kind !== "DOB" &&
    CLEAN.test(raw) &&
    (sure || !/^\d{9}$/.test(raw) || ssaShapeValid(raw) || raw.endsWith("0000")));
/* The same for an account or another identifier: a word, or groups of digits. */
const WORDS = /^(?:[a-z\d]+(?:[-./][a-z\d]+)*|\d+(?: \d+)+)$/i;
/* "2U18", "s21": one letter in a group of digits, or a small one beside it. */
const ODD = /(?<![A-Za-z\d])(?:\d+[A-Za-z]\d+|[a-z]\d+|\d+[a-z])(?![A-Za-z\d])/;

/* With what is joined to it, and a piece that came off behind a digit: "PR-7849-201 g-AC". */
function wholeOf(text: string, { start, end }: Span): Span {
  const before = /[\p{L}\d-]*$/u.exec(text.slice(Math.max(0, start - 20), start))![0];
  const after = /^[\p{L}\d-]*(?: [\dbgloqsz]-[A-Z\d]{1,4}(?![\w-]))?/u.exec(
    text.slice(end, end + 20),
  )![0];
  return { start: start - before.length, end: end + after.length };
}

/* A form's name: "1099-INT", "SSA-1099". */
const FORM = /^(?:\d{3,4}-?[A-Z]{1,5}|[A-Z]{1,3}-?\d{1,4}[A-Z]?)$/i;

/* Whether a phrase starts at `at`: a value in a box of its own, not words of a line. */
const isBoxed = (text: string, at: number) =>
  /(?:^|\n) ?$| {2}$/.test(text.slice(Math.max(0, at - 2), at));

/* The words from `at` to the end of its line. `wide`: a column's space stands before it. */
function wordsAt(text: string, at: number) {
  const [line] = text.slice(at).split("\n", 1);
  return [...line.matchAll(/( *)(\S+)/g)].map(({ index, 1: space, 2: word }) => ({
    start: at + index + space.length,
    word,
    wide: index > 0 && space.length > 1,
  }));
}

/*
 * The number that starts at `at`, up to the end of its line: words with a digit in
 * them, as long as they can belong to one number, in a box also with something short
 * and unreadable between them ("478 hi -6152"). A state's code, a prefix or a speck
 * may come first. Cells of one number stand apart, and then its nine digits have to
 * come out even.
 */
function numberAt(text: string, at: number, kind: Kind): Span | undefined {
  const most = isTax(kind) ? 9 : 22;
  const words = wordsAt(text, at);
  if (/^(?:omb|cat|form|rev)\b/i.test(words[0]?.word)) return undefined;
  if (/^(?:[A-Z/]{1,6}|[^\d:]{1,3})$/.test(words[0]?.word)) words.shift();
  const mark = isBoxed(text, at) ? /^[^\d\s]{1,3}$/ : /^[^\w\s]$/;
  let [end, near, size] = [at, 0, 0];
  for (const [index, { start, word, wide }] of words.entries()) {
    /* "SSN: 666 47 3,826" */
    const isLast = isTax(kind) && size > 0 && size + digitCount(word) === most;
    const isPart = /\d/.test(word) && !(isAmount(word) && !isLast) && !isDate(word);
    const between = index > 0 && isTax(kind) && (mark.test(word) || isGlyphs(word));
    if (!(isPart || between) || size >= most || (wide && (!isTax(kind) || word.length > 7))) break;
    if (wide) near ||= end;
    if (isPart) end = start + word.length;
    if (isPart || (isGlyphs(word) && !LONE_LINE.test(word)))
      size += word.match(/[A-Za-z\d$]/g)?.length ?? 0;
  }
  if (near && size !== most) end = near;
  const start = words[0]?.start ?? at;
  const span = trimmed(text, start, end);
  const raw = text.slice(span.start, span.end);
  if (digitCount(raw) < 4 || FORM.test(raw)) return undefined;
  /* A short number is the rest of one only if it stands alone: "12500 Main St". */
  const alone = /^(?:$|\n| {2})/.test(text.slice(end)) && digitCount(raw) > 4;
  if (!isTax(kind)) return (alone || size >= 6) && !isPhone(raw) ? span : undefined;
  return (alone || size >= 7) && (size < 11 || isGlyphs(raw.replace(/\W/g, ""))) ? span : undefined;
}

/* What is left of a masked number at `at`: all there is up to the next column, or a part of a line. */
function maskedAt(text: string, at: number): Span | undefined {
  const [phrase] = text.slice(at).split(/ {2}|\n/, 1);
  const raw = maskedIn(phrase, isBoxed(text, at));
  return raw ? { start: at, end: at + raw.length } : undefined;
}

interface Place {
  kind: Kind;
  at: number;
}

/* What may stand between a label and its number in one line: "SSN. ", "no: ", "number (see instructions) ". */
const BETWEEN = /(?:\([^)\n]{0,30}\)|[^\w\n*]|(?:numbers?|num|id|is|n[a-z])\b)*/iy;
/* A word that OCR made of "number", before a long number: "Account marher 9447249 53". */
const UNKNOWN = /[a-z]{2,8}\W{1,3}(?=\S*\d{5})/iy;

/* Words that also stand by an amount: "Social security 24000", "4 Social security tax withheld". */
const OR_AMOUNT =
  /^(?:social security|social(?! sec)|soc sec|direct deposit)\b(?!\W*(?:number|no|num|#))/i;
const AMOUNT_LABEL =
  /^social(?: security)?$|social security (?:\w+ )*(?:wages?|tips|tax|benefits?|income|payments?)\b/;
/* Where a label says a number stands: right after it in the text, and in the box under it or beside it. */
function placesIn(layout: Layout): Place[] {
  const { text } = layout;
  const reading = read(text);
  const after = labelHits(reading, "").flatMap((hit): Place[] => {
    const kind = KIND_OF[hit.cls];
    if (OR_AMOUNT.test(reading.src.slice(hit.start, hit.end + 12))) return [];
    BETWEEN.lastIndex = reading.span(hit.start, hit.end).end;
    const between = BETWEEN.exec(text)![0];
    UNKNOWN.lastIndex = BETWEEN.lastIndex;
    const word = isTax(kind ?? "ID") ? "" : (UNKNOWN.exec(text)?.[0] ?? "");
    /* "account" alone is also a word: "your account 2024 summary". */
    const says = hit.cls !== "acct" || hit.numbered || /[a-z:#]/i.test(between + word);
    return kind && says ? [{ kind, at: BETWEEN.lastIndex + word.length }] : [];
  });
  const boxed = boxesOf(layout).flatMap(({ label, starts }): Place[] => {
    const context = labelFromPrint(label);
    /* With its number in the same phrase, "Firm's EIN: 84-1729356", it names no other. */
    if (digitCount(context) > 4 || AMOUNT_LABEL.test(context)) return [];
    const named = labelHits(read(context), "")
      .map(({ cls }) => cls)
      .filter(isTaxLabel)
      .at(-1);
    const kind = fieldKind(context) ?? (named && KIND_OF[named]) ?? namedKind(context);
    return kind && !IS_WORDS.test(kind) ? starts.map((at) => ({ kind, at })) : [];
  });
  return [...after, ...boxed];
}

interface Candidate extends Span {
  kind: Kind;
  /* A label says what it is, or its three groups say that it is an SSN. */
  sure: boolean;
}

/*
 * "4000 y 009100", "327 Employee 5.0468": a number in pieces, of which OCR was not sure. In so
 * few words nothing else is so far gone, but for a form's name and a year.
 */
const PIECE = new RegExp(`^\\W*(?:[${GLYPHS}]{2,7}|\\d\\.\\d{4})\\W*$`);
/* "Shares 12500 7850": two amounts. */
const WHOLE = /^\W*[1-9]\d+\W*$/;
function piecesIn({ words }: Phrase): Candidate[] {
  const parts = words.filter(
    ({ text, ocr, unsure }) =>
      ocr && unsure && PIECE.test(text) && digitCount(text) > 1 && !isAmount(text.replace(".", "")),
  );
  const [from, to] = [words.indexOf(parts[0]), words.indexOf(parts.at(-1)!)];
  const isCut = words.slice(from, to).some(({ text }) => /^(?:\p{L}|\d\.\d)$/u.test(text));
  if (!isCut && parts.every(({ text }) => WHOLE.test(text))) return [];
  const count = digitCount(asDigits(parts.map(({ text }) => text).join(" ")).replace(FORMS, ""));
  if (words.length > 5 || parts.length < 2 || count < 7 || count > 11) return [];
  return [{ kind: "ID", start: parts[0].start, end: parts.at(-1)!.end, sure: false }];
}

/* Every number that a label names, then those that only look like one. */
function candidatesIn(layout: Layout): Candidate[] {
  const { text } = layout;
  const named = placesIn(layout).flatMap(({ kind, at }): Candidate[] => {
    const masked = isTax(kind) && maskedAt(text, at);
    const span = masked || numberAt(text, at, kind);
    /* Only a person's number is masked. */
    return span ? [{ ...span, kind: masked && kind === "TIN" ? "SSN" : kind, sure: true }] : [];
  });
  const formed = layout.lines.flat().flatMap((phrase) =>
    shapesIn(text.slice(phrase.start, phrase.end)).map(({ kind, start, end, groups }) => ({
      kind,
      start: phrase.start + start,
      end: phrase.start + end,
      sure: groups > 2,
    })),
  );
  return [...named, ...formed, ...layout.lines.flat().flatMap(piecesIn)];
}

/* A CUSIP is public, and it has the letters and digits of an SSN misread. */
const cusipsIn = (layout: Layout): Span[] =>
  boxesOf(layout)
    .filter(({ label }) => /\bcusip\b/i.test(label))
    .flatMap(({ text, starts }) =>
      text.split("\n").map((line, row) => ({ start: starts[row], end: starts[row] + line.length })),
    );

/* "$1,017" at the foot or head of four amounts that have no sign: a 5 was read as one. */
function isLoneSign({ text, x1, y0, y1 }: PlacedWord, words: PlacedWord[]): boolean {
  /* With a 5 before them, three digits and a comma are no amount. */
  if (!/^\$\d{1,2}(?!\d)/.test(text)) return false;
  const column = words.filter(
    (word) =>
      Math.abs(word.x1 - x1) < y1 - y0 &&
      /\d[.,]\d/.test(word.text) &&
      isAmount(word.text) &&
      hasCents(word.text) === hasCents(text),
  );
  return column.length > 4 && column.filter((word) => word.text.includes("$")).length === 1;
}

/* No amount is hidden. One that is odd is marked, since its digits go on the return. */
function oddAmounts(layout: Layout, claims: Claims): { edits: Edit[]; unsure: Span[] } {
  const phrases = layout.lines.flat().filter(({ start, end }) => claims.free(start, end));
  const words = phrases.flatMap((phrase) => phrase.words);
  const cents = words.some(({ text }) => hasCents(text));
  return {
    edits: phrases.flatMap(({ start, end }) => {
      const text = layout.text.slice(start, end);
      return POINTLESS.test(text) ? [{ start, end, text: text.replace(POINTLESS, "$1.$2") }] : [];
    }),
    unsure: words.filter((word) => isOddAmount(word.text, cents) || isLoneSign(word, words)),
  };
}

/* The numbers of a scanned page. What is `taken` already is something else, or was mended. */
export function numbersMended(layout: Layout, taken: ReadonlyArray<Span>): MendedNumbers {
  const claims = new Claims(layout.text.length);
  for (const { start, end } of [...cusipsIn(layout), ...taken]) claims.take(start, end);
  /* What a text layer says needs no mending, on a page that also has a picture. */
  for (const word of layout.lines.flat().flatMap(({ words }) => words)) {
    if (!word.ocr) claims.take(word.start, word.end);
  }
  const edits: Edit[] = [];
  const hidden: Found[] = [];
  const unsure: Span[] = [];
  for (const { kind, start, end, sure } of candidatesIn(layout)) {
    const raw = layout.text.slice(start, end);
    if (!claims.take(start, end) || isRead(kind, raw, sure)) continue;
    const masked = kind === "SSN" && digitCount(raw) < 5 ? maskFrom(raw) : undefined;
    const number = masked ?? (sure && isTax(kind) ? numberFrom(raw, kind) : undefined);
    if (number) {
      edits.push({ start, end, text: number });
      continue;
    }
    const whole = wholeOf(layout.text, { start, end });
    hidden.push({ kind, ...whole, explicit: false });
    /* An account number may well have letters: only odd marks and odd places say that it was misread. */
    const all = layout.text.slice(whole.start, whole.end);
    if (isTax(kind) || !WORDS.test(all) || ODD.test(all)) unsure.push(whole);
  }
  const amounts = oddAmounts(layout, claims);
  return { edits: [...edits, ...amounts.edits], hidden, unsure: [...unsure, ...amounts.unsure] };
}
