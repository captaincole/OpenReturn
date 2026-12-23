import { blobsOf, type Box } from "./blobs";
import { decoded } from "./decode";
import { type Gray, moved, redrawn } from "./gray";
import { evenPaper, inkOf, isGrainy, withoutCoarseGrain, withoutGrain, withoutLines } from "./ink";
import type { Judged, Looks } from "./looks";
import { lineIn, numbersOn, type Prepared, withNumbers } from "./numbers";
import { inTurn, type Print, printIn } from "./ocr";
import type { Refusal, Word } from "./page";
import { DOTS, type Upright, waysUp } from "./straight";

/*
 * Reads the text of a picture: a photo, a scan, a page of a PDF that is an image. The
 * page is straightened, its paper made white and its lines taken away, and then read.
 *
 * A misread digit would be filed as if it were on the form. The engine is sure of many
 * digits it gets wrong, so every number is read again by itself (numbers.ts), and is
 * unsure when the looks differ. A page that is hard to read as a whole is refused: that
 * costs a better photo, where a wrong SSN costs a rejected return.
 */

export interface PictureRead {
  /* In points. */
  width: number;
  height: number;
  /* Each marked `ocr`, with its place on the upright page, not in the picture it was turned from. */
  words: Word[];
  /* The page was turned, or cut out of the picture, so its words are not where the picture shows them. */
  isMoved: boolean;
}

/* More pixels than this on the longer side show nothing more of a page. */
const LONGEST = 4500;

/* The parts of the page with print that the engine passed over: where lines of print touch, it leaves one out. */
const PRINT = { low: 14, high: 90, gap: 24, most: 60, edge: 3 };
function passedOver({ page, ink }: Prepared, words: Print[]): { rest: Gray; boxes: Box[] } {
  const rest = { ...page, data: page.data.slice() };
  for (const { x0, y0, x1, y1 } of words) {
    const [left, right] = [Math.max(0, x0 - PRINT.edge), Math.min(page.width, x1 + PRINT.edge)];
    for (
      let row = Math.max(0, y0 - PRINT.edge);
      row < Math.min(page.height, y1 + PRINT.edge);
      row += 1
    ) {
      rest.data.fill(255, row * page.width + left, row * page.width + right);
    }
  }
  const boxes = blobsOf(rest, ink, PRINT.gap).filter(({ x0, y0, x1, y1 }) => {
    const height = y1 - y0;
    return height >= PRINT.low && height <= PRINT.high && x1 - x0 >= height;
  });
  return { rest, boxes };
}

/* How sure the engine is of the print on a page, from 0 to 100. Print that it passed over counts as not read. */
function sureness(words: Print[], passed: number): number {
  const long = words.filter(({ text }) => text.length > 2);
  const own = long.length ? long : words;
  return own.reduce((sum, { sure }) => sum + sure, 0) / Math.max(1, own.length + passed);
}

/* A page made ready in one way, and what the engine read on it. */
interface Try extends Prepared {
  at: Upright;
  words: Print[];
  rest: Gray;
  boxes: Box[];
  sure: number;
}

async function tried(at: Upright, sharp: Gray, clean: (page: Gray) => Gray): Promise<Try> {
  const cleaned = clean(sharp);
  const ink = inkOf(cleaned);
  const prepared = { page: withoutLines(cleaned, ink), ink, sharp, sharpInk: inkOf(sharp) };
  const words = await printIn(prepared.page, "page");
  const { rest, boxes } = passedOver(prepared, words);
  return { ...prepared, at, words, rest, boxes, sure: sureness(words, boxes.length) };
}

/* Under this the page may stand on its head: print read that way is noise, but it still looks like print. */
const UPSIDE_DOWN = 45;
/* Under this from both sides it lies on its side: the lines of a form, or a column of numbers, went for lines of print. */
const SIDEWAYS = 25;
/* Under this a grainy page is worth a second try with more of its grain taken away. */
const COARSE = 80;

async function bestTry(picture: Gray, dots: number | undefined): Promise<Try> {
  let best: Try | undefined;
  for (const [turns, at] of waysUp(picture, dots).entries()) {
    if (turns === 2 && best!.sure > SIDEWAYS) break;
    const sharp = evenPaper(redrawn(picture, at.width, at.height, at.back));
    const next = await tried(at, sharp, isGrainy(sharp) ? withoutGrain : (page) => page);
    if (!best || next.sure > best.sure) best = next;
    /* An empty page is empty from both sides. */
    const isEmpty = !next.words.length && !next.boxes.length;
    if (next.sure > UPSIDE_DOWN || isEmpty) break;
  }
  const { at, sharp, sure } = best!;
  if (sure > COARSE || !isGrainy(sharp)) return best!;
  const next = await tried(at, sharp, withoutCoarseGrain);
  return next.sure > sure ? next : best!;
}

/* Specks, and what is left of a line or a box, are read as marks. */
const isPrint = ({ text }: Print) => /[\p{L}\p{N}$%#&*]/u.test(text);

/* Everything the engine says of a page, before anything is decided. */
export interface Reading {
  at: Upright;
  sure: number;
  words: Print[];
  looks: Looks[];
}

/* Under this a page is refused before more time goes into it. */
const HOPELESS = 50;

async function readingOf(picture: Gray, dots?: number): Promise<Reading> {
  const best = await bestTry(picture, dots);
  const { at, words, rest, boxes, sure } = best;
  if (sure < HOPELESS) return { at, sure, words, looks: [] };
  const more: Print[] = [];
  for (const box of boxes.slice(0, PRINT.most)) more.push(...(await lineIn(rest, box, 1)));
  const all = [...words, ...more].filter(isPrint);
  const left = Math.max(0, boxes.length - PRINT.most);
  return { at, sure: sureness(all, left), words: all, looks: await numbersOn(best, all) };
}

/*
 * Which page is refused, from reading some three hundred photos and scans of forms whose
 * text is known. Under CLEAR, so many words are wrong that a label no longer says what its
 * number is, and numbers go wrong that no look doubts. DOUBTED is the share of its numbers
 * that would be asked about: more than that, and a better picture is less work.
 */
const CLEAR = 75;
const DOUBTED = { share: 0.4, least: 5 };
function isReadable(sure: number, words: Judged[]): boolean {
  const numbers = words.filter(({ text }) => text.replace(/\D/g, "").length > 2);
  const doubted = numbers.filter(({ unsure }) => unsure).length;
  const isDoubted = doubted >= DOUBTED.least && doubted > DOUBTED.share * numbers.length;
  return sure >= CLEAR && !isDoubted;
}

const POINTS = 72 / DOTS;
/* So far off, in points, a word is no longer where the picture shows it. */
const OFF = 4;
function isMoved({ width, height, back }: Upright, dots: number): boolean {
  const corners = [
    [0, 0],
    [width, 0],
    [0, height],
    [width, height],
  ];
  return corners.some(([atX, atY]) => {
    const [left, top] = moved(back, atX, atY).map((each) => (each * 72) / dots);
    return Math.hypot(left - atX * POINTS, top - atY * POINTS) > OFF;
  });
}

const inPoints = ({ text, x0, y0, x1, y1, unsure }: Judged): Word => ({
  text,
  x0: x0 * POINTS,
  y0: y0 * POINTS,
  x1: x1 * POINTS,
  y1: y1 * POINTS,
  ocr: true,
  ...(unsure ? { unsure } : {}),
});

/* What a page says, or that it is refused. `dots`: how many the picture has for each inch, where that is known. */
export function pageOf(
  { at, sure, words, looks }: Reading,
  dots?: number,
): PictureRead | { refused: Refusal } {
  const all = withNumbers(words, looks);
  if (!isReadable(sure, all)) return { refused: "picture" };
  return {
    width: at.width * POINTS,
    height: at.height * POINTS,
    words: all.map(inPoints),
    isMoved: !!dots && isMoved(at, dots),
  };
}

/*
 * Reads a PNG, JPEG or WebP. `width` is its width on the page, in points, where that is
 * known: then a part of a page is read at its own size. A photo does not say. It never
 * throws: a fault is a refusal of this picture, and the pages beside it stand.
 */
export async function readPicture(
  image: Uint8Array,
  width?: number,
): Promise<PictureRead | { refused: Refusal }> {
  try {
    return await inTurn(async () => {
      const picture = await decoded(image, LONGEST);
      if (!picture) return { refused: "damaged" };
      const dots = width && (picture.width * 72) / width;
      return pageOf(await readingOf(picture, dots), dots);
    });
  } catch (error) {
    /* The class only, as for a file (read.ts). */
    const name = error instanceof Error ? error.constructor.name : typeof error;
    console.error(`[documents] a picture could not be read: ${name}`);
    return { refused: "failed" };
  }
}
