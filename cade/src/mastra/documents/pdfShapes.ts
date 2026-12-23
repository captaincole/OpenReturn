import type { Box } from "./pdfPlace";

/* The shapes that a path of a PDF is made of: a rectangle, or something drawn, like a letter. */

export interface Shape {
  box: Box;
  corners: number;
  isRectangle: boolean;
}

/* The numbers after each drawing step of pdf.js: move, line, curve, quadratic curve, close. */
const NUMBERS = [2, 2, 6, 4, 0];
export function shapesOf(path: Float32Array): Shape[] {
  const shapes: Shape[] = [];
  let points: Array<[number, number]> = [];
  let curved = false;
  const finish = () => {
    if (points.length > 1) shapes.push(shapeOf(points, curved));
    points = [];
    curved = false;
  };
  for (let i = 0; i < path.length;) {
    const step = path[i];
    const count = NUMBERS[step] ?? 0;
    if (step === 0) finish();
    if (step === 2 || step === 3) curved = true;
    if (count) points.push([path[i + count - 1], path[i + count]]);
    i += count + 1;
  }
  finish();
  return shapes;
}

function shapeOf(points: Array<[number, number]>, curved: boolean): Shape {
  const box: Box = [Infinity, Infinity, -Infinity, -Infinity];
  for (const [across, up] of points) {
    box[0] = Math.min(box[0], across);
    box[1] = Math.min(box[1], up);
    box[2] = Math.max(box[2], across);
    box[3] = Math.max(box[3], up);
  }
  const atCorner = ([across, up]: [number, number]) =>
    (across === box[0] || across === box[2]) && (up === box[1] || up === box[3]);
  return {
    box,
    corners: points.length,
    isRectangle: !curved && points.length <= 5 && points.every(atCorner),
  };
}
