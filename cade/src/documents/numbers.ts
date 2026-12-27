import { blobsOf, type Box } from "./blobs";
import { type Gray, redrawn } from "./gray";
import { boxOf, digitsOf, hasDigit, judged, type Judged, type Looks, textOf } from "./looks";
import { type Print, printIn } from "./ocr";
import { extent, maskIn, strokesOf } from "./strokes";

/*
 * Reads each number of a page again, by itself and at another size. The engine is sure
 * of most digits it gets wrong, but it seldom gets the same one wrong twice (looks.ts).
 */

export interface Prepared {
  /* What the engine reads, and the value below which a pixel is ink. */
  page: Gray;
  ink: number;
  /* The same with its grain and its lines, where a point is still a point. */
  sharp: Gray;
  sharpInk: number;
}

/* A piece of the page at another size, with a little of the page around it and white around that. */
const AROUND = { page: 4, white: 16 };
function piece(page: Gray, { x0, y0, x1, y1 }: Box, scale: number): Gray {
  const edge = AROUND.page * scale + AROUND.white;
  const [width, height] = [x1 - x0, y1 - y0].map((side) => Math.round(side * scale + 2 * edge));
  const back = [1 / scale, 0, x0 - edge / scale, 0, 1 / scale, y0 - edge / scale, 0, 0, 1];
  const out = redrawn(page, width, height, back);
  const isOut = (at: number, side: number) => at < AROUND.white || at >= side - AROUND.white;
  out.data.forEach((_, at) => {
    if (isOut(at % width, width) || isOut(Math.floor(at / width), height)) out.data[at] = 255;
  });
  return out;
}

/* From a place in that piece to the page. */
function toPage({ x0, y0, x1, y1 }: Box, box: Box, scale: number): Box {
  const edge = AROUND.page + AROUND.white / scale;
  const [left, top] = [box.x0 - edge, box.y0 - edge];
  return {
    x0: x0 / scale + left,
    y0: y0 / scale + top,
    x1: x1 / scale + left,
    y1: y1 / scale + top,
  };
}

/* The one line of print in a box of the page. */
export async function lineIn(page: Gray, box: Box, scale: number): Promise<Print[]> {
  const words = await printIn(piece(page, box, scale), "line");
  return words.map((word) => {
    const letters = word.letters.map((each) => {
      const { x0, x1 } = toPage({ ...word, x0: each.x0, x1: each.x1 }, box, scale);
      return { ...each, x0, x1 };
    });
    return { ...word, ...toPage(word, box, scale), letters };
  });
}

/*
 * A number may come in pieces: "478-93" and "-6152", or "1,671" and "00" where the point was
 * not seen. A short scrap beside one, of which the engine is not sure, may be another piece.
 */
const NEAR = 1.3;
const SCRAP = { sure: 60, length: 4 };
function phrasesOf(words: Print[]): Print[][] {
  const phrases: Print[][] = [];
  const isPiece = (word: Print) =>
    hasDigit(word) ||
    /^[$(-]+$/.test(word.text) ||
    (word.sure < SCRAP.sure && word.text.length <= SCRAP.length);
  for (const word of words.filter(isPiece).sort((left, right) => left.x0 - right.x0)) {
    const own = phrases.find((phrase) => {
      const last = phrase.at(-1)!;
      const height = Math.min(last.y1 - last.y0, word.y1 - word.y0);
      const shared = Math.min(last.y1, word.y1) - Math.max(last.y0, word.y0);
      return shared > height / 2 && Math.abs(word.x0 - last.x1) < NEAR * height;
    });
    if (own) own.push(word);
    else phrases.push([word]);
  }
  /* A scrap alone may be a number of which the engine made letters. */
  const isLong = (phrase: Print[]) => {
    const { x0, x1, y0, y1 } = boxOf(phrase);
    return x1 - x0 > 1.5 * (y1 - y0);
  };
  return phrases.filter((phrase) => phrase.some(hasDigit) || isLong(phrase));
}

/*
 * How tall the digits are in a look, in pixels. Small ones are read best on a grainy page,
 * and each size goes wrong on numbers of its own.
 */
const SIZES = [20, 30, 36];
/* How far beside a number its ink is looked at, in heights of its box: the stars of a masked one, and what was left out. */
const BESIDE = 7;

/* A space between two words is no wider than this, in the same heights. */
const BESIDE_TEXT = 0.7;

const isIn = (each: Box, box: Box) => {
  const [across, down] = [(each.x0 + each.x1) / 2, (each.y0 + each.y1) / 2];
  return across > box.x0 && across < box.x1 && down > box.y0 && down < box.y1;
};

async function looksAt(
  { page, sharp, sharpInk }: Prepared,
  phrase: Print[],
  words: Print[],
): Promise<Looks | undefined> {
  const own = boxOf(phrase);
  const height = own.y1 - own.y0;
  const [left, right] = [own.x0 - BESIDE * height, own.x1 + BESIDE * height];
  const wide = { ...own, x0: Math.max(0, left), x1: Math.min(page.width, right) };
  const ink = blobsOf(piece(sharp, wide, 1), sharpInk, 0).map((each) => toPage(each, wide, 1));
  const strokes = strokesOf(ink, own);
  const box = strokes ? extent(strokes, textOf(phrase)) : own;
  const first = words.filter((word) => isIn(word, box)).sort((one, two) => one.x0 - two.x0);
  /* A word's box is a little taller than its digits. */
  const [small, middle, large] = SIZES.map((each) => each / (strokes?.size ?? 0.8 * height));
  /* Where the engine left a part of the number out, what it read with the page is no look at all of it. */
  const looks = [
    box === own ? first : await lineIn(page, box, middle),
    await lineIn(sharp, box, small),
  ];
  if (!looks.flat().some(hasDigit)) return undefined;
  if (digitsOf(looks[0]) !== digitsOf(looks[1])) {
    looks.push(
      await lineIn(box === own ? page : sharp, box, middle),
      await lineIn(sharp, box, large),
    );
  }
  const mask = strokes && maskIn(strokes);
  const shown =
    mask && mask.end < box.x1 ? await lineIn(page, { ...box, x0: mask.end }, middle) : undefined;
  const isInText = words.some(
    (word) =>
      !first.includes(word) &&
      /\p{L}{2}/u.test(word.text) &&
      Math.min(word.y1, box.y1) - Math.max(word.y0, box.y0) > height / 2 &&
      Math.max(word.x0, box.x0) - Math.min(word.x1, box.x1) < BESIDE_TEXT * height,
  );
  return { first, looks, shown, strokes, isInText };
}

export async function numbersOn(prepared: Prepared, words: Print[]): Promise<Looks[]> {
  const looks: Looks[] = [];
  const done = new Set<Print>();
  for (const phrase of phrasesOf(words)) {
    if (phrase.every((word) => done.has(word))) continue;
    const next = await looksAt(prepared, phrase, words);
    next?.first.forEach((word) => done.add(word));
    if (next) looks.push(next);
  }
  return looks;
}

/* Under this a word is as likely wrong as right. */
const UNSURE = 60;

/* The page's words, each number as its looks say. */
export function withNumbers(words: Print[], looks: Looks[]): Judged[] {
  const numbers = looks.flatMap(judged);
  const taken = new Set(looks.flatMap(({ first }) => first));
  const rest = words.filter(
    (word) => !taken.has(word) && !numbers.some((each) => isIn(word, each)),
  );
  return [
    ...rest.map((word) => (word.sure < UNSURE ? { ...word, unsure: true as const } : word)),
    ...numbers,
  ];
}
