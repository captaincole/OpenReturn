import { createHash } from "node:crypto";
import { grayOf, paper } from "./decode";
import { tellFault } from "./faults";
import type { Gray } from "./gray";
import type { Note, Refusal, Word } from "./page";
import type { PdfPage } from "./pdfFile";
import type { Painting } from "./pdfPaint";
import { type Box, grown, join, meet, sizeOf } from "./pdfPlace";
import type { PageWords } from "./pdfWords";
import { pageOf, type Reading, readingOf } from "./picture";

/*
 * The parts of a page that hold print and no text: a scan, a picture of a form, letters
 * drawn as shapes, letters whose font does not name them. They are drawn as a picture,
 * the way a reader sees them, and read from it (picture.ts).
 */

/* A thing on the page that is no text of it: letters without a name, an image, a small shape. */
interface Thing {
  box: Box;
  kind: "letters" | "image" | "shape";
  /* How many letters it is. A shape may be one. */
  letters: number;
}

/* Two things closer than this are one: the strips of a scan, the letters of a line. */
const NEAR = 6;

/*
 * The things that touch, together. They are painted on a coarse grid and its islands
 * are counted, so that a page with a hundred thousand shapes takes no longer.
 */
function islandsOf(things: Thing[], [, , width, height]: Box): Thing[][] {
  const cell = Math.max(NEAR, Math.max(width, height) / 250);
  const columns = Math.ceil(width / cell) + 3;
  const cells = new Uint32Array(columns * (Math.ceil(height / cell) + 3));
  /* A row and a column stay empty all around. */
  const spans = things.map(({ box }) => box.map((edge) => Math.floor(edge / cell) + 1));
  for (const [x0, y0, x1, y1] of spans)
    for (let row = y0; row <= y1; row += 1)
      cells.fill(LAND, row * columns + x0, row * columns + x1 + 1);
  let count = LAND;
  for (let at = 0; at < cells.length; at += 1)
    if (cells[at] === LAND) flood(cells, columns, at, (count += 1));
  const islands = new Map<number, Thing[]>();
  things.forEach((thing, index) => {
    const island = cells[spans[index][1] * columns + spans[index][0]];
    const known = islands.get(island);
    if (known) known.push(thing);
    else islands.set(island, [thing]);
  });
  return [...islands.values()];
}

const LAND = 1;
function flood(cells: Uint32Array, columns: number, start: number, island: number) {
  const around = [-columns - 1, -columns, -columns + 1, -1, 1, columns - 1, columns, columns + 1];
  const next = [start];
  cells[start] = island;
  while (next.length > 0) {
    const at = next.pop()!;
    for (const step of around) {
      if (cells[at + step] !== LAND) continue;
      cells[at + step] = island;
      next.push(at + step);
    }
  }
}

function thingsOn({ images, shapes }: Painting, { unknown }: PageWords, page: Box): Thing[] {
  return [
    ...unknown.map((each) => ({ ...each, kind: "letters" as const })),
    ...images.map((box) => ({ box, kind: "image" as const, letters: 0 })),
    ...shapes.map((box) => ({ box, kind: "shape" as const, letters: 1 })),
  ]
    .map((thing) => ({ ...thing, box: meet(thing.box, page) }))
    .filter(({ box }) => sizeOf(box) > 0);
}

/* An image up to this share of the page is a logo. */
const LOGO = 0.01;
/* A few shapes are a drawing, and many of one size are bullets. Letters come in several. */
const DRAWING = 8;
const SIZES = 4;
function isPrint(island: Thing[], page: Box): boolean {
  if (island.some(({ kind }) => kind === "letters")) return true;
  const { box } = whole(island);
  if (island.some(({ kind }) => kind === "image"))
    return sizeOf(box) > LOGO * sizeOf(page) && box[3] - box[1] > 12;
  const sizes = island.map(
    ({ box: [x0, y0, x1, y1] }) => `${Math.round(x1 - x0)} ${Math.round(y1 - y0)}`,
  );
  return island.length >= DRAWING && new Set(sizes).size >= SIZES;
}

const whole = (island: Thing[]) => ({
  box: island.map(({ box }) => box).reduce(join),
  letters: island.reduce((sum, { letters }) => sum + letters, 0),
});

/* A page with less text than this is no page of text. The second number is for one that is mostly picture: a stamp on a scan. */
const POOR = 30;
const STAMP = 200;
const lettersIn = (words: Word[]) => words.reduce((sum, word) => sum + word.text.length, 0);
export const isPoor = (words: Word[]) => lettersIn(words) < POOR;

/* Whether more may be printed on the page than the words that were read. Frames and shading are no print. */
const STROKES = 50;
const hasMore = ({ images, shapes, areas, lines }: Painting, { unknown, hidden }: PageWords) =>
  images.length + unknown.length + hidden > 0 ||
  shapes.length >= DRAWING ||
  lines >= STROKES ||
  areas.some(({ color }) => !color);

/* What of a page must be looked at. */
export interface Parts {
  boxes: Box[];
  /* The page is looked at as one. */
  isWhole: boolean;
  /* So much of it is no text that the rest says little without it. */
  isNeeded: boolean;
}

export function partsOf(painting: Painting, read: PageWords, page: Box): Parts {
  const islands = islandsOf(thingsOn(painting, read, page), page);
  const print = islands.filter((each) => isPrint(each, page)).map(whole);
  /* Words that were turned into pictures one by one are small and many. */
  const bits = islands.filter(([{ box, kind }]) => kind === "image" && sizeOf(box) > 25);
  const letters = print.reduce((sum, each) => sum + each.letters, 0);
  const covered = print.reduce((sum, { box }) => sum + sizeOf(box), 0) / sizeOf(page);
  const text = lettersIn(read.words);
  const isNeeded =
    (isPoor(read.words) && hasMore(painting, read)) ||
    letters > text / 2 ||
    (covered > 0.7 && text < STAMP);
  const isWhole = isNeeded || covered > 0.5 || print.length > 4 || bits.length > 10;
  const boxes = isWhole ? [page] : print.map(({ box }) => meet(grown(box, 4), page));
  return { isNeeded, isWhole, boxes };
}

/* The page as it is drawn: as a reader sees it, or turned until its text is upright. */
export interface Sheet {
  page: PdfPage;
  rotation: number;
}

/* Enough for OCR, and no picture larger than it can take. */
const DPI = 300;
const LONGEST = 4500;

async function drawn({ page, rotation }: Sheet, [x0, y0, x1, y1]: Box): Promise<Gray> {
  const [width, height] = [x1 - x0, y1 - y0];
  const scale = Math.min(DPI / 72, LONGEST / Math.max(width, height));
  const canvas = await paper(width * scale, height * scale);
  const place = { scale, rotation, offsetX: -x0 * scale, offsetY: -y0 * scale };
  const viewport = page.getViewport(place);
  const canvasContext = canvas.getContext("2d") as never;
  await page.render({ canvas: canvas as never, canvasContext, viewport }).promise;
  return grayOf(canvas, canvas.width, canvas.height);
}

/* How many pictures may still be read. A part of a page counts for less than a page. */
export interface Budget {
  pictures: number;
  /* What was read before, by the picture: a statement has its banner on every page. */
  read: Map<string, Reading>;
}

async function readOnce(image: Gray, dots: number, cost: number, budget: Budget) {
  const key = createHash("sha256").update(`${image.width} ${dots} `).update(image.data);
  const name = key.digest("hex");
  const known = budget.read.get(name);
  if (known) return known;
  budget.pictures -= cost;
  const read = await readingOf(image, dots);
  budget.read.set(name, read);
  return read;
}

/* The words that a part shows and that are no text of the page. */
async function look(
  sheet: Sheet,
  box: Box,
  words: Word[],
  cost: number,
  budget: Budget,
): Promise<Word[] | { refused: Refusal }> {
  /* Past the limit nothing is drawn either: that takes time as well. */
  if (budget.pictures <= 0) return { refused: "limit" };
  const image = await drawn(sheet, box);
  const dots = (image.width * 72) / (box[2] - box[0]);
  const [left, top] = box;
  const known = words
    .map(({ x0, y0, x1, y1 }) => grown([x0 - left, y0 - top, x1 - left, y1 - top], 1))
    .map(([x0, y0, x1, y1]) => ({ x0, y0, x1, y1 }));
  try {
    const read = pageOf(await readOnce(image, dots, cost, budget), dots, known);
    if ("refused" in read) return read;
    return read.words.map((word) => ({
      ...word,
      x0: word.x0 + left,
      x1: word.x1 + left,
      y0: word.y0 + top,
      y1: word.y1 + top,
    }));
  } catch (error) {
    /* The text beside it stands. */
    tellFault("a picture could not be read", error);
    return { refused: "failed" };
  }
}

/* What a part costs of a page's price. */
const PART = 0.2;

/* Adds the words that are in the parts, or says why the page can't be read, or what was left out. */
export async function lookAt(
  { boxes, isWhole, isNeeded }: Parts,
  sheet: Sheet,
  words: Word[],
  budget: Budget,
): Promise<{ refused: Refusal } | { words: Word[]; notes: Note[] }> {
  const found: Word[] = [];
  let missed: Refusal | undefined;
  for (const box of boxes) {
    const read = await look(sheet, box, words, isWhole ? 1 : PART, budget);
    if (!("refused" in read)) found.push(...read);
    /* A picture beside the text that holds no print is not missed. */
    else if (isNeeded || read.refused !== "empty") missed = read.refused;
  }
  if (missed && isNeeded) return { refused: missed };
  return { words: [...words, ...found], notes: missed ? ["picture"] : [] };
}
