import type { Page, Word } from "./page";

/*
 * The labels that name a number, spelled right again after OCR: "Esployer
 * identification mmber", "TlN", "sacial security number". An account number has no
 * form of its own, so with its label misread nothing else gives it away.
 *
 * Only a whole label counts, never a word by itself, and the words change to what
 * the form prints, so nothing the model reads gets worse.
 */

const LABELS = [
  "social security number",
  "social security",
  "employer identification",
  "taxpayer identification",
  "state identification",
  "identification number",
  "identifying number",
  "account number",
  "routing number",
  "control number",
  "policy number",
  "claim number",
  "loan number",
  "member number",
  "marketplace identifier",
  "telephone number",
  "phone number",
  "date of birth",
  "ssn",
  "tin",
  "ein",
  "itin",
  "ptin",
].map((label) => label.split(" "));

/* Characters that OCR takes for each other, as one of them. */
const LOOKS: Record<string, string> = Object.fromEntries(
  ["i1l|!", "o0q", "s5$", "b8", "g69", "z2"].flatMap(([one, ...others]) =>
    others.map((other) => [other, one]),
  ),
);
const looks = (word: string) => [...word.toLowerCase()].map((char) => LOOKS[char] ?? char).join("");

/* How many letters are wrong, missing or too many. */
function distance(left: string, right: string): number {
  let row = Array.from({ length: right.length + 1 }, (_, index) => index);
  for (const [at, char] of [...left].entries()) {
    const next = [at + 1];
    for (let index = 0; index < right.length; index += 1) {
      const swap = row[index] + (char === right[index] ? 0 : 1);
      next.push(Math.min(swap, row[index + 1] + 1, next[index] + 1));
    }
    row = next;
  }
  return row[right.length];
}

/* A word as read, between the punctuation around it, a possessive included. */
const PARTS = /^([("[]*)(.*?)((?:['\u2019]s|\(s\))?[.,:;)\]"]*)$/;
/* A short word has to look the same; a longer one may have a third of its letters wrong. */
function isWord(label: string, printed: string): boolean {
  const slack = label.length < 5 ? 0 : Math.floor(label.length / 3);
  if (Math.abs(label.length - printed.length) > slack) return false;
  const [left, right] = [looks(label), looks(printed)];
  return slack ? distance(left, right) <= slack : left === right;
}

const inCase = (label: string, printed: string) => {
  if (printed === printed.toUpperCase()) return label.toUpperCase();
  const first = printed[0] === printed[0].toUpperCase() ? label[0].toUpperCase() : label[0];
  return first + label.slice(1);
};

const isNext = (word: Word, next: Word | undefined) =>
  !!next && next.x0 > word.x0 && next.y0 < word.y1 && word.y0 < next.y1;

/* The words from `at` on as this label, if that is what they are. */
function asLabel(words: Word[], at: number, label: string[]): Word[] | undefined {
  const out: Word[] = [];
  for (const [index, wanted] of label.entries()) {
    const word = words[at + index];
    if (!word?.ocr || (index > 0 && !isNext(words[at + index - 1], word))) return undefined;
    const [, before, printed, rest] = PARTS.exec(word.text)!;
    if (!printed || !isWord(wanted, printed)) return undefined;
    const same = printed.toLowerCase() === wanted;
    out.push(same ? word : { ...word, text: before + inCase(wanted, printed) + rest });
  }
  return out;
}

export function labelsMended(page: Page): Page {
  const words = [...page.words];
  for (let at = 0; at < words.length; at += 1) {
    for (const label of LABELS) {
      const right = asLabel(words, at, label);
      if (!right) continue;
      words.splice(at, right.length, ...right);
      at += right.length - 1;
      break;
    }
  }
  return { ...page, words };
}
