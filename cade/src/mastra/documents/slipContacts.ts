import { dateOf } from "../redact/dates";
import { walk } from "../redact/grid";
import { type Found, labelFromPrint } from "../redact/idFields";
import { KINDS } from "../redact/kinds";
import { phoneDigits, publicLine } from "../redact/phones";
import { type Layout, rowsOn } from "./layout";
import type { Page, Word } from "./page";
import { asDigits, digitCount, GLYPHS, MARKS } from "./slipShapes";

/*
 * Phone numbers, email addresses and dates that OCR misread. "O4/l2/1982" and
 * "(720} 555-O101" can be only one thing: they are mended and marked unsure, so
 * that the taxpayer is asked. What can't be mended ("720-555-010") is hidden as it
 * was read beside its label, and its own field refuses it (redact/kinds.ts).
 *
 * A birth date that can't be mended is found by the rules for every other one
 * (redact/dates.ts, MISREAD), because its label may stand at the head of a table.
 */

const GLYPH = "[\\dOoQDIil|!ZzSsGB]";
/* The same with letters that may be one of two digits: enough to hide a value, and not to mend it. */
const LOOSE = `[${GLYPHS}|!]`;

/* Each with whatever marks a scan leaves around it: "O4/l2/1982", "7Z0-555-0101", "(720}555-O101". */
const DATE = new RegExp(
  `^(\\W*)(${GLYPH}{1,2}([-/])${GLYPH}{1,2}\\3(?:${GLYPH}{4}|${GLYPH}{2})|${GLYPH}{4}-${GLYPH}{1,2}-${GLYPH}{1,2})(\\W*)$`,
);
const PHONE = new RegExp(`^((?:[1Il][-.])?${GLYPH}{3}[-.]${GLYPH}{3}[-.]${GLYPH}{4})(\\W*)$`);
const AREA = new RegExp(`^[({[](${GLYPH}{3})[)}\\]]$`);
const AFTER_AREA = new RegExp(
  `^(?:[({[](${GLYPH}{3})[)}\\]])?(${GLYPH}{3}[-.\u2013]${GLYPH}{4})(\\W*)$`,
);
/* A digit lost: a form prints 06/02 or 6/2, and 1982-06-02. */
const UNEVEN = /^(?:0\d\D\d\D|\d\D0\d\D|\d{4}-(?:\d-|\d\d-\d$))/;
/* "D0B", "poB", and no post office's "POB". */
const DOB = /^(?:[Dd0O][0oOQ][Bb86]|p[oO0]B)(?=[.:]?$)/;
/* One address in four is read wrong with no sign of it, an I for an l or a g for a q, so all are marked. */
const ADDRESS = /\S@\S/;

/* The word as it was printed, when it can be read in one way only; the same word when it reads well. */
function mendedWord(word: Word, before?: Word, next?: Word): Word {
  const { text } = word;
  const changed = (own: string): Word =>
    own === text ? word : { ...word, text: own, unsure: true };
  const [, lead, date, , end] = DATE.exec(text) ?? [];
  if (date && digitCount(date) > 3) {
    const day = asDigits(date);
    const isDay = dateOf(day)?.readings.length && !UNEVEN.test(day);
    return isDay ? changed(lead + day + end) : { ...word, unsure: true };
  }
  const [, area] = AREA.exec(text) ?? [];
  if (area && AFTER_AREA.test(next?.text ?? "")) return changed(`(${asDigits(area)})`);
  const [, phone, after] = PHONE.exec(text) ?? [];
  if (phone && digitCount(phone) > 5) return changed(asDigits(phone) + after);
  const [, code, rest, tail] = AFTER_AREA.exec(text) ?? [];
  if (rest && digitCount(rest) > 3 && (code || (before && AREA.test(before.text)))) {
    return changed((code ? `(${asDigits(code)})` : "") + asDigits(rest) + tail);
  }
  if (DOB.test(text)) return { ...word, text: text.replace(DOB, "DOB") };
  return ADDRESS.test(text) ? { ...word, unsure: true } : word;
}

/* The page with what OCR misread in these mended where that can be done. */
export function contactsMended(page: Page): Page {
  const words = page.words.map((word, index) =>
    word.ocr ? mendedWord(word, page.words[index - 1], page.words[index + 1]) : word,
  );
  return { ...page, words };
}

/* After a phone's label: digits and what OCR makes of them, in groups, and never half of a longer word. */
const PHONE_LABEL =
  /(?<![a-z])(?:(?:tele|cell)?phones?|tel|cell|mobile|fax|ph)(?![a-z])\.?(?: ?(?:numbers?|no|num)(?![a-z])\.?)?[ :.#_-]*/gi;
const PHONE_LIKE = new RegExp(
  `^[+({[]{0,2} ?${LOOSE}{1,4}(?: ?[)}\\]]{0,2} ?[-./]{0,2} ?${LOOSE}{1,5}){1,5}(?![\\p{L}\\d%$]|[.,/-]\\d)`,
  "u",
);
/* Nothing is wrong with these: contacts.ts finds them. */
const WELL_READ =
  /^(?:(?:\+?1[-. ]{1,2})?(?:\(\d{3}\) ?|\d{3}[-. /]?)\d{3}[-. ]?\d{4}|\+[02-9][\d ().-]+|[^\s@]+@(?:[^\s@.]+\.)+[a-z]{2,})$/i;
function phoneIn(text: string): string | undefined {
  const [value] = PHONE_LIKE.exec(text) ?? [];
  if (!value || digitCount(value) < 6 || WELL_READ.test(value)) return undefined;
  const digits = phoneDigits(asDigits(value));
  return digits.length < 14 && !publicLine(digits) ? value : undefined;
}

const EMAIL_LABEL = /(?<![a-z])e-?ma[il1]{2}(?: ?address(?:es)?)?(?![a-z])[ :.=_-]*/gi;
const ENDING = "(?:com|c0m|corn|con|net|org|edu|gov|us|io|co|example)(?![\\p{L}\\d])";
/* An address that lost its sign, has another in its place, or is parted: up to its ending, around its sign, or one word. */
const EMAIL_LIKE = [
  new RegExp(`^[^\\s:]+(?: [^\\s:]+){0,2}? ?[.,] ?${ENDING}(?: [a-z]{1,2}$)?`, "iu"),
  /^[^\s:]*(?: [^\s:]+)? ?[@\u00A9\u00AE](?: ?[^\s:]+)?(?: [\w.]{1,12}$)?/u,
  /^(?=[^\s:]{8})[\p{L}\d]+[._\d][\p{L}\d._-]*[\p{L}\d]/u,
];
const WEB = /^http|\bwww\./i;
function emailIn(text: string): string | undefined {
  const value = EMAIL_LIKE.map((like) => like.exec(text)?.[0]).find(Boolean);
  return value && !WEB.test(value) && !WELL_READ.test(value) ? value : undefined;
}

/*
 * An address with no label near: in two or three parts ("rpember ton@nwp .example.com",
 * "dana. reyes@…"), with another sign, or with no dot after it.
 */
const PARTED = new RegExp(
  `(?:(?:^|(?<= ))(?!(?:e-?mail|contact|at|or|to|via|and|by) )(?:[\\w%+-]+[._-]|(?<=^)[a-z][a-z\\d]*) )?` +
    `[\\w.%+-]+ ?[@\\u00A9\\u00AE] ?[\\w-]+(?: ?\\.[\\w-]+)* ?\\. ?${ENDING}|\\b\\w+[._][\\w.+-]+@[a-z][\\w-]{3,}|\\b[a-z][\\w.+-]+@[\\w-]+${ENDING}`,
  "gu",
);

/*
 * A phone number by its form alone, for a payer's in a box of several lines or one
 * in a sentence: three groups of three, three and four, a digit more or less, or
 * parted by a space. The first is in brackets, or dashes, or what OCR made of them, stand
 * between them.
 * With dashes, three, two and four are an SSN's groups, and two, three and four may
 * be a state's tax number.
 */
const groupOf = (least: number, most: number) =>
  `(${LOOSE}(?: ?${LOOSE}){${least - 1},${most - 1}})`;
const DASH = `[${MARKS}.]`;
const PHONE_SHAPE = new RegExp(
  "(?<![\\w$.,/-])(?:1 ?[-.]? ?)?" +
    `(?:[({[]{1,2} ?${groupOf(2, 4)} ?[)}\\]]{0,2} ?${DASH}? ?|${groupOf(2, 4)} ?([)}\\]]|${DASH}{1,2}) ?)` +
    `${groupOf(2, 4)} ?(${DASH}{0,2}) ?${groupOf(3, 5)}(?![\\w/-]|[.,]\\d)`,
  "g",
);
/* "612555-0184": a dash lost. */
const RUN_TOGETHER =
  /(?<![\w$.,/-])[2-9]\d{2}(?:[2-9]\d{2}[-.]|[-.][2-9]\d{2})\d{4}(?![\w%/-]|[.,]\d)/g;
function phonesIn(text: string): Array<{ start: number; value: string }> {
  const joined = [...text.matchAll(RUN_TOGETHER)].map((match) => ({
    start: match.index,
    value: match[0],
  }));
  const grouped = [...text.matchAll(PHONE_SHAPE)].flatMap((match) => {
    const [value, bracketed, dashed, mark, middle, dash, last] = match;
    const groups = [bracketed ?? dashed, middle, last];
    const [one, two, three] = groups.map((group) => group.replace(/ /g, "").length);
    const slips = Math.abs(one - 3) + Math.abs(two - 3) + Math.abs(three - 4);
    /* Behind an area code in brackets the ten digits count, and with no dash after the exchange all seven. */
    const isBehind = dash ? Math.abs(one + two + three - 10) < 2 : two + three === 7;
    /* No area code and no exchange starts with 0 or 1. */
    const isTax =
      !bracketed &&
      !/[)}\]]/.test(mark) &&
      (two === 2 || /^[01]/.test(dashed) || (one === 2 && /^[01]/.test(middle)));
    const digits = groups.every((group) => digitCount(group) > 0) && digitCount(value) > 5;
    /* A clean one is left to contacts.ts, which takes it for a number where "%" follows. */
    const isClean = WELL_READ.test(value) && text[match.index + value.length] !== "%";
    const isPhone = (bracketed ? isBehind : dash && slips < 2) && !isTax && digits && !isClean;
    return isPhone ? [{ start: match.index, value }] : [];
  });
  return [...joined, ...grouped];
}

/*
 * What is no phone number and no address any more, and stands where a label says
 * that one does, after it, beside it or under it, or still has the form of one.
 */
export function misreadContacts(layout: Layout): Found[] {
  const { text, lines } = layout;
  const found: Found[] = [];
  const add = (kind: "PHONE" | "EMAIL", start: number, value?: string, explicit = true) => {
    if (value) found.push({ kind, start, end: start + value.length, explicit });
  };
  const rows = rowsOn(layout);
  for (const [row, line] of lines.entries()) {
    for (const [index, { start, end, words }] of line.entries()) {
      if (!words.some((word) => word.ocr)) continue;
      const own = text.slice(start, end);
      const beside = rows[row][index - 1];
      const above = walk(rows, row, rows[row][index], -1).next().value?.cell;
      for (const [kind, label, valueIn] of [
        ["PHONE", PHONE_LABEL, phoneIn],
        ["EMAIL", EMAIL_LABEL, emailIn],
      ] as const) {
        const names = [beside, above].map((cell) => labelFromPrint(cell?.text ?? ""));
        if (names.some((name) => KINDS[kind].field.test(name))) add(kind, start, valueIn(own));
        for (const { 0: name, index: at } of own.matchAll(label)) {
          const from = at + name.length;
          add(kind, start + from, valueIn(own.slice(from)));
        }
      }
      for (const phone of phonesIn(own)) add("PHONE", start + phone.start, phone.value, false);
      for (const { 0: value, index: at } of own.matchAll(PARTED)) {
        if (!WELL_READ.test(value)) add("EMAIL", start + at, value);
      }
    }
  }
  return found;
}
