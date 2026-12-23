import { blobsOf } from "./blobs";
import { type Gray, gray } from "./gray";

/*
 * Makes the paper white and takes the form's lines away, so that what is left is print.
 */

/* Cells of the paper's light: larger than a letter's strokes, smaller than a shadow. */
const CELL = 16;

/* How light the paper is around each cell: the light end of its pixels, and of its neighbors' where print fills it. */
function paper({ width, height, data }: Gray): {
  across: number;
  down: number;
  light: Float32Array;
} {
  const across = Math.ceil(width / CELL);
  const down = Math.ceil(height / CELL);
  const own = new Float32Array(across * down);
  const counts = new Uint16Array(256);
  for (let row = 0; row < down; row += 1) {
    for (let column = 0; column < across; column += 1) {
      counts.fill(0);
      let total = 0;
      for (let atY = row * CELL; atY < Math.min(height, (row + 1) * CELL); atY += 1) {
        for (let atX = column * CELL; atX < Math.min(width, (column + 1) * CELL); atX += 1) {
          counts[data[atY * width + atX]] += 1;
          total += 1;
        }
      }
      let level = 255;
      for (let left = total * 0.2; level > 0 && (left -= counts[level]) > 0;) level -= 1;
      own[row * across + column] = level;
    }
  }
  const spread = window(own, across, down, 2, (values) => Math.max(...values));
  const light = window(
    spread,
    across,
    down,
    2,
    (values) => values.reduce((sum, each) => sum + each) / values.length,
  );
  return { across, down, light };
}

function window(
  cells: Float32Array,
  across: number,
  down: number,
  reach: number,
  of: (values: number[]) => number,
): Float32Array {
  const pass = (from: Float32Array, step: number, length: number, place: (at: number) => number) =>
    from.map((_, at) => {
      const own = place(at);
      const values: number[] = [];
      for (
        let near = Math.max(0, own - reach);
        near <= Math.min(length - 1, own + reach);
        near += 1
      ) {
        values.push(from[at + (near - own) * step]);
      }
      return of(values);
    });
  const rows = pass(cells, 1, across, (at) => at % across);
  return pass(rows, across, down, (at) => Math.floor(at / across));
}

/* The picture with even, white paper: each pixel by how much darker it is than the paper around it. */
export function evenPaper(from: Gray): Gray {
  const { across, down, light } = paper(from);
  const { width, height, data } = from;
  const out = gray(width, height);
  for (let atY = 0, at = 0; atY < height; atY += 1) {
    const cellY = Math.min(down - 1.001, Math.max(0, (atY + 0.5) / CELL - 0.5));
    const row = Math.min(Math.max(0, down - 2), Math.floor(cellY));
    const below = down > 1 ? cellY - row : 0;
    for (let atX = 0; atX < width; atX += 1, at += 1) {
      const cellX = Math.min(across - 1.001, Math.max(0, (atX + 0.5) / CELL - 0.5));
      const column = Math.min(Math.max(0, across - 2), Math.floor(cellX));
      const right = across > 1 ? cellX - column : 0;
      const cell = row * across + column;
      const next = down > 1 ? cell + across : cell;
      const beside = across > 1 ? 1 : 0;
      const upper = light[cell] + (light[cell + beside] - light[cell]) * right;
      const lower = light[next] + (light[next + beside] - light[next]) * right;
      const white = Math.max(16, upper + (lower - upper) * below);
      out.data[at] = Math.min(255, (255 * data[at]) / white);
    }
  }
  return out;
}

/* The value that parts ink from paper best (Otsu). */
function threshold({ data }: Gray): number {
  const counts = new Float64Array(256);
  for (const value of data) counts[value] += 1;
  const total = data.length;
  let sum = 0;
  counts.forEach((count, value) => (sum += count * value));
  let [best, at, dark, darkSum] = [0, 128, 0, 0];
  for (let value = 0; value < 255; value += 1) {
    dark += counts[value];
    darkSum += counts[value] * value;
    if (dark === 0 || dark === total) continue;
    const between =
      dark * (total - dark) * (darkSum / dark - (sum - darkSum) / (total - dark)) ** 2;
    if (between > best) [best, at] = [between, value];
  }
  return at;
}

/* Darker than this is ink: the gray edge of a letter counts, a stain does not. */
export const inkOf = (page: Gray): number => Math.min(200, threshold(page) + 20);

/* The same picture with rows for columns, so that one function does both directions. */
export function sideways({ width, height, data }: Gray): Gray {
  const out = gray(height, width);
  for (let atY = 0; atY < height; atY += 1) {
    for (let atX = 0; atX < width; atX += 1) out.data[atX * height + atY] = data[atY * width + atX];
  }
  return out;
}

/* A stroke of a letter is shorter than this and a form's line longer; a line is thinner than a bar with print in it. At 300 dots an inch. */
const LINE = { length: 100, width: 10, gap: 2 };

/* The level runs of ink that are too long for a letter: [row, first, last], three numbers each. */
function longRuns({ width, height, data }: Gray, ink: number): number[] {
  const runs: number[] = [];
  for (let atY = 0; atY < height; atY += 1) {
    const row = atY * width;
    let start = -1;
    let last = -1;
    for (let atX = 0; atX <= width; atX += 1) {
      if (atX < width && data[row + atX] < ink) {
        if (start < 0) start = atX;
        last = atX;
      } else if (start >= 0 && (atX === width || atX - last > LINE.gap)) {
        if (last - start >= LINE.length) runs.push(atY, start, last);
        start = -1;
      }
    }
  }
  return runs;
}

/* The same runs as marks on the picture with rows for columns. */
function marksAcross(runs: number[], width: number, height: number): Uint8Array {
  const marks = new Uint8Array(width * height);
  for (let at = 0; at < runs.length; at += 3) {
    for (let atY = runs[at + 1]; atY <= runs[at + 2]; atY += 1) marks[atY * width + runs[at]] = 1;
  }
  return marks;
}

/*
 * Whitens the lines that these runs are part of, with their gray edge. Where the ink is
 * taller than the line usually is, a letter crosses or touches it, and it stays: without
 * the foot that stands on a line, a 5 is no 5. Only a line of the other direction does not.
 */
function whiten(to: Gray, from: Gray, ink: number, runs: number[], across: Uint8Array): void {
  const { width, height, data } = from;
  const isInk = (atX: number, atY: number) =>
    atY >= 0 && atY < height && data[atY * width + atX] < ink;
  for (let at = 0; at < runs.length; at += 3) {
    const [atY, first, last] = [runs[at], runs[at + 1], runs[at + 2]];
    const tops: number[] = [];
    const heights: number[] = [];
    for (let atX = first; atX <= last; atX += 1) {
      let [top, bottom] = [atY, atY];
      while (atY - top <= LINE.width && isInk(atX, top - 1)) top -= 1;
      while (bottom - atY <= LINE.width && isInk(atX, bottom + 1)) bottom += 1;
      tops.push(top);
      heights.push(bottom - top + 1);
    }
    const usual = [...heights].sort((left, right) => left - right)[heights.length >> 1];
    if (usual > LINE.width) continue;
    /* A stroke is some pixels wide; one alone is grain at the line's edge. */
    const taller = heights.map((each) => each > usual + 1);
    const isStroke = (each: number) =>
      taller[each] &&
      [-2, -1, 0].some((from) => [0, 1, 2].every((near) => taller[each + from + near]));
    for (let atX = first; atX <= last; atX += 1) {
      const crossed = across[atY * width + atX] === 1;
      if (!crossed && isStroke(atX - first)) continue;
      const top = crossed ? atY - usual : tops[atX - first];
      const end = crossed ? atY + usual : top + heights[atX - first] - 1;
      for (let row = Math.max(0, top - 2); row <= Math.min(height - 1, end + 2); row += 1) {
        to.data[row * width + atX] = 255;
      }
    }
  }
}

/* The picture without the lines and boxes of the form: a line that touches a digit makes another digit of it. */
export function withoutLines(from: Gray, ink: number): Gray {
  const { width, height } = from;
  const turned = sideways(from);
  const level = longRuns(from, ink);
  const upright = longRuns(turned, ink);
  const once = { ...from, data: from.data.slice() };
  whiten(once, from, ink, level, marksAcross(upright, width, height));
  const again = sideways(once);
  whiten(again, turned, ink, upright, marksAcross(level, height, width));
  return sideways(again);
}

/* The mean of the pixels up to `reach` away along each row, twice, which is close to a soft blur. */
function smoothRows({ width, height, data }: Gray, reach: number): Gray {
  const once = (from: Uint8Array): Uint8Array => {
    const to = new Uint8Array(from.length);
    const count = 2 * reach + 1;
    for (let row = 0; row < from.length; row += width) {
      let sum = from[row] * (reach + 1);
      for (let atX = 1; atX <= reach; atX += 1) sum += from[row + Math.min(atX, width - 1)];
      for (let atX = 0; atX < width; atX += 1) {
        to[row + atX] = sum / count + 0.5;
        sum +=
          from[row + Math.min(width - 1, atX + reach + 1)] - from[row + Math.max(0, atX - reach)];
      }
    }
    return to;
  };
  return { width, height, data: once(once(data)) };
}

const smooth = (from: Gray, reach: number): Gray =>
  sideways(smoothRows(sideways(smoothRows(from, reach)), reach));

/* Specks of ink far smaller than a letter. A clean page has some hundreds, a grainy one many thousands. */
const GRAINY = { size: 8, most: 1500 };
export const isGrainy = (page: Gray): boolean =>
  blobsOf(page, threshold(page), 0).filter(
    ({ x0, y0, x1, y1 }) => x1 - x0 < GRAINY.size && y1 - y0 < GRAINY.size,
  ).length > GRAINY.most;

interface Levels {
  ink: number;
  paper: number;
}
/* What is nearly white made white and what is nearly black made black. */
function stretched({ width, height, data }: Gray, { ink, paper }: Levels): Gray {
  const values = data.map((value) =>
    Math.max(0, Math.min(255, (255 * (value - ink)) / (paper - ink))),
  );
  return { width, height, data: values };
}

/*
 * The page without the grain of a dark photo or a fax: each pixel the mean of those
 * around it. It costs thin print a little, so it is for a page where grain would be
 * taken for print.
 */
export const withoutGrain = (page: Gray): Gray =>
  stretched(smooth(page, 1), { ink: 40, paper: 215 });

/*
 * The same for a photo so dark that its grain is as large as a letter's stroke: more of
 * it is evened out, and what that took from the strokes is given back.
 */
const EDGE = 1.5;
export function withoutCoarseGrain(page: Gray): Gray {
  const even = smooth(page, 2);
  const wide = smooth(even, 3);
  const data = even.data.map((value, at) =>
    Math.max(0, Math.min(255, value + EDGE * (value - wide.data[at]))),
  );
  return stretched({ ...even, data }, { ink: 60, paper: 220 });
}
