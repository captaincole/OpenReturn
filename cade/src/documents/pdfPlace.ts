/*
 * Places on a page: boxes, and the matrices a PDF moves things with. Points from
 * the page's top-left corner, y down.
 */

export type Box = [left: number, top: number, right: number, bottom: number];
export type Matrix = [number, number, number, number, number, number];

/* The matrix that does `inner` first and then `outer`. */
export function multiply(outer: Matrix, inner: Matrix): Matrix {
  const [a1, b1, c1, d1, e1, f1] = outer;
  const [a2, b2, c2, d2, e2, f2] = inner;
  return [
    a1 * a2 + c1 * b2,
    b1 * a2 + d1 * b2,
    a1 * c2 + c1 * d2,
    b1 * c2 + d1 * d2,
    a1 * e2 + c1 * f2 + e1,
    b1 * e2 + d1 * f2 + f1,
  ];
}

export const place = ([a1, b1, c1, d1, e1, f1]: Matrix, x0: number, y0: number) =>
  [a1 * x0 + c1 * y0 + e1, b1 * x0 + d1 * y0 + f1] as const;

/* The upright box around a rectangle once the matrix has moved and turned it. */
export function boxOf(matrix: Matrix, rectangle: ArrayLike<number>): Box {
  const [x0, y0, x1, y1] = Array.from(rectangle);
  const corners = [place(matrix, x0, y0), place(matrix, x1, y0), place(matrix, x0, y1)];
  corners.push(place(matrix, x1, y1));
  const across = corners.map((corner) => corner[0]);
  const down = corners.map((corner) => corner[1]);
  return [Math.min(...across), Math.min(...down), Math.max(...across), Math.max(...down)];
}

/* What two boxes share. Without anything in common it has no size. */
export function meet(left: Box, right: Box): Box {
  const x0 = Math.max(left[0], right[0]);
  const y0 = Math.max(left[1], right[1]);
  return [
    x0,
    y0,
    Math.max(x0, Math.min(left[2], right[2])),
    Math.max(y0, Math.min(left[3], right[3])),
  ];
}

export const join = (left: Box, right: Box): Box => [
  Math.min(left[0], right[0]),
  Math.min(left[1], right[1]),
  Math.max(left[2], right[2]),
  Math.max(left[3], right[3]),
];

export const grown = ([x0, y0, x1, y1]: Box, by: number): Box => [
  x0 - by,
  y0 - by,
  x1 + by,
  y1 + by,
];
export const isInside = ([x0, y0, x1, y1]: Box, across: number, down: number) =>
  across >= x0 && across <= x1 && down >= y0 && down <= y1;
export const sizeOf = ([x0, y0, x1, y1]: Box) => Math.max(0, x1 - x0) * Math.max(0, y1 - y0);
