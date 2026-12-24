import { PARTIES } from "../redact/nameLabels";
import { isEverydayText } from "../redact/words";
import type { Page, Word } from "./page";

/*
 * The labels that name a number or a person, spelled right again after OCR: "Esployer
 * identification mmber", "TlN", "RE CIPIENT STIN". An account number has no
 * form of its own, so with its label misread nothing else gives it away.
 *
 * Only a whole label counts, never a word by itself, and the words change to what
 * the form prints, so nothing the model reads gets worse.
 */

/* Characters that OCR takes for each other, as one of them. */
const LOOKS: Record<string, string> = Object.fromEntries(
  ["i1l|!", "o0q", "s5$", "b8", "g69", "z2"].flatMap(([one, ...others]) =>
    others.map((other) => [other, one]),
  ),
);
const looks = (word: string) =>
  [...word.toLowerCase().replaceAll("rn", "m")].map((char) => LOOKS[char] ?? char).join("");

const NUMBERS = [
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
  "recipient's tin",
  "borrower's tin",
  "lender's tin",
  "payer's tin",
  "payee's tin",
  "filer's tin",
  "student's tin",
  "ssn",
  "tin",
  "ein",
  "itin",
  "ptin",
];
/* These are short, and "List name" and "Employer Name" have words of their own: a slip makes none. */
const NAMES = [
  "first name",
  "last name",
  "recipient's name",
  "borrower's name",
  "employee's name",
  "employer's name",
  "student's name",
  "your signature",
  "your occupation",
];
const LABELS = [...NUMBERS, ...NAMES].map((label) => ({
  words: label.split(" "),
  /* How they look without the possessive, and all of them in one. */
  likes: label.replaceAll("'s", "").split(" ").map(looks),
  whole: label.replace(/[ ']/g, ""),
  like: looks(label.replace(/[ ']/g, "")),
  isName: NAMES.includes(label),
}));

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
const PARTS = /^([("[{]*)(.*?)((?:['\u2019]s|\(s\))?[.,:;)\]"]*)$/i;
const coreOf = ({ text }: Word) => PARTS.exec(text)![2];

/* A third of a word's letters may be wrong, one of four, and none of "TIN", since there is an EIN. */
function isClose(wanted: string, printed: string): boolean {
  const slack = wanted.length < 4 ? 0 : Math.max(1, Math.floor(wanted.length / 3));
  return Math.abs(wanted.length - printed.length) <= slack && distance(wanted, printed) <= slack;
}

/* A label has three words at most, and OCR may cut one or two of them. */
const LONGEST = 5;

/* "PAYcE" is in capitals too. */
const isUpper = (text: string) =>
  text === text.toUpperCase() || (text.match(/\p{Lu}/gu)?.length ?? 0) > text.length / 2;
const inCase = (label: string, printed: string) => {
  if (isUpper(printed)) return label.toUpperCase();
  const first = printed[0] === printed[0].toUpperCase() ? label[0].toUpperCase() : label[0];
  return first + label.slice(1);
};

const isNext = (word: Word, next: Word | undefined) =>
  !!next && next.x0 > word.x0 && next.y0 < word.y1 && word.y0 < next.y1;

type Label = (typeof LABELS)[number];

/* Whether these words are the label's own, each like the one that stands there. */
const isEven = (own: Word[], { likes }: Label) =>
  own.length === likes.length && likes.every((each, at) => isClose(each, looks(coreOf(own[at]))));

/*
 * How many slips make these words of the label, if they can be it. They count over the whole of
 * it: a quarter of its letters where each word is still like its own, "Dale of birth", and an
 * eighth where OCR cut or joined them. A label of one word is short and has to look the same.
 */
function slipsIn(own: Word[], printed: string, label: Label): number | undefined {
  const { words, whole, like, isName } = label;
  const least = Math.abs(printed.length - whole.length);
  if (least > whole.length / 4) return undefined;
  const isOther = (word: Word) => {
    const letters = coreOf(word)
      .replace(/[^\p{L}]/gu, "")
      .toLowerCase();
    return isEverydayText(letters) && !whole.includes(letters);
  };
  if (isName && own.some(isOther)) return undefined;
  const isWhole = isEven(own, label);
  if (!isWhole && (words.length === 1 || own.length === words.length)) return undefined;
  const slack = words.length === 1 ? 0 : Math.floor(whole.length / (isWhole ? 4 : 8));
  const slips = least > slack ? least : distance(like, looks(printed));
  return slips > slack ? undefined : slips;
}

const lettersOf = (words: Word[]) =>
  words.map(({ text }) => text.replace(/[^\p{L}\d|!$]/gu, "")).join("");

/* The words as the form prints them: each by itself, or as one where they were cut or joined. */
function asPrinted(own: Word[], label: Label): Word[] {
  if (!isEven(own, label)) {
    const [first, last] = [own[0], own.at(-1)!];
    const [, before, printed] = PARTS.exec(first.text)!;
    const text = before + inCase(label.words.join(" "), printed) + PARTS.exec(last.text)![3];
    return [{ ...first, text, x1: last.x1 }];
  }
  return own.map((word, at) => {
    const [, before, printed, rest] = PARTS.exec(word.text)!;
    const bare = label.words[at].replace("'s", "");
    if (printed.toLowerCase() === bare) return word;
    const wanted = /^['\u2019]/.test(rest) ? bare : label.words[at];
    return { ...word, text: before + inCase(wanted, printed) + rest };
  });
}

/* The label that starts at `at`, over the words that make the most of it. */
function labelAt(words: Word[], at: number): { count: number; printed: Word[] } | undefined {
  const own: Word[] = [];
  const found = new Map<Label, { count: number; slips: number }>();
  for (const word of words.slice(at, at + LONGEST)) {
    if (!word.ocr || (own.length && !isNext(own.at(-1)!, word))) break;
    own.push(word);
    const [rest, printed] = [own.slice(1), lettersOf(own)];
    const printedRest = lettersOf(rest);
    for (const label of LABELS) {
      const slips = slipsIn(own, printed, label);
      if (slips === undefined || slips >= (found.get(label)?.slips ?? Infinity)) continue;
      /* "b Employer identification": the label starts one word on. */
      const later = slipsIn(rest, printedRest, label);
      if (later === undefined || later > slips) found.set(label, { count: own.length, slips });
    }
  }
  /* The first of the list, unless another is these same words with fewer slips. */
  const [first] = LABELS.flatMap((each) => found.get(each) ?? []);
  if (!first) return undefined;
  const alike = [...found].filter(([, { count }]) => count === first.count);
  const [label, { count }] = alike.reduce((one, other) =>
    other[1].slips < one[1].slips ? other : one,
  );
  return { count, printed: asPrinted(own.slice(0, count), label) };
}

/*
 * A party by how its letters look, with an e read as a c and a y as a v: "WINNcR", "Taxpaver".
 * A long one may have one slip more.
 */
const partyLike = (text: string) => looks(text).replaceAll("c", "e").replaceAll("v", "y");
const LIKES = PARTIES.map((party) => ({ party, like: partyLike(party) }));
const partyOf = (text: string) => {
  const own = partyLike(text);
  const [first, second] = LIKES.map(({ party, like }) => ({ party, slips: distance(like, own) }))
    .filter(({ slips }) => slips === 0 || (slips === 1 && own.length > 7))
    .sort((left, right) => left.slips - right.slips);
  return first && first.slips === second?.slips ? undefined : first?.party;
};
const POSSESSIVE = /s\W*$/i;

/*
 * The word "name" in every other label of one: "PAYEE'S narne", "Nane of proprietor", "Box 1.
 * Nane". "Narne" is no word; "nane" has to stand where a label says "name".
 */
function namesMended(words: Word[]): Word[] {
  const near = (at: number, step: 1 | -1) => {
    const [word, other] = [words[at], words[at + step]];
    return other && (step > 0 ? isNext(word, other) : isNext(other, word)) ? other.text : "";
  };
  const isName = (core: string, at: number) =>
    looks(core) === "name" ||
    (/^n/i.test(core) &&
      isClose("name", looks(core)) &&
      !isEverydayText(core) &&
      (POSSESSIVE.test(near(at, -1)) || /^\d\d?\.?$/.test(near(at, -1)) || near(at, 1) === "of"));
  const cores = words.map(coreOf);
  const names = cores.map((core, at) => !!words[at].ocr && isName(core, at));
  return words.map((word, at) => {
    if (names[at])
      return { ...word, text: word.text.replace(cores[at], inCase("name", cores[at])) };
    if (!word.ocr || !names[at + 1] || !near(at, 1) || !POSSESSIVE.test(word.text)) return word;
    const text = word.text.replace(
      /([\p{L}\d|!$]{4,}?)(s?)(?![\p{L}\d|!$])/giu,
      (all, one, ending) => {
        const party = partyOf(one);
        return party ? inCase(party, one) + ending : all;
      },
    );
    return { ...word, text };
  });
}

export function labelsMended(page: Page): Page {
  const words: Word[] = [];
  for (let at = 0; at < page.words.length;) {
    const label = labelAt(page.words, at);
    words.push(...(label?.printed ?? [page.words[at]]));
    at += label?.count ?? 1;
  }
  return { ...page, words: namesMended(words) };
}
