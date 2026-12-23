import type { Word } from "./page";
import { asDigits } from "./slipShapes";

/*
 * A value that a line of prose breaks in two is one value again: the part on the
 * next line moves up to the first. "… identification number 666 47" and "3826, in
 * connection with …" are no number to anyone who reads line by line, so half of
 * an SSN, or all of it, would be sent to the model.
 *
 * A word goes on after its hyphen ("LN-" and "208-7194", "tax-" and "exempt"), and
 * the groups of an SSN or an account number may part at a space. A column of
 * amounts is left alone: "500-" is how some statements print a loss.
 */

const height = ({ y0, y1 }: Word) => y1 - y0;

/* Whether a phrase of the next line can carry on the text of this one: no gap, the same size of print. */
function isClose(phrase: Word[], words: Word[]): boolean {
  const size = height(phrase[0]);
  const gap = words[0].y0 - phrase[0].y1;
  return Math.abs(height(words[0]) - size) < size / 5 && gap > -size / 2 && gap < 2 * size;
}
const isUnder = (phrase: Word[], words: Word[]) =>
  words[0].x0 < phrase.at(-1)!.x1 && phrase[0].x0 < words.at(-1)!.x1;

/* An SSN or an EIN that comes out whole, wherever it broke: "666-47" and "-3826", "84-291" and "7463". */
const isTaxId = (head: string, tail: string) =>
  /^\D?\d[\d-]*$/.test(head) &&
  /^[-\d]/.test(tail) &&
  /^\D?(?:\d{3}-\d{2}-\d{4}|\d{2}-\d{7})(?![\d-])/.test(head + tail);
const AMOUNT = /^\d{1,3}(?:,\d{3})+(?!\d)|^\d+\.\d\d(?!\d)/;
/*
 * Whether a word that ends in a hyphen goes on with this one: a word, a number in three
 * groups, or a number after the letters it starts with ("LN-"). Under "Interest income-"
 * a number is an amount, and joined it would read as a loss.
 */
function goesOn(head: string, tail: string): boolean {
  if (!/[\p{L}\d]-$/u.test(head) || !/^[\p{L}\d]/u.test(tail)) return false;
  if (/^\p{L}/u.test(tail)) return /\p{L}/u.test(head);
  if (/\p{L}/u.test(head)) return !/\p{Ll}-$/u.test(head) && !AMOUNT.test(tail);
  return /^\D?\d+-\d+-\d+(?!\d)/.test(head + tail);
}

/* What a word says, a letter that OCR took for a digit as that digit: "666 47" and "3B26". */
const said = ({ text, ocr }: Word) => (ocr && /\d/.test(text) ? asDigits(text) : text);
const text = (words: Word[]) => words.map(said).join(" ");

/* "Account number 0012 3456" and "7890 1234 was closed": how many groups go on, as long as those before. */
function accountLeft(phrase: Word[], next: Word[]): number {
  const [, groups] =
    /\b(?:account|acct|loan|policy)\b\D{0,20}(\d{3,6}(?: \d{3,6})+)$/i.exec(text(phrase)) ?? [];
  const size = groups?.indexOf(" ");
  if (!size || groups.split(" ").some((group) => group.length !== size)) return 0;
  const other = next.findIndex(
    (word) => !/^\d+\W?$/.test(said(word)) || said(word).match(/\d/g)!.length !== size,
  );
  return other < 0 ? next.length : other;
}

/* "SSN 66647" and "3826": digits with no dash are a tax ID only right after its label, and when all nine are there. */
const LABELED =
  /\b(?:ssn|tin|ein|itin|security (?:number|no\.?)|identification (?:number|no\.?))\W*(\d{1,8})$/i;
const isLabeled = (phrase: Word[], tail: string) => {
  const head = LABELED.exec(text(phrase))?.[1];
  return !!head && /^\d{9}(?!\w)/.test(head + tail);
};

/* How many words of the next line belong to the SSN that starts at the end of this one. */
function groupsLeft(phrase: Word[], next: Word[]): number {
  const ssn = /(?:^|\s)\d{3} \d{2} \d{4}(?!\d)\S*$/;
  if (/(?:^|\s)\d{3}( \d{2})?$/.test(text(phrase))) {
    const missing = /\d{3} \d{2}$/.test(text(phrase)) ? 1 : 2;
    if (ssn.test(text([...phrase, ...next.slice(0, missing)]))) return missing;
  }
  return 0;
}

/* The lines of a page, each a list of phrases, with every broken value whole on the line it starts on. */
export function unwrapped(rows: Word[][][]): Word[][][] {
  const out = rows.map((phrases) => phrases.map((words) => [...words]));
  out.forEach((phrases, index) => {
    for (const phrase of phrases) {
      if (phrase.length === 0) continue;
      const rest = (out[index + 1] ?? []).filter((each) => each.length > 0);
      const under = rest.find((words) => isUnder(phrase, words) && isClose(phrase, words));
      /* After the last phrase of a line, a tax ID may also go on at the left edge. */
      const isLast = phrase === phrases.at(-1) && rest[0]?.[0].x0 < phrase[0].x0;
      const next = under ?? (isLast ? rest[0] : undefined);
      if (!next || !isClose(phrase, next)) continue;
      const last = phrase.at(-1)!;
      const [head, tail] = [said(last), said(next[0])];
      if (isTaxId(head, tail) || isLabeled(phrase, tail) || (under && goesOn(head, tail))) {
        const marks = last.unsure || next[0].unsure ? { unsure: true as const } : {};
        phrase.splice(-1, 1, { ...last, ...marks, text: last.text + next[0].text });
        next.shift();
      } else {
        const place = { x0: last.x1, x1: last.x1, y0: last.y0, y1: last.y1 };
        const count = groupsLeft(phrase, next) || (under ? accountLeft(phrase, next) : 0);
        const groups = next.splice(0, count);
        phrase.push(...groups.map((word) => ({ ...word, ...place })));
      }
    }
  });
  return out
    .map((phrases) => phrases.filter((words) => words.length > 0))
    .filter((row) => row.length > 0);
}
