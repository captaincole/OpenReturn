import type { Box } from "./blobs";
import { gapFor, settled } from "./marks";
import type { Letter, Print } from "./ocr";
import { center, markBetween, type Mask, maskIn, type Strokes } from "./strokes";

/*
 * What a number says when it was read more than once: the digits that most looks agree
 * on, with the points and commas between them, and whether to ask the taxpayer.
 */

export interface Looks {
  /* The words of the page that these looks take the place of. */
  first: Print[];
  /* The same print read with the page and then by itself: two times, or four when two did not agree. */
  looks: Print[][];
  /* The digits that a masked number shows, read without its stars. */
  shown?: Print[];
  strokes?: Strokes;
  /* A word stands right beside it: "9545 Quail Hollow Rd". */
  isInText?: boolean;
}

export type Judged = Print & { unsure?: true };

type Said = { text: string };
export const hasDigit = ({ text }: Said) => /\d/.test(text);
export const textOf = (words: Said[]) => words.map(({ text }) => text).join(" ");
export const digitsOf = (words: Said[]) => textOf(words).replace(/\D/g, "");
/* The words of a number that has letters: PCC-STU-104. */
const lettersOf = (words: Said[]) =>
  textOf(words.filter((word) => hasDigit(word) && /[A-Za-z]/.test(word.text)))
    .replace(/[^A-Za-z0-9]/g, "")
    .toUpperCase();

export const boxOf = (boxes: Box[]): Box => ({
  x0: Math.min(...boxes.map(({ x0 }) => x0)),
  y0: Math.min(...boxes.map(({ y0 }) => y0)),
  x1: Math.max(...boxes.map(({ x1 }) => x1)),
  y1: Math.max(...boxes.map(({ y1 }) => y1)),
});

/* How sure a look is of what it says as a whole, and of its digits alone: a scrap beside a number is no doubt of it. */
const leastOf = (words: Print[], test: RegExp) =>
  Math.min(100, ...words.filter(({ text }) => test.test(text)).map(({ sure }) => sure));
const sureOf = (words: Print[]) => leastOf(words, /[\p{L}\p{N}]/u);
const sureOfDigits = (words: Print[]) => leastOf(words, /\d/);

/* A look that is less sure than this says nothing, for or against. */
const WORTHLESS = 20;
/* When no look is surer than this, all of them guess. */
const GUESS = 50;
/* One look that is this sure and says something else is reason to ask. */
const STRONG = 75;
/* Of the looks that say anything, the share that has to agree: three of four. */
const MOST = 0.7;

/* A line of the form beside a number is read as a 1, and the look that is right is often the least sure of itself. */
const isEndOne = (own: string, other: string) =>
  !!other && (own === `1${other}` || own === `${other}1`);

/* The same line where every look takes it for a 1: its ink is thinner than a digit's, or it stands out above and below them. */
const LINE = { width: 0.2, height: 1.25 };
function isLineRead(words: Print[], { ink, size }: Strokes): boolean {
  const digits = words.flatMap(({ letters }) => letters).filter(({ text }) => /\d/.test(text));
  return [digits[0], digits.at(-1)!].some(({ text, x0, x1 }) => {
    const edge = LINE.width * size;
    const isIn = (place: number) => place > x0 - edge && place < x1 + edge;
    const inside = ink.filter((each) => center(each) > x0 - 1 && center(each) < x1 + 1);
    /* The side of a cell is one piece with the rest of it, so its middle is elsewhere. */
    const own = inside.length ? inside : ink.filter((each) => isIn(each.x0) || isIn(each.x1));
    if (text !== "1" || !own.length) return false;
    const box = boxOf(own);
    return box.x1 - box.x0 < edge || box.y1 - box.y0 > LINE.height * size;
  });
}

export function judged({ first, looks, shown, strokes, isInText }: Looks): Judged[] {
  const mask = strokes && maskIn(strokes);
  if (mask && shown?.length) return maskedBy(mask, shown);
  const read = looks.filter((each) => each.some(hasDigit) && sureOfDigits(each) > WORTHLESS);
  if (!read.length) return first.map((word) => ({ ...word, unsure: true }));
  const agreeing = (one: Print[]) => read.filter((each) => digitsOf(each) === digitsOf(one));
  const best = read.reduce((left, right) => {
    const more = agreeing(right).length - agreeing(left).length;
    return more > 0 || (more === 0 && sureOfDigits(right) > sureOfDigits(left)) ? right : left;
  });
  const own = agreeing(best);
  const { words, isPlain } = pointed(best, own, strokes, !isInText && !/\p{L}/u.test(textOf(best)));
  const isSure =
    isPlain &&
    own.length >= Math.max(2, MOST * read.length) &&
    own.some((each) => sureOfDigits(each) > GUESS) &&
    new Set(own.map(lettersOf)).size === 1 &&
    !read.some((each) => !own.includes(each) && sureOf(each) > STRONG) &&
    !looks.some((each) => isEndOne(digitsOf(best), digitsOf(each))) &&
    !(strokes && isLineRead(best, strokes));
  return words.map((word) => (isSure || !hasDigit(word) ? word : { ...word, unsure: true }));
}

/* A number of which only the last four digits are printed, and what stands beside it. */
function maskedBy({ text, box }: Mask, shown: Print[]): Judged[] {
  /* The dash before the digits may be so near that it was read with them. */
  const said = (words: Print[]) =>
    textOf(words)
      .replace(/ /g, "")
      .replace(/^[^\p{L}\p{N}]+/u, "");
  const count =
    shown.findIndex((_, at) => said(shown.slice(0, at + 1)).length >= 4) + 1 || shown.length;
  const [own, beside] = [shown.slice(0, count), shown.slice(count)];
  const isSure = /^\d{4}$/.test(said(own)) && sureOf(own) > GUESS;
  const stars = text.includes("-") ? text.replace(/-?$/, "-") : text;
  const word = { ...own[0], ...boxOf([box, ...own]), text: stars + said(own) };
  return [
    isSure ? word : { ...word, unsure: true },
    ...beside.map((each) => ({ ...each, unsure: true as const })),
  ];
}

/* A look letter by letter, with the spaces between its words. */
type Piece = Letter | " ";
const isDigit = (piece: Piece): piece is Letter => piece !== " " && /\d/.test(piece.text);
const piecesOf = (words: Print[]): Piece[] =>
  words.flatMap((word, at): Piece[] => (at ? [" ", ...word.letters] : word.letters));
const textIn = (pieces: Piece[]) =>
  pieces.map((each) => (each === " " ? each : each.text)).join("");
/* What stands between each digit and the next. */
const gapsOf = (words: Print[]) => textIn(piecesOf(words)).split(/\d/).slice(1, -1);

/* A space wider than this, in heights of a digit, parts two numbers. In type of one width a point has nearly as much around it. */
const SPACE = 1.6;

/* The best look, with the points and commas that all of them and the ink show. */
function pointed(
  best: Print[],
  own: Print[][],
  strokes: Strokes | undefined,
  isLone: boolean,
): { words: Print[]; isPlain: boolean } {
  const pieces = piecesOf(best);
  const places = pieces.flatMap((each, at) => (isDigit(each) ? [at] : []));
  const digits = places.map((at) => pieces[at] as Letter);
  const all = own.map(gapsOf);
  const read = gapsOf(best).map((gap, at) => {
    const [left, right] = [digits[at], digits[at + 1]];
    if (strokes && right.x0 - left.x1 > SPACE * strokes.size) return {};
    const after = textIn(pieces.slice(places[at + 1])).match(/^\d+/)![0].length;
    const ink = strokes && markBetween(strokes, center(left), center(right));
    return gapFor(
      gap,
      all.map((each) => each[at]),
      after,
      ink,
    );
  });
  const gaps = settled(digitsOf(best), read, isLone);
  const out = gaps.flatMap(({ mark }, at): Piece[] => {
    const [left, right] = [digits[at], digits[at + 1]];
    if (mark === undefined) return [...pieces.slice(places[at] + 1, places[at + 1]), right];
    return mark ? [{ text: mark, sure: right.sure, x0: left.x1, x1: right.x0 }, right] : [right];
  });
  const whole = [...pieces.slice(0, places[0] + 1), ...out, ...pieces.slice(places.at(-1)! + 1)];
  return { words: wordsOf(whole, best), isPlain: !gaps.some(({ isDoubtful }) => isDoubtful) };
}

function wordsOf(pieces: Piece[], from: Print[]): Print[] {
  const box = boxOf(from);
  const sure = sureOf(from);
  const words: Letter[][] = [[]];
  for (const each of pieces) {
    if (each === " ") words.push([]);
    else words.at(-1)!.push(each);
  }
  return words
    .filter((letters) => letters.length)
    .map((letters) => ({
      ...box,
      sure,
      letters,
      text: letters.map(({ text }) => text).join(""),
      x0: Math.min(...letters.map(({ x0 }) => x0)),
      x1: Math.max(...letters.map(({ x1 }) => x1)),
    }));
}
