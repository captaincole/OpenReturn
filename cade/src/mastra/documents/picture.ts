import { blobsOf, type Box } from "./blobs";
import { type Gray, moved, redrawn } from "./gray";
import { evenPaper, inkOf, isGrainy, withoutCoarseGrain, withoutGrain, withoutLines } from "./ink";
import type { Judged, Looks } from "./looks";
import { lineIn, numbersOn, type Prepared, withNumbers } from "./numbers";
import { type Print, printIn } from "./ocr";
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
}

/* The print that the engine passed over. */
interface Passed {
  /* The page without the words that it read. */
  rest: Gray;
  boxes: Box[];
  /* What is narrower than high: a character alone in its box, a piece of a line, or dirt. */
  slim: Box[];
}

/* Where lines of print touch, the engine leaves one out, and most of what stands alone: the code D of a W-2, an X. */
const PRINT = { low: 14, high: 90, gap: 24, most: 60, edge: 3 };
function passedOver({ page, ink }: Prepared, words: Print[]): Passed {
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
  const isSlim = ({ x0, y0, x1, y1 }: Box) => x1 - x0 < y1 - y0;
  const all = blobsOf(rest, ink, PRINT.gap).filter(
    ({ y0, y1 }) => y1 - y0 >= PRINT.low && y1 - y0 <= PRINT.high,
  );
  return { rest, boxes: all.filter((box) => !isSlim(box)), slim: all.filter(isSlim) };
}

/* One character is told from a piece of a line by how wide it is, and by how well it reads at the size of a digit. */
const LONE = { width: 0.4, size: 30, sure: 60 };
async function loneIn(rest: Gray, slim: Box[]): Promise<Print[]> {
  const lone: Print[] = [];
  const wide = slim.filter(({ x0, y0, x1, y1 }) => x1 - x0 >= LONE.width * (y1 - y0));
  for (const box of wide.slice(0, PRINT.most)) {
    const read = await lineIn(rest, box, LONE.size / (box.y1 - box.y0));
    if (read.length === 1 && /^[A-Z\d]$/i.test(read[0].text) && read[0].sure > LONE.sure)
      lone.push(read[0]);
  }
  return lone;
}

/* How sure the engine is of the print on a page, from 0 to 100. Print that it passed over counts as not read. */
function sureness(words: Print[], passed: number): number {
  const long = words.filter(({ text }) => text.length > 2);
  const own = long.length ? long : words;
  return own.reduce((sum, { sure }) => sum + sure, 0) / Math.max(1, own.length + passed);
}

/* A page made ready in one way, and what the engine read on it. */
interface Try extends Prepared, Passed {
  at: Upright;
  words: Print[];
  sure: number;
}

async function tried(at: Upright, sharp: Gray, clean: (page: Gray) => Gray): Promise<Try> {
  const cleaned = clean(sharp);
  const ink = inkOf(cleaned);
  const prepared = { page: withoutLines(cleaned, ink), ink, sharp, sharpInk: inkOf(sharp) };
  const words = await printIn(prepared.page, "page");
  const passed = passedOver(prepared, words);
  return { ...prepared, ...passed, at, words, sure: sureness(words, passed.boxes.length) };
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
  words: Print[];
  /* The print that nothing was made of. */
  passed: Box[];
  /* Nothing for a page that is hopeless: it is refused before more time goes into it. */
  looks?: Looks[];
}

/* Under this a page is hopeless. */
const HOPELESS = 50;

/* Reads a picture. `dots`: how many it has for each inch, where that is known; a photo does not say. */
export async function readingOf(picture: Gray, dots?: number): Promise<Reading> {
  const best = await bestTry(picture, dots);
  const { at, words, rest, boxes, slim, sure } = best;
  if (sure < HOPELESS) return { at, words: words.filter(isPrint), passed: boxes };
  const more: Print[] = [];
  for (const box of boxes.slice(0, PRINT.most)) more.push(...(await lineIn(rest, box, 1)));
  const all = [...words, ...more, ...(await loneIn(rest, slim))].filter(isPrint);
  return { at, words: all, passed: boxes.slice(PRINT.most), looks: await numbersOn(best, all) };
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

const isIn = ({ x0, y0, x1, y1 }: Box, across: number, down: number) =>
  x0 <= across && across <= x1 && y0 <= down && down <= y1;

const inPoints = ({ text, x0, y0, x1, y1, unsure }: Judged): Word => ({
  text,
  x0: x0 * POINTS,
  y0: y0 * POINTS,
  x1: x1 * POINTS,
  y1: y1 * POINTS,
  ocr: true,
  ...(unsure ? { unsure } : {}),
});

/*
 * What a picture says, or that it is refused. `known` has the places of the words that are text of
 * the page it stands on: they show in the picture and are sure to be read well, so they are
 * left out, and say nothing of how well the rest was read.
 */
export function pageOf(
  { at, words, passed, looks }: Reading,
  dots?: number,
  known: Box[] = [],
): PictureRead | { refused: Refusal } {
  /* Where the page was turned to be read, no place says which word is known: one may stand twice, and none is lost. */
  const boxes = dots && isMoved(at, dots) ? [] : known;
  const isNew = ({ x0, y0, x1, y1 }: Box) => {
    const [across, down] = [((x0 + x1) / 2) * POINTS, ((y0 + y1) / 2) * POINTS];
    return !boxes.some((box) => isIn(box, across, down));
  };
  const all = withNumbers(words, looks ?? []).filter(isNew);
  const left = passed.filter(isNew).length;
  if (looks && all.length && isReadable(sureness(words.filter(isNew), left), all))
    return { width: at.width * POINTS, height: at.height * POINTS, words: all.map(inPoints) };
  /* A mark of a letter or two that the engine is not sure of is a check mark, or dirt. */
  return { refused: left || all.some(({ text }) => text.length > 2) ? "picture" : "empty" };
}
