/*
 * A picture as one number a pixel: 0 is ink, 255 is paper. OCR and the work before
 * it need no color, and a page of one byte a pixel is a quarter of the memory.
 */
export interface Gray {
  width: number;
  height: number;
  data: Uint8Array;
}

export const gray = (width: number, height: number, fill = 0): Gray => ({
  width,
  height,
  data: new Uint8Array(width * height).fill(fill),
});

/*
 * Three rows of three, [a, b, c, d, e, f, g, h, i]: a point (x, y) of one picture goes to
 * ((a x + b y + c) / w, (d x + e y + f) / w) of another, with w = g x + h y + i.
 * That covers a turn, a scale and a page seen at an angle, and two in a row are
 * one product, so a picture is only ever redrawn once.
 */
export type Matrix = readonly number[];

export const times = (left: Matrix, right: Matrix): Matrix =>
  left.map((_, at) => {
    const [row, column] = [3 * Math.floor(at / 3), at % 3];
    return [0, 1, 2].reduce((sum, each) => sum + left[row + each] * right[3 * each + column], 0);
  });

export function moved(by: Matrix, left: number, top: number): [number, number] {
  const depth = by[6] * left + by[7] * top + by[8];
  return [
    (by[0] * left + by[1] * top + by[2]) / depth,
    (by[3] * left + by[4] * top + by[5]) / depth,
  ];
}

export function inverse(of: Matrix): Matrix {
  /* What is left of the matrix without this row and column, wrapped around, which gives it its sign. */
  const minor = (row: number, column: number) => {
    const [down, right] = [
      [1, 2],
      [1, 2],
    ].map((steps, at) => steps.map((step) => ((at ? column : row) + step) % 3));
    return (
      of[3 * down[0] + right[0]] * of[3 * down[1] + right[1]] -
      of[3 * down[0] + right[1]] * of[3 * down[1] + right[0]]
    );
  };
  const size = of[0] * minor(0, 0) + of[1] * minor(0, 1) + of[2] * minor(0, 2);
  return of.map((_, at) => minor(at % 3, Math.floor(at / 3)) / size);
}

/* Half the size, each pixel the mean of four: what a picture is before it is drawn smaller. */
export function half({ width, height, data }: Gray): Gray {
  const out = gray(width >> 1, height >> 1);
  for (let row = 0; row < out.height; row += 1) {
    let from = 2 * row * width;
    let to = row * out.width;
    for (const end = to + out.width; to < end; to += 1, from += 2) {
      out.data[to] =
        (data[from] + data[from + 1] + data[from + width] + data[from + width + 1] + 2) >> 2;
    }
  }
  return out;
}

/*
 * The picture drawn anew at a size of its own. `back` gives the place in the old
 * picture of a point in the new one; what lies outside of the old one is paper.
 */
export function redrawn(from: Gray, width: number, height: number, back: Matrix): Gray {
  /* The step in the old picture for one pixel of the new, in the middle of the page. */
  const middle = moved(back, width / 2, height / 2);
  const beside = moved(back, width / 2 + 1, height / 2);
  const step = Math.hypot(beside[0] - middle[0], beside[1] - middle[1]);
  if (step > 1.6) {
    const smaller = [0.5, 0, -0.25, 0, 0.5, -0.25, 0, 0, 1];
    return redrawn(half(from), width, height, times(smaller, back));
  }
  const out = gray(width, height, 255);
  const [xx, xy, x0, yx, yy, y0, zx, zy, z0] = back;
  const { data } = from;
  for (let row = 0, to = 0; row < height; row += 1) {
    for (let column = 0; column < width; column += 1, to += 1) {
      const depth = zx * column + zy * row + z0;
      const atX = (xx * column + xy * row + x0) / depth;
      const atY = (yx * column + yy * row + y0) / depth;
      const left = Math.floor(atX);
      const top = Math.floor(atY);
      if (left < 0 || top < 0 || left >= from.width - 1 || top >= from.height - 1) continue;
      const right = atX - left;
      const below = atY - top;
      const at = top * from.width + left;
      const upper = data[at] + (data[at + 1] - data[at]) * right;
      const next = at + from.width;
      const lower = data[next] + (data[next + 1] - data[next]) * right;
      out.data[to] = upper + (lower - upper) * below + 0.5;
    }
  }
  return out;
}
