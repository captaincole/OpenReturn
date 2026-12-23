import { type Gray, type Matrix, redrawn, times } from "./gray";
import { evenPaper, inkOf, sideways, withoutLines } from "./ink";
import { type Corners, type Point, sheetIn } from "./sheet";
import { lieOf } from "./skew";

/*
 * Where each point of the upright page is in the picture: the sheet of paper found, seen
 * from straight above, turned until its lines of print are level.
 */
export interface Upright {
  /* The page's size in pixels, and the matrix from it to the picture. */
  width: number;
  height: number;
  back: Matrix;
}

/* The size of print the engine was trained on, in dots an inch, and a letter page at that size. */
export const DOTS = 300;
const PAGE = 8.5 * DOTS * 11 * DOTS;

/* The matrix that takes a page of this size to its corners in the picture. */
export function seenAt(corners: Corners, width: number, height: number): Matrix {
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = corners;
  const [dx1, dx2, dx3] = [x1 - x2, x3 - x2, x0 - x1 + x2 - x3];
  const [dy1, dy2, dy3] = [y1 - y2, y3 - y2, y0 - y1 + y2 - y3];
  const size = dx1 * dy2 - dx2 * dy1;
  const zx = (dx3 * dy2 - dx2 * dy3) / size;
  const zy = (dx1 * dy3 - dx3 * dy1) / size;
  const square = [
    ...[x1 - x0 + zx * x1, x3 - x0 + zy * x3, x0],
    ...[y1 - y0 + zx * y1, y3 - y0 + zy * y3, y0],
    ...[zx, zy, 1],
  ];
  return times(square, [1 / width, 0, 0, 0, 1 / height, 0, 0, 0, 1]);
}

/* A turn about the middle of a page of this size. */
function turned(angle: number, width: number, height: number): Matrix {
  const [cosine, sine] = [Math.cos(angle), Math.sin(angle)];
  const [atX, atY] = [width / 2, height / 2];
  return [
    ...[cosine, -sine, atX - cosine * atX + sine * atY],
    ...[sine, cosine, atY - sine * atX - cosine * atY],
    ...[0, 0, 1],
  ];
}

const apart = ([x0, y0]: Point, [x1, y1]: Point) => Math.hypot(x1 - x0, y1 - y0);

/* `size` is the page's area in pixels. */
function pageAt(corners: Corners, size: number): Upright {
  const [topLeft, topRight, bottomRight, bottomLeft] = corners;
  const across = apart(topLeft, topRight) + apart(bottomLeft, bottomRight);
  const ratio = (apart(topLeft, bottomLeft) + apart(topRight, bottomRight)) / across;
  const width = Math.round(Math.sqrt(size / ratio));
  const height = Math.round(width * ratio);
  return { width, height, back: seenAt(corners, width, height) };
}

/* How much clearer lines have to be down the picture than across it before the page counts as sideways. */
const SIDEWAYS = 1.5;

/*
 * The size of what a picture with so many dots an inch shows, in pixels of the upright page.
 * A PDF made of a photo may count each pixel as a point, and claim a page of four feet: that
 * says nothing, so it is taken for a letter page. 11 by 17 inches is the largest that forms use.
 */
const LARGEST = 2.1 * PAGE;
function sizeAt(dots: number, { width, height }: Gray): number {
  const size = width * height * (DOTS / dots) ** 2;
  return size > LARGEST ? PAGE : size;
}

const wholeOf = ({ width, height }: Gray): Corners => [
  [0, 0],
  [width, 0],
  [width, height],
  [0, height],
];

/* The sheet of paper and its size. One found on a table is taken for a letter page, since nothing says how large it is. */
function sheetOf(picture: Gray, dots: number | undefined): [Corners, number] {
  const whole = wholeOf(picture);
  const sheet = sheetIn(picture);
  /* A scan's paper ends where the picture does. */
  const edge = 0.015 * Math.max(picture.width, picture.height);
  if (sheet?.some((corner, at) => apart(corner, whole[at]) >= edge)) return [sheet, PAGE];
  return [whole, dots ? sizeAt(dots, picture) : PAGE];
}

/*
 * The ways the page may stand, the likelier ones first: as it is and upside down, or, when
 * its lines run down the picture, turned to the left and to the right; then the other two.
 * Only reading it tells which. `dots` is how many the picture has for each inch, where that is
 * known: then a small one is a part of a page, cut out of it as it stands.
 */
export function waysUp(picture: Gray, dots?: number): Upright[] {
  const part = dots && sizeAt(dots, picture);
  if (part && part < PAGE / 3) return [pageAt(wholeOf(picture), part)];
  const [corners, size] = sheetOf(picture, dots);
  const page = pageAt(corners, size);
  const half = redrawn(
    picture,
    page.width >> 1,
    page.height >> 1,
    times(page.back, [2, 0, 0, 0, 2, 0, 0, 0, 1]),
  );
  const paper = evenPaper(half);
  const ink = inkOf(paper);
  /* The lines of a table are as clear in both directions, so only print is asked. */
  const print = withoutLines(paper, ink);
  const [level, upright] = [lieOf(print, ink), lieOf(sideways(print), ink)];
  const isDown = upright.clear > SIDEWAYS * level.clear;
  return (isDown ? [3, 1, 0, 2] : [0, 2, 3, 1]).map((quarters) => {
    /* Seen with rows for columns, a turn goes the other way. */
    const angle = quarters % 2 ? -upright.angle : level.angle;
    const own = pageAt(
      [0, 1, 2, 3].map((at) => corners[(at + quarters) % 4]) as unknown as Corners,
      size,
    );
    return { ...own, back: times(own.back, turned(angle, own.width, own.height)) };
  });
}
