import { type Gray, gray, half } from "./gray";

/*
 * Finds the sheet of paper in a photo, so that the table around it is left out and a
 * page seen at an angle can be straightened. The paper is the large even area in the
 * middle: its light may change slowly (a lamp, a shadow), but at its edge it changes
 * at once.
 */

export type Point = readonly [atX: number, atY: number];
/* The corners of the page in the picture: top left, top right, bottom right, bottom left. */
export type Corners = readonly [Point, Point, Point, Point];

const SMALL = 600;

/* The largest (or smallest) value around each pixel: letters go, and what is wider than them stays. */
function spread(from: Gray, reach: number, largest: boolean): Gray {
  const pass = (picture: Gray, step: number, place: (at: number) => number, length: number) => {
    const out = gray(picture.width, picture.height);
    picture.data.forEach((_, at) => {
      const own = place(at);
      let value = largest ? 0 : 255;
      for (
        let near = Math.max(-reach, -own);
        near <= Math.min(reach, length - 1 - own);
        near += 1
      ) {
        const each = picture.data[at + near * step];
        if (largest ? each > value : each < value) value = each;
      }
      out.data[at] = value;
    });
    return out;
  };
  const { width, height } = from;
  const rows = pass(from, 1, (at) => at % width, width);
  return pass(rows, width, (at) => Math.floor(at / width), height);
}

/* The parts of the picture with no sharp change of light in them, numbered; 0 is an edge: a tenth of the light within four pixels. */
const SHARP = 0.1;
function areas({ width, height, data }: Gray): { labels: Int32Array; sizes: number[] } {
  const labels = new Int32Array(data.length);
  const sizes = [0];
  const smooth = (at: number) => {
    const [atX, atY] = [at % width, Math.floor(at / width)];
    const across = data[at + Math.min(2, width - 1 - atX)] - data[at - Math.min(2, atX)];
    const down =
      data[at + width * Math.min(2, height - 1 - atY)] - data[at - width * Math.min(2, atY)];
    return Math.hypot(across, down) < Math.max(4, SHARP * data[at]);
  };
  const stack: number[] = [];
  for (let start = 0; start < data.length; start += 1) {
    if (labels[start] || !smooth(start)) continue;
    const label = sizes.length;
    let size = 0;
    labels[start] = label;
    stack.push(start);
    while (stack.length) {
      const at = stack.pop()!;
      size += 1;
      const atX = at % width;
      for (const next of [
        atX > 0 ? at - 1 : -1,
        atX < width - 1 ? at + 1 : -1,
        at - width,
        at + width,
      ]) {
        if (next < 0 || next >= data.length || labels[next] || !smooth(next)) continue;
        labels[next] = label;
        stack.push(next);
      }
    }
    sizes.push(size);
  }
  return { labels, sizes };
}

/* How wide and how high each area is. */
type Sides = readonly [across: number, down: number];
function sidesOf(labels: Int32Array, width: number, count: number): Sides[] {
  const edges = Array.from({ length: count }, () => [Infinity, -1, Infinity, -1]);
  labels.forEach((label, at) => {
    const own = edges[label];
    const [atX, atY] = [at % width, Math.floor(at / width)];
    if (atX < own[0]) own[0] = atX;
    if (atX > own[1]) own[1] = atX;
    if (atY < own[2]) own[2] = atY;
    if (atY > own[3]) own[3] = atY;
  });
  return edges.map(([left, right, top, bottom]) => [right - left + 1, bottom - top + 1]);
}

/* A fold parts a page into two of one width (or height), which meet once, all along it. A table lies around more than one side. */
const isFold = (one: Sides, two: Sides, length: number) =>
  [0, 1].some((side) => {
    const [short, long] = [Math.min(one[side], two[side]), Math.max(one[side], two[side])];
    return short > 0.85 * long && length > 0.3 * long && length < 1.3 * long;
  });

/*
 * Joins the areas that a fold in the paper parts: the light is the same on both sides of
 * it, or not much less on one when the fold is deep. At the paper's edge it is not, or the
 * page could not be told from the table. A part that is not joined would be cut off.
 */
const [SAME, SHADED] = [0.92, 0.7];
/* How far apart two places are of which the light is compared, on both sides of an edge. */
const ACROSS = 8;
function joined({ width, height, data }: Gray, labels: Int32Array, sizes: number[]): void {
  const meetings = new Map<string, { labels: [number, number]; ratios: number[] }>();
  const meet = (from: number, to: number) => {
    const [first, second] = [labels[from], labels[to]];
    if (!first || !second || first === second) return;
    const own = first < second;
    const key = own ? `${first} ${second}` : `${second} ${first}`;
    const meeting = meetings.get(key) ?? {
      labels: own ? [first, second] : [second, first],
      ratios: [],
    };
    meetings.set(key, meeting);
    meeting.ratios.push(Math.min(data[from], data[to]) / Math.max(data[from], data[to], 1));
  };
  for (let atY = 0; atY < height; atY += 1) {
    for (let atX = 0; atX < width; atX += 1) {
      if (atX + ACROSS < width) meet(atY * width + atX, atY * width + atX + ACROSS);
      if (atY + ACROSS < height) meet(atY * width + atX, (atY + ACROSS) * width + atX);
    }
  }
  const sides = sidesOf(labels, width, sizes.length);
  const into = sizes.map((_, label) => label);
  for (const { labels: pair, ratios } of meetings.values()) {
    const [first, second] = pair.map((label) => into[label]);
    const usual = ratios.sort((left, right) => left - right)[ratios.length >> 1];
    const least = isFold(sides[pair[0]], sides[pair[1]], ratios.length / ACROSS) ? SHADED : SAME;
    if (first === second || ratios.length < 0.1 * Math.min(width, height) || usual < least)
      continue;
    into.forEach((label, at) => {
      if (label === second) into[at] = first;
    });
    sizes[first] += sizes[second];
    sizes[second] = 0;
  }
  labels.forEach((label, at) => (labels[at] = into[label]));
}

/* Of the large areas the lightest: a dark table around the page may be larger than the page. */
const LARGE = 0.15;
function lightest({ data }: Gray, labels: Int32Array, sizes: number[]): number | undefined {
  const light = sizes.map(() => 0);
  labels.forEach((label, at) => (light[label] += data[at]));
  const large = sizes.flatMap((size, label) =>
    label > 0 && size > LARGE * data.length ? [label] : [],
  );
  const of = (label: number) => light[label] / sizes[label];
  return large.sort((left, right) => of(right) - of(left))[0];
}

/* The outermost pixels of an area in each row and column. */
function outline(labels: Int32Array, label: number, width: number, height: number): Point[] {
  const points: Point[] = [];
  for (let atY = 0; atY < height; atY += 1) {
    const row = labels.subarray(atY * width, (atY + 1) * width);
    const first = row.indexOf(label);
    if (first >= 0) points.push([first, atY], [row.lastIndexOf(label), atY]);
  }
  for (let atX = 0; atX < width; atX += 1) {
    let [first, last] = [-1, -1];
    for (let atY = 0; atY < height; atY += 1) {
      if (labels[atY * width + atX] !== label) continue;
      if (first < 0) first = atY;
      last = atY;
    }
    if (first >= 0) points.push([atX, first], [atX, last]);
  }
  return points;
}

const farthest = (points: Point[], of: (point: Point) => number): Point =>
  points.reduce((best, each) => (of(each) > of(best) ? each : best));

/* across x + down y = sum, with across and down of length one: through most of the points, those off it left out. */
type Line = readonly [across: number, down: number, sum: number];
function lineThrough(points: Point[]): Line {
  let kept = points;
  let line: Line = [0, 0, 0];
  for (let round = 0; round < 5; round += 1) {
    const count = kept.length;
    const atX = kept.reduce((sum, [each]) => sum + each, 0) / count;
    const atY = kept.reduce((sum, [, each]) => sum + each, 0) / count;
    let [xx, xy, yy] = [0, 0, 0];
    for (const [px, py] of kept) {
      xx += (px - atX) ** 2;
      xy += (px - atX) * (py - atY);
      yy += (py - atY) ** 2;
    }
    const angle = 0.5 * Math.atan2(2 * xy, xx - yy);
    const [across, down] = [-Math.sin(angle), Math.cos(angle)];
    line = [across, down, across * atX + down * atY];
    const off = ([px, py]: Point) => Math.abs(across * px + down * py - line[2]);
    const usual = kept.map(off).sort((left, right) => left - right)[Math.floor(count * 0.6)];
    const near = kept.filter((point) => off(point) <= Math.max(1, 2 * usual));
    if (near.length < 8) break;
    kept = near;
  }
  return line;
}

function crossing(one: Line, two: Line): Point {
  const size = one[0] * two[1] - one[1] * two[0];
  return [(one[2] * two[1] - one[1] * two[2]) / size, (one[0] * two[2] - one[2] * two[0]) / size];
}

export const apart = ([x0, y0]: Point, [x1, y1]: Point) => Math.hypot(x1 - x0, y1 - y0);

/* Each side again, through the points of the outline that lie along it. */
function fitted(corners: Corners, points: Point[], reach: number): Corners | undefined {
  const sides = corners.map((from, at): Line | undefined => {
    const to = corners[(at + 1) % 4];
    const length = apart(from, to);
    const [alongX, alongY] = [(to[0] - from[0]) / length, (to[1] - from[1]) / length];
    const own = points.filter(([atX, atY]) => {
      const along = (atX - from[0]) * alongX + (atY - from[1]) * alongY;
      const off = Math.abs((atY - from[1]) * alongX - (atX - from[0]) * alongY);
      return along > 0.06 * length && along < 0.94 * length && off < reach;
    });
    return own.length < 0.3 * length ? undefined : lineThrough(own);
  });
  const [top, right, bottom, left] = sides;
  if (!top || !right || !bottom || !left) return undefined;
  return [
    crossing(top, left),
    crossing(top, right),
    crossing(right, bottom),
    crossing(bottom, left),
  ];
}

/* Whether these can be the corners of a page seen from above: each near a right angle. */
const isPage = (corners: Corners) =>
  corners.every(([atX, atY], at) => {
    const [[nextX, nextY], [lastX, lastY]] = [corners[(at + 1) % 4], corners[(at + 3) % 4]];
    const turn = (nextX - atX) * (lastY - atY) - (nextY - atY) * (lastX - atX);
    const sizes = Math.hypot(nextX - atX, nextY - atY) * Math.hypot(lastX - atX, lastY - atY);
    return turn > 0.8 * sizes;
  });

/* The corners of the sheet, or nothing: a scan with no table around it, a page cut off by the picture's edge. */
export function sheetIn(picture: Gray): Corners | undefined {
  let small = picture;
  let scale = 1;
  while (Math.max(small.width, small.height) > SMALL * 1.5) {
    small = half(small);
    scale *= 2;
  }
  const { width, height } = small;
  const even = spread(spread(small, 4, true), 4, false);
  const { labels, sizes } = areas(even);
  joined(even, labels, sizes);
  const label = lightest(even, labels, sizes);
  if (!label) return undefined;
  const points = outline(labels, label, width, height);
  let corners: Corners | undefined = [
    farthest(points, ([atX, atY]) => -atX - atY),
    farthest(points, ([atX, atY]) => atX - atY),
    farthest(points, ([atX, atY]) => atX + atY),
    farthest(points, ([atX, atY]) => atY - atX),
  ];
  for (const reach of [0.05, 0.02]) {
    corners = corners && fitted(corners, points, reach * Math.max(width, height));
  }
  if (!corners || !isPage(corners)) return undefined;
  return corners.map(([atX, atY]) => [atX * scale, atY * scale]) as unknown as Corners;
}
