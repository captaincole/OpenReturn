import type { Cell } from "../redact/grid";
import type { Page, Word } from "./page";
import { unwrapped } from "./wraps";

/*
 * A page's words as text that keeps the page's look: a line for each line, and
 * columns at their places, so a box number, its label and its value stay where a
 * reader expects them. A model reads this in place of the page.
 *
 * The words of one phrase have one space between them, and two phrases side by
 * side have at least two. Each phrase and word knows where it stands in the text, so what is
 * found in the text can be traced to the page, and what is found on the page
 * (boxes.ts) to the text.
 */

/* A word with its place in the layout's text. */
export interface PlacedWord extends Word {
  start: number;
  end: number;
}

/* Words with no gap between them wider than a space: a label, a value, a line of prose. */
export interface Phrase {
  words: PlacedWord[];
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  start: number;
  end: number;
}

export interface Layout {
  text: string;
  /* From top to bottom, each from left to right. */
  lines: Phrase[][];
}

/* How high something stands on the page. */
type Level = Pick<Word, "y0" | "y1">;
const height = ({ y0, y1 }: Level) => y1 - y0;
const middle = ({ y0, y1 }: Level) => (y0 + y1) / 2;

/*
 * A space in print is about a quarter of the letters' height, up to half in a
 * justified line, and more in typewriter print. A PDF gives the height of its font;
 * OCR gives the ink's, seven tenths of that where no letter goes below the line.
 */
const WIDE = 0.9;
const WIDE_INK = 1.3;

/* Two things stand on one line when they share half the height of the lower one. */
const isLevel = (one: Level, other: Level) =>
  Math.min(one.y1, other.y1) - Math.max(one.y0, other.y0) >
  Math.min(height(one), height(other)) / 2;

/*
 * The words that follow each other on one level, with no more than a space between them. A page
 * may have thousands of words, so the ends of the runs are kept by where they stand, in strips
 * across the page. Few are open at a time: an end that is left behind is dropped.
 */
const STRIP = { height: 8, most: 50 };
/* What is taller, in points, is no print. */
const TALL = 100;
function runsOf(words: Word[]): Word[][] {
  const runs: Word[][] = [];
  const strips = new Map<number, Set<Word[]>>();
  const isNext = (word: Word, last: Word) => {
    const [low, high] = [height(last), height(word)].sort((left, right) => left - right);
    /* A pen stroke read with a word makes it as high as two lines. */
    return high < 2.5 * low && Math.abs(word.x0 - last.x1) < WIDE * low && isLevel(last, word);
  };
  for (const word of [...words].sort((left, right) => left.x0 - right.x0)) {
    const [top, bottom] = [word.y0, word.y1].map((edge) => Math.floor(edge / STRIP.height));
    const own =
      height(word) > TALL ? [] : Array.from({ length: bottom - top + 1 }, (_, at) => at + top);
    let run: Word[] | undefined;
    for (const strip of own) {
      for (const each of strips.get(strip) ?? []) {
        const last = each.at(-1)!;
        if (word.x0 - last.x1 > WIDE * height(last)) strips.get(strip)!.delete(each);
        else if (isNext(word, last) && !(run && run[0].x0 <= each[0].x0)) run = each;
      }
    }
    if (run) run.push(word);
    else runs.push((run = [word]));
    for (const strip of own) {
      const ends = strips.get(strip) ?? new Set();
      strips.set(strip, ends.add(run));
      if (ends.size > STRIP.most) ends.delete([...ends][0]);
    }
  }
  return runs;
}

/* Words that go on one line, and how high the first of them stand. */
interface Row extends Level {
  words: Word[];
}
/* From top to bottom, each row put with the one before it where the two belong together. */
function joined(rows: Row[], belong: (row: Row, next: Row) => boolean): Row[] {
  const all: Row[] = [];
  for (const row of rows) {
    const last = all.at(-1);
    if (last && belong(last, row)) last.words.push(...row.words);
    else all.push({ ...row, words: [...row.words] });
  }
  return all;
}

/*
 * A run goes on one line as a whole, by how high its words stand on average: each by itself may
 * be nearer to the next line. The runs on one level go together first, a label and its amount:
 * where the next column stands half a line lower, a hair would part them.
 */
function linesOf(words: Word[]): Word[][] {
  const mean = (run: Word[], side: "y0" | "y1") =>
    run.reduce((sum, word) => sum + word[side], 0) / run.length;
  const runs = runsOf(words)
    .map((run): Row => ({ words: run, y0: mean(run, "y0"), y1: mean(run, "y1") }))
    .sort((left, right) => middle(left) - middle(right));
  const isBeside = (row: Row, next: Row) => {
    const [low, high] = [height(row), height(next)].sort((left, right) => left - right);
    /* A brace over two lines is on the level of neither. */
    return high < 1.5 * low && middle(next) - middle(row) < low / 8;
  };
  const rows = joined(runs, isBeside);
  return joined(rows, isLevel).map((line) => line.words.sort((left, right) => left.x0 - right.x0));
}

function phrasesOf(line: Word[]): Word[][] {
  const phrases: Word[][] = [];
  for (const word of line) {
    const last = phrases.at(-1)?.at(-1);
    const wide = word.ocr ? WIDE_INK : WIDE;
    const near = last && word.x0 - last.x1 < wide * Math.max(height(last), height(word));
    if (near) phrases.at(-1)!.push(word);
    else phrases.push([word]);
  }
  return phrases;
}

const textOf = (words: Word[]) => words.map((word) => word.text).join(" ");
const widthOf = (words: Word[]) => words.at(-1)!.x1 - words[0].x0;

/* The points one character of text stands for: the page's usual letter width, within reason. */
function columnWidth(phrases: Word[][]): number {
  const widths = phrases
    .map((words) => widthOf(words) / textOf(words).length)
    .sort((left, right) => left - right);
  return Math.min(6, Math.max(3, widths[Math.floor(widths.length / 2)] ?? 5));
}

function placed(words: Word[], start: number): Phrase {
  let at = start;
  const own = words.map((word): PlacedWord => {
    const from = at;
    at += word.text.length + 1;
    return { ...word, start: from, end: at - 1 };
  });
  return {
    words: own,
    x0: words[0].x0,
    x1: Math.max(...words.map((word) => word.x1)),
    y0: Math.min(...words.map((word) => word.y0)),
    y1: Math.max(...words.map((word) => word.y1)),
    start,
    end: at - 1,
  };
}

/* A page of a tax form has some 200 columns, a wide one 400. A wider one is set closer, or its spaces fill the memory. */
const MOST_COLUMNS = 500;

export function layOut(page: Page): Layout {
  const rows = unwrapped(linesOf(page.words.filter((word) => word.text.trim())).map(phrasesOf));
  const left = Math.min(...page.words.map((word) => word.x0));
  const right = Math.max(...page.words.map((word) => word.x1));
  const unit = Math.max(columnWidth(rows.flat()), (right - left) / MOST_COLUMNS);
  let text = "";
  let below = 0;
  const lines = rows.map((phrases) => {
    const top = Math.min(...phrases.flat().map((word) => word.y0));
    /* One empty line for any space wider than a line. */
    if (text) text += top - below > height(phrases[0][0]) ? "\n\n" : "\n";
    const lineStart = text.length;
    const line = phrases.map((words, index) => {
      const column = Math.round((words[0].x0 - left) / unit);
      const gap = Math.max(index > 0 ? 2 : 0, column - (text.length - lineStart));
      text += " ".repeat(gap);
      const phrase = placed(words, text.length);
      text += textOf(words);
      return phrase;
    });
    below = Math.max(...line.map((phrase) => phrase.y1));
    return line;
  });
  return { text, lines };
}

/*
 * The page's lines as rows of cells, by the places on the page: small print is wider in the
 * text than on paper, and shifts what stands beside it.
 */
export const rowsOn = ({ text, lines }: Layout): Cell[][] =>
  lines.map((line) =>
    line.map(({ start, end, x0, x1 }) => ({
      text: text.slice(start, end),
      start,
      from: x0,
      to: x1,
    })),
  );
