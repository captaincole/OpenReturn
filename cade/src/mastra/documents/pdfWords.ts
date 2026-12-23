import type { Word } from "./page";
import type { Area, Glyph, Painting } from "./pdfPaint";
import { type Box, isInside } from "./pdfPlace";

/*
 * The words of a page, from the letters it paints.
 *
 * Letters that follow each other without a gap are a word, whatever the PDF did in
 * between: it may place each letter on its own. A letter nobody can see is left
 * out, and one its font does not name is no text: it goes the way of a picture.
 */

/* A word on its way. `along` is measured on the line it stands on, `line` across the lines. */
interface Draft {
  text: string;
  start: number;
  end: number;
  /* Where the next letter would stand. */
  next: number;
  line: number;
  size: number;
  letters: Glyph[];
}

export interface PageWords {
  words: Word[];
  /* Words whose letters their font does not name, and how many letters each has. */
  unknown: Array<{ box: Box; letters: number }>;
  /* How many words nobody can see. */
  hidden: number;
  /* With the turned text set below the page. */
  height: number;
}

export interface PageSize {
  width: number;
  height: number;
}

/* As a share of the letters' size: a space in print, and how far a letter may slide over the one before. */
const SPACE = 0.12;
const OVERLAP = 0.25;

/* A space, and a whole row of dots that a font gives as one letter. */
const BLANK = /^(?:\s*|[\s.]{2,})$/;

/* The text that goes one way: upright, or up the margin. */
interface Direction {
  angle: number;
  drafts: Draft[];
}

/* Degrees between two directions. */
const apart = (left: number, right: number) => Math.abs(((left - right + 540) % 360) - 180);

/* The words of each direction, in the order they were painted. */
function directionsOf(glyphs: Glyph[], page: PageSize): Direction[] {
  const directions: Direction[] = [];
  let last: { direction: Direction; hidden: boolean } | undefined;
  let before: Glyph | undefined;
  for (const glyph of glyphs) {
    /* Some print is made bold by painting each letter twice, a hair apart. */
    const again = before && isAgain(before, glyph);
    before = glyph;
    if (again) continue;
    if (BLANK.test(glyph.text)) {
      last = undefined;
      continue;
    }
    let direction = directions.find((each) => apart(each.angle, glyph.angle) < 1.5);
    if (!direction) directions.push((direction = { angle: glyph.angle, drafts: [] }));
    const draft = draftOf(glyph, direction.angle, page);
    const current = last?.direction === direction ? direction.drafts.at(-1) : undefined;
    if (current && last?.hidden === glyph.hidden && follows(current, draft)) extend(current, draft);
    else direction.drafts.push(draft);
    last = { direction, hidden: glyph.hidden };
  }
  return directions;
}

const isAgain = (before: Glyph, glyph: Glyph) =>
  before.text === glyph.text &&
  before.step !== glyph.step &&
  Math.hypot(before.x - glyph.x, before.y - glyph.y) < glyph.size * 0.1;

/* A letter on its line once the page is turned about its middle, so that a slant moves nothing far. */
function draftOf(glyph: Glyph, angle: number, { width, height }: PageSize): Draft {
  const radians = (angle * Math.PI) / 180;
  const [across, down] = [Math.cos(radians), Math.sin(radians)];
  const [right, below] = [glyph.x - width / 2, glyph.y - height / 2];
  const start = right * across + below * down + width / 2;
  return {
    text: glyph.text,
    start,
    end: start + glyph.width,
    next: start + Math.max(glyph.width, glyph.reach),
    line: below * across - right * down + height / 2,
    size: glyph.size,
    letters: [glyph],
  };
}

function follows(word: Draft, letter: Draft): boolean {
  const size = Math.max(word.size, letter.size);
  return (
    Math.abs(letter.line - word.line) < size * 0.2 &&
    Math.min(word.size, letter.size) > size * 0.6 &&
    letter.start - word.next < size * SPACE &&
    letter.start - word.end > -size * OVERLAP
  );
}

function extend(word: Draft, more: Draft) {
  word.text += more.text;
  word.end = Math.max(word.end, more.end);
  word.next = more.next;
  word.letters.push(...more.letters);
}

/* The dots that lead the eye from a label to its number are no words, and join what they lie between. */
const isDot = (letter?: { text: string }) => letter?.text === ".";
const isLeader = (dots: Array<{ text: string }>, index: number) =>
  isDot(dots[index]) && (isDot(dots[index - 1]) || isDot(dots[index + 1]));
function withoutLeaders(draft: Draft, angle: number, page: PageSize): Draft[] {
  if (!draft.text.includes("..")) return [draft];
  const parts: Draft[] = [];
  draft.letters.forEach((letter, index) => {
    if (isLeader(draft.letters, index)) return;
    const own = draftOf(letter, angle, page);
    if (index > 0 && !isLeader(draft.letters, index - 1)) extend(parts.at(-1)!, own);
    else parts.push(own);
  });
  return parts;
}

/* The words on each line, from left to right. */
function linesOf(drafts: Draft[]): Draft[][] {
  const lines: Draft[][] = [];
  for (const draft of [...drafts].sort((left, right) => left.line - right.line)) {
    const first = lines.at(-1)?.[0];
    if (first && draft.line - first.line < 0.2 * Math.min(first.size, draft.size))
      lines.at(-1)!.push(draft);
    else lines.push([draft]);
  }
  return lines.map((line) => line.sort((left, right) => left.start - right.start));
}

/* Parts of one word that were painted apart, and a word that was painted twice. */
function asWords(line: Draft[]): Draft[] {
  const words: Draft[] = [];
  for (const draft of line) {
    const last = words.at(-1);
    const share = last && (last.end - draft.start) / (draft.end - draft.start);
    if (last && share! > 0.8 && last.text === draft.text) continue;
    if (last && follows(last, draft)) extend(last, draft);
    else words.push(draft);
  }
  return words;
}

/*
 * A form may give each letter of a value a cell of its own ("6 6 6 4 7 3 8 2 6"), and a
 * heading may be spaced out. Four letters or more at one distance, no wider apart than a
 * cell is, are such a row, and all that stand at that distance on the line are one word
 * with their neighbor. A cell left empty is a space. The distance is taken where the
 * letters stand in their cells: at the left, in the middle, at the right, or between two.
 */
const CELL = 3;
const DISTANCES: Array<(left: Draft, right: Draft) => number> = [
  (left, right) => right.start - left.start,
  (left, right) => (right.start + right.end - left.start - left.end) / 2,
  (left, right) => right.end - left.end,
  (left, right) => right.start - left.end,
];
const isLetter = ({ text }: Draft) => text.length === 1;

/* The steps that three or more share, give or take. In order of size, so that a crowded line takes no longer. */
function sharedSteps(steps: number[]): Set<number> {
  const sorted = steps.filter((step) => step > 0).sort((left, right) => left - right);
  const isSame = (left: number, right: number, step: number) => right - left < step * 0.08;
  const shared = new Set<number>();
  sorted.slice(2).forEach((most, index) => {
    const least = sorted[index];
    for (const step of [least, sorted[index + 1], most])
      if (isSame(least, step, step) && isSame(step, most, step)) shared.add(step);
  });
  return shared;
}

function withCells(line: Draft[]): Draft[] {
  const pairs = line.slice(1).map((draft, index) => [line[index], draft] as const);
  const rows = DISTANCES.map((distance) => {
    const steps = pairs.map(([left, right]) => {
      const isNear = right.start - left.start < CELL * right.size;
      return isNear && isLetter(left) && isLetter(right) ? distance(left, right) : 0;
    });
    const shared = sharedSteps(steps);
    return steps.map((step) => shared.has(step));
  });
  const words: Draft[] = [];
  line.forEach((draft, index) => {
    if (index > 0 && rows.some((row) => row[index - 1])) extend(words.at(-1)!, draft);
    else words.push(draft);
  });
  return words;
}

/* Two colors nobody can tell apart. */
function isAlike(left: string, right: string): boolean {
  const parts = (color: string) => [1, 3, 5].map((at) => parseInt(color.slice(at, at + 2), 16));
  const other = parts(right);
  return parts(left).every((part, index) => Math.abs(part - other[index]) < 20);
}

const PAPER = "#ffffff";

/* Whether a letter is painted over, or has the color of what it stands on. When unsure, it is seen. */
export function isCovered(
  { x, y, width, size, angle, step, color }: Omit<Glyph, "text" | "known" | "reach" | "hidden">,
  areas: Area[],
): boolean {
  const radians = (angle * Math.PI) / 180;
  const across = x + (Math.cos(radians) * width) / 2 + Math.sin(radians) * size * 0.3;
  const down = y + (Math.sin(radians) * width) / 2 - Math.cos(radians) * size * 0.3;
  for (let i = areas.length - 1; i >= 0; i -= 1) {
    const area = areas[i];
    if (!isInside(area.box, across, down)) continue;
    if (area.step > step) {
      if (area.whole) return true;
      continue;
    }
    if (!color || !area.color || !isAlike(color, area.color)) return false;
    if (area.whole) return true;
  }
  return !!color && isAlike(color, PAPER);
}

/* A word is hidden when both its ends and its middle are. */
function isHidden({ letters }: Draft, areas: Area[]): boolean {
  if (letters[0].hidden) return true;
  const ends = [letters[0], letters[letters.length >> 1], letters.at(-1)!];
  return ends.every((letter) => isCovered(letter, areas));
}

const ASCENT = 0.8;
const DESCENT = 0.2;
const wordOf = ({ text, start, end, line, size }: Draft): Word => ({
  text,
  x0: start,
  x1: end,
  y0: line - ASCENT * size,
  y1: line + DESCENT * size,
});

function boxAround({ letters }: Draft): Box {
  const [first, last] = [letters[0], letters.at(-1)!];
  const [across, down] = [last.x - first.x, last.y - first.y];
  const size = first.size;
  const wide = Math.abs(across) >= Math.abs(down);
  const x0 = Math.min(first.x, last.x) - (wide ? 0 : size);
  const y0 = Math.min(first.y, last.y) - size;
  const x1 = Math.max(first.x, last.x) + (wide ? last.width : size / 4);
  return [x0, y0, x1, Math.max(first.y, last.y) + size / 4];
}

/*
 * Turned text on an upright page is a label in the margin, or a copy of the form
 * that was printed sideways. It is turned upright and set below the page, far
 * enough that no box above it takes it for its value.
 */
function setBelow(words: Word[], top: number, margin: number): Word[] {
  const left = Math.min(...words.map((word) => word.x0)) - margin;
  const first = Math.min(...words.map((word) => word.y0));
  const gap = 4 * Math.max(...words.map((word) => word.y1 - word.y0));
  return words.map((word) => ({
    ...word,
    x0: word.x0 - left,
    x1: word.x1 - left,
    y0: word.y0 - first + top + gap,
    y1: word.y1 - first + top + gap,
  }));
}

export function wordsOf({ glyphs, areas }: Painting, page: PageSize): PageWords {
  const read: PageWords = { words: [], unknown: [], hidden: 0, height: page.height };
  const isUpright = ({ angle }: Direction) => apart(angle, 0) < 3;
  const directions = directionsOf(glyphs, page).sort(
    (left, right) => right.drafts.length - left.drafts.length,
  );
  /* One direction is the page's own. */
  const main = directions.find(isUpright);
  let margin = 0;
  for (const direction of [main, ...directions.filter((each) => each !== main)]) {
    if (!direction) continue;
    const seen = direction.drafts.filter((draft) => !isHidden(draft, areas));
    read.hidden += direction.drafts.length - seen.length;
    const isKnown = ({ letters }: Draft) => letters.every((letter) => letter.known);
    const known = seen.filter(isKnown);
    for (const draft of seen)
      if (!isKnown(draft))
        read.unknown.push({ box: boxAround(draft), letters: draft.letters.length });
    const words = linesOf(known.flatMap((draft) => withoutLeaders(draft, direction.angle, page)))
      .map((line) => asWords(line).filter((_, index, all) => !isLeader(all, index)))
      .flatMap((line) => withCells(line).map(wordOf));
    if (words.length === 0) continue;
    if (direction === main) margin = Math.min(...words.map((word) => word.x0));
    const own = direction === main ? words : setBelow(words, read.height, margin);
    read.height = own.reduce((most, word) => Math.max(most, word.y1), read.height);
    read.words.push(...own);
  }
  /* A letter on its own is a symbol, unless the font it is from prints words. */
  if (!read.unknown.some(({ letters }) => letters > 1)) read.unknown = [];
  return read;
}

/* How far the page must be turned, in quarters, for most of its text to be upright. */
export function turnOf(glyphs: Glyph[]): 0 | 90 | 180 | 270 {
  const letters = new Map<number, number>([[0, 0.5]]);
  for (const { hidden, angle } of glyphs) {
    const quarter = (((Math.round(angle / 90) * 90) % 360) + 360) % 360;
    if (!hidden) letters.set(quarter, (letters.get(quarter) ?? 0) + 1);
  }
  const [most] = [...letters].sort((left, right) => right[1] - left[1])[0];
  return ((360 - most) % 360) as 0 | 90 | 180 | 270;
}
