import type { Box } from "./blobs";
import type { InkMark } from "./marks";

/*
 * What the ink of a number says, apart from what the engine made of it. A point between
 * two digits is a few pixels, and the engine leaves out one in fifty: $1.34 becomes $134.
 * Stars it takes for letters: ***-**-1234 becomes *kk_kk_Q234. In the ink both are plain.
 */

const height = ({ y0, y1 }: Box) => y1 - y0;
const width = ({ x0, x1 }: Box) => x1 - x0;
export const center = ({ x0, x1 }: { x0: number; x1: number }) => (x0 + x1) / 2;
const middle = (values: number[]) => values.sort((left, right) => left - right)[values.length >> 1];

/* The ink of a line of print, from left to right. */
export interface Strokes {
  ink: Box[];
  /* Where the number is. The ink reaches further, to see what the engine left out beside it. */
  own: Box;
  /* How tall its digits are, and where they stand. */
  size: number;
  line: number;
}

/* The height that most of the ink has: a dollar sign and a parenthesis are taller than a digit, a line of the form much taller. */
function usualHeight(ink: Box[]): number {
  const near = (size: number) =>
    ink.filter((each) => height(each) > 0.85 * size && height(each) < 1.15 * size);
  const area = (size: number) =>
    near(size).reduce((sum, each) => sum + width(each) * height(each), 0);
  const best = Math.max(
    0,
    ...ink.map(height).filter((size, _, all) => all.every((each) => area(each) <= area(size))),
  );
  return best && middle(near(best).map(height));
}

/* A word's box may cut a pixel or two off its first and last letter. */
const EDGE = 5;
export function strokesOf(all: Box[], own: Box): Strokes | undefined {
  const ink = [...all].sort((left, right) => left.x0 - right.x0);
  /* Not a box of the form around it, which is one blob, wider than the number. */
  const within = ink.filter((each) => each.x0 > own.x0 - EDGE && each.x1 < own.x1 + EDGE);
  const size = usualHeight(within);
  const tall = within.filter((each) => Math.abs(height(each) - size) < 0.2 * size);
  return size > 7 ? { ink, own, size, line: middle(tall.map(({ y1 }) => y1)) } : undefined;
}

type Test = (each: Box) => boolean;
interface Shapes {
  isTall: Test;
  isLow: Test;
  isDash: Test;
  isStar: Test;
}
function shapesIn({ size, line }: Strokes): Shapes {
  const isDash: Test = (each) =>
    height(each) < 0.3 * size && width(each) > 1.4 * height(each) && line - each.y1 > 0.2 * size;
  return {
    isTall: (each) => height(each) > 0.7 * size && Math.abs(each.y1 - line) < 0.4 * size,
    /* A point or a comma. */
    isLow: (each) =>
      Math.min(width(each), height(each)) > 0.1 * size &&
      height(each) < 0.65 * size &&
      width(each) < 0.45 * size &&
      each.y0 > line - 0.4 * size &&
      each.y1 < line + 0.5 * size,
    isDash,
    isStar: (each) =>
      [width(each), height(each)].every((side) => side > 0.3 * size && side < 0.75 * size) &&
      line - each.y1 > 0.35 * size,
  };
}

export interface Mask {
  box: Box;
  text: string;
  /* Where the digits that it shows begin. */
  end: number;
}

/* Fewer stars than this are a footnote's. */
const STARS = 3;

/* The stars and dashes of a masked number, up to the digits it shows. Its stars are all of one size and on one height. */
export function maskIn(strokes: Strokes): Mask | undefined {
  const { ink, own, size, line } = strokes;
  const { isStar, isDash } = shapesIn(strokes);
  const isLike = (one: Box, two: Box) =>
    [one.y0 - two.y0, one.y1 - two.y1, width(one) - width(two)].every(
      (off) => Math.abs(off) < 0.2 * size,
    );
  const stars: Box[] = [];
  let marks: Box[] = [];
  let end: number | undefined;
  for (const each of ink) {
    const last = marks.at(-1);
    if (last && each.x0 - last.x1 > size) marks = [];
    if (!marks.length) stars.length = 0;
    if (isStar(each) && (!stars.length || isLike(each, stars[0]))) {
      stars.push(each);
      marks.push(each);
    } else if (isDash(each) && marks.length) marks.push(each);
    else if (
      stars.length >= STARS &&
      height(each) > 0.7 * size &&
      center(each) > own.x0 &&
      center(each) < own.x1
    ) {
      end = each.x0;
      break;
    } else marks = [];
  }
  if (end === undefined) return undefined;
  const box = { x0: marks[0].x0, x1: marks.at(-1)!.x1, y0: line - size, y1: line };
  return { box, text: marks.map((each) => (isStar(each) ? "*" : "-")).join(""), end };
}

/* How far apart two marks of one number are, in heights of a digit: digits, and what stands beside a point or a dash. */
const [TOUCHING, JOINED, CLOSE] = [0.25, 0.45, 0.7];

/*
 * The box of a number with the parts of it that the engine left out: the cents behind a
 * point, the thousands before a comma, a group of an SSN beside a dash, a last digit.
 */
export function extent(strokes: Strokes, text: string): Box {
  const { ink, own, size } = strokes;
  const { isTall, isLow, isDash } = shapesIn(strokes);
  const isLink: Test = (each) => isLow(each) || isDash(each);
  const parts = ink.filter((each) => isTall(each) || isLink(each));
  const gap = (one: Box, two: Box) => (Math.max(one.x0, two.x0) - Math.min(one.x1, two.x1)) / size;
  /* What follows the number on one side of it, nearest first. `isOpen`: its text ends in a mark. */
  const reach = (beside: Box[], isOpen: boolean): Box[] => {
    const start = beside[0] && isLink(beside[0]) && !isOpen ? 1 : 0;
    const next = beside[start];
    if (!next || !isTall(next)) return [];
    const near = start ? CLOSE : isOpen ? JOINED : TOUCHING;
    if (gap(own, beside[0]) > (start ? CLOSE : near) || (start && gap(beside[0], next) > near))
      return [];
    let end = start + 1;
    while (beside[end] && gap(beside[end - 1], beside[end]) < JOINED) end += 1;
    return beside.slice(0, end);
  };
  const right = parts.filter((each) => center(each) > own.x1);
  const left = parts.filter((each) => center(each) < own.x0).reverse();
  const more = [
    ...(/[\d.,-]$/.test(text) ? reach(right, /[.,-]$/.test(text)) : []),
    ...(/^[\d.,-]/.test(text) ? reach(left, /^[.,-]/.test(text)) : []),
  ];
  if (!more.length) return own;
  const [x0, x1] = [
    Math.min(own.x0, ...more.map((each) => each.x0)),
    Math.max(own.x1, ...more.map((each) => each.x1)),
  ];
  return { ...own, x0, x1 };
}

/* A point or comma in the ink between two places. A comma goes below the line. */
export function markBetween(strokes: Strokes, from: number, to: number): InkMark | undefined {
  const { size, line, ink } = strokes;
  const { isLow } = shapesIn(strokes);
  const mark = ink.find((each) => isLow(each) && center(each) > from && center(each) < to);
  if (!mark) return undefined;
  const below = (mark.y1 - line) / size;
  const slim = height(mark) / width(mark);
  if (below > 0.06 && slim > 1.3) return ",";
  return below < 0.04 && slim < 1.6 ? "." : "?";
}
