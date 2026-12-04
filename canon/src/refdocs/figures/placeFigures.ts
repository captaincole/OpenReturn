import type { PositionedText } from "../face/pageLines";
import type { Figure } from "./figureFile";
import { frameOf } from "./figureFrame";
import { figureRows } from "./figureText";

/*
 * Finds a chart's words on its page. Each box and the title must be made of
 * the page's own text items, so a figures file cannot hold a word the page
 * does not print. The items it uses, and the arrow words around them, leave
 * the page's text: they are the chart, and they read as noise in row order.
 */

export interface PlacedFigure {
  id: string;
  title: string;
  /** The chart as text: its title, then one row per box with its arrows. */
  rows: string[];
  /** The part of the page that shows the chart, in PDF points (y goes up). */
  region: FigureRegion;
}

export interface FigureRegion {
  left: number;
  right: number;
  bottom: number;
  top: number;
}

// "Yes", "No", "Start here:" and the arrowheads: the words on and around the arrows.
const ARROW_WORD_RE = /^(?:yes|no|start|here:?|start here:?|[▶▲▼◀►◄➔→←↑↓]+)$/i;
// Two items closer than this in y (PDF points) sit on one printed line.
const SAME_LINE_POINTS = 3;
// A text item's height above its baseline, about one line.
export const LINE_HEIGHT_POINTS = 8;
// How far outside the chart's own words an arrow word can sit.
const ARROW_MARGIN_X = 30;
const ARROW_MARGIN_Y = 20;

const squash = (text: string): string => text.replace(/\s+/g, "");
// "$" and a row of underscores: a blank to write an amount in, inside a box. A lone period is a stray mark.
const FILL_IN_MARK_RE = /^[$_.\s]+$/;
const isArrowWord = (item: PositionedText): boolean =>
  ARROW_WORD_RE.test(item.str.trim()) || FILL_IN_MARK_RE.test(item.str);

/*
 * The words of one box follow each other: on a line, the next item starts near
 * the end of the one before; a new line is at most a few lines down. A phrase
 * that two boxes share then cannot be spelled with one half from each box.
 */
const MAX_GAP_ON_LINE_POINTS = 40;
const MAX_LINE_STEP_POINTS = 40;
// A footnote's raised number sits a little above and left of the footnote's first words.
const RAISED_MARK_GAP_POINTS = 12;
// A footnote mark in a sentence ("Did you1 have", "relief.2") is printed up to this far above its line.
const RAISED_MARK_RISE_POINTS = 6;
const RAISED_MARK_RE = /^[\d*]{1,2}$/;
const isRaisedMark = (item: PositionedText): boolean => RAISED_MARK_RE.test(item.str.trim());

/* True when `next` is on the printed line of `prev`; a footnote mark sits above its line. */
function onOneLine(prev: PositionedText, next: PositionedText): boolean {
  const down = prev.y - next.y;
  if (Math.abs(down) <= SAME_LINE_POINTS) return true;
  if (isRaisedMark(next)) return down < 0 && -down <= RAISED_MARK_RISE_POINTS;
  if (isRaisedMark(prev)) return down > 0 && down <= RAISED_MARK_RISE_POINTS;
  return false;
}

/* How far `next` is from `prev` in reading order: right on the same line, else below. Infinity when it does not follow. */
function readingDistance(taken: readonly PositionedText[], next: PositionedText): number {
  const prev = taken[taken.length - 1];
  const down = prev.y - next.y;
  if (onOneLine(prev, next)) {
    const gap = next.x - (prev.x + prev.width);
    const follows = next.x >= prev.x && gap <= MAX_GAP_ON_LINE_POINTS;
    return follows ? (next.x - prev.x) / 1000 : Infinity;
  }
  // A new line starts under the words taken so far, not in the box beside them.
  const left = Math.min(...taken.map((item) => item.x));
  const right = Math.max(...taken.map((item) => item.x + item.width));
  const under = next.x <= right + RAISED_MARK_GAP_POINTS && next.x + next.width >= left;
  const below = down > 0 && down <= MAX_LINE_STEP_POINTS && under;
  return below ? down + Math.abs(next.x - prev.x) / 10 : Infinity;
}

/*
 * The next items to try for `remaining`: each spells its start. The first
 * item of a text is the longest one, so a lone letter of the form ("C") does
 * not start "CHART 1"; a later item is the nearest in reading order.
 */
function nextItems(
  remaining: string,
  pool: ReadonlySet<PositionedText>,
  taken: readonly PositionedText[],
): PositionedText[] {
  const prev = taken.at(-1);
  return [...pool]
    .filter((item) => {
      const word = squash(item.str);
      return word.length > 0 && remaining.startsWith(word) && !taken.includes(item);
    })
    .map((item) => ({
      item,
      cost: prev ? readingDistance(taken, item) : -squash(item.str).length - item.y / 1000,
    }))
    .filter((candidate) => candidate.cost !== Infinity)
    .sort((left, right) => left.cost - right.cost)
    .map((candidate) => candidate.item);
}

function spell(
  remaining: string,
  pool: ReadonlySet<PositionedText>,
  taken: readonly PositionedText[],
): PositionedText[] | null {
  if (remaining.length === 0) return [...taken];
  for (const item of nextItems(remaining, pool, taken)) {
    const rest = remaining.slice(squash(item.str).length);
    const found = spell(rest, pool, [...taken, item]);
    if (found) return found;
  }
  return null;
}

/* The items that spell `text`, in reading order, taken out of `pool`; null when the page has no such text. */
function takeText(text: string, pool: Set<PositionedText>): PositionedText[] | null {
  const taken = spell(squash(text), pool, []);
  for (const item of taken ?? []) pool.delete(item);
  return taken;
}

function regionOf(items: readonly PositionedText[]): FigureRegion {
  return {
    left: Math.min(...items.map((item) => item.x)),
    right: Math.max(...items.map((item) => item.x + item.width)),
    bottom: Math.min(...items.map((item) => item.y)),
    top: Math.max(...items.map((item) => item.y + LINE_HEIGHT_POINTS)),
  };
}

const inside = (item: PositionedText, region: FigureRegion, marginX = 0, marginY = 0): boolean =>
  item.x >= region.left - marginX &&
  item.x <= region.right + marginX &&
  item.y >= region.bottom - marginY &&
  item.y <= region.top + marginY;

/*
 * Takes one chart's words from the pool, and fails on a word the transcription
 * has wrong or leaves out. Returns the region of everything it took.
 */
function placeOne(
  figure: Figure,
  title: PositionedText[],
  pool: Set<PositionedText>,
): FigureRegion {
  const used = figure.keepTitle ? [] : [...title];
  const takeBelowTitle = (text: string, what: string): void => {
    const below = new Set([...pool].filter((item) => item.y < title[0].y));
    const taken = takeText(text, below);
    if (!taken) {
      throw new Error(
        `figure ${figure.id}, ${what}: page ${figure.page} does not print "${text}" below the title`,
      );
    }
    for (const item of taken) pool.delete(item);
    used.push(...taken);
  };
  const unchecked = new Set(figure.uncheckedBoxes ?? []);
  for (const [name, text] of Object.entries(figure.boxes)) {
    if (!unchecked.has(name)) takeBelowTitle(text, `box "${name}"`);
  }
  // "Yes" and "No" sit on many arrows; any other answer is printed once, like a box.
  const answers = figure.arrows.flatMap((arrow) => (arrow.answer ? [arrow.answer] : []));
  const printedOnce = [...new Set(answers)].filter((answer) => !ARROW_WORD_RE.test(answer));
  for (const answer of printedOnce) takeBelowTitle(answer, `the arrow word "${answer}"`);
  // Notes last: a short note ("Notes") must not take a word that a box prints.
  for (const note of figure.notes ?? []) takeBelowTitle(note, "a note");
  const region = regionOf(used);
  for (const item of [...pool]) {
    if (squash(item.str).length === 0) continue;
    if (isArrowWord(item)) {
      if (inside(item, region, ARROW_MARGIN_X, ARROW_MARGIN_Y)) {
        pool.delete(item);
        used.push(item);
      }
    } else if (inside(item, region)) {
      // The words of an unchecked box: they leave the page with the chart.
      if (unchecked.size > 0) {
        pool.delete(item);
        used.push(item);
        continue;
      }
      throw new Error(
        `figure ${figure.id}: page ${figure.page} prints "${item.str}" inside the chart, and no box has it`,
      );
    }
  }
  return regionOf(used);
}

/*
 * `figures` are the charts of one page, `items` that page's text. Returns the
 * page's text with the charts taken out. Titles are found first, so a box of
 * the upper chart cannot take the words of the lower one's title.
 */
export function placeFigures(
  items: readonly PositionedText[],
  figures: readonly Figure[],
): { rest: PositionedText[]; placed: PlacedFigure[] } {
  const pool = new Set(items);
  const titled = figures.map((figure) => {
    // A kept title is found, not taken: it stays in the page's text.
    const title = figure.keepTitle
      ? spell(squash(figure.title), pool, [])
      : takeText(figure.title, pool);
    if (!title) {
      throw new Error(
        `figure ${figure.id}: page ${figure.page} does not print the title "${figure.title}"`,
      );
    }
    return { figure, title };
  });
  // Top chart last: each chart then searches only what the charts below it left.
  const bottomUp = [...titled].sort((upper, lower) => upper.title[0].y - lower.title[0].y);
  const regions = new Map<string, FigureRegion>();
  for (const { figure, title } of bottomUp) regions.set(figure.id, placeOne(figure, title, pool));
  const rest = items.filter((item) => pool.has(item));
  const printed = rest
    .filter((item) => squash(item.str).length > 0)
    .map((item) => regionOf([item]));
  const frame = (id: string): FigureRegion => {
    const others = [...regions].filter(([other]) => other !== id).map(([, region]) => region);
    return frameOf(regions.get(id)!, [...printed, ...others]);
  };
  return {
    rest,
    placed: figures.map((figure) => ({
      id: figure.id,
      title: figure.title,
      rows: figureRows(figure),
      region: frame(figure.id),
    })),
  };
}
