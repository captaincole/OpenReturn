import { type Gray, half } from "./gray";

/*
 * How a page lies: the angle at which its lines of print, seen along the line, are
 * darkest and the space between them lightest, and how clearly they are.
 */
export interface Lie {
  /* In radians, clockwise. */
  angle: number;
  clear: number;
}

function sharpness(points: Float32Array, reach: number, angle: number): number {
  const rows = new Float64Array(2 * reach);
  const [sine, cosine] = [Math.sin(angle), Math.cos(angle)];
  for (let at = 0; at < points.length; at += 3) {
    rows[Math.round(points[at + 1] * cosine - points[at] * sine) + reach] += points[at + 2];
  }
  let sum = 0;
  for (let row = 1; row < rows.length; row += 1) sum += (rows[row] - rows[row - 1]) ** 2;
  return sum;
}

/* `ink` is the value below which a pixel is print; `most` the largest angle looked at. */
export function lieOf(page: Gray, ink: number, most = 0.2): Lie {
  let small = page;
  while (Math.max(small.width, small.height) > 1800) small = half(small);
  const { width, height, data } = small;
  const points: number[] = [];
  data.forEach((value, at) => {
    if (value < (ink + 255) / 2) {
      points.push((at % width) - width / 2, Math.floor(at / width) - height / 2, 255 - value);
    }
  });
  const dark = Float32Array.from(points);
  const reach = Math.ceil(Math.hypot(width, height) / 2) + 2;
  let best: Lie = { angle: 0, clear: sharpness(dark, reach, 0) };
  let around = 0;
  for (let step = most / 20, span = most; step > 0.0004; span = step, step /= 4) {
    for (let angle = around - span; angle <= around + span; angle += step) {
      const clear = sharpness(dark, reach, angle);
      /* A page that is level already stays as it is, so the change has to be worth it. */
      if (clear > best.clear * 1.002) best = { angle, clear };
    }
    around = best.angle;
  }
  return best;
}
