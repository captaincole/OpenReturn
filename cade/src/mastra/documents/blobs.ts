import type { Gray } from "./gray";

/* A box in pixels. */
export interface Box {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/*
 * The boxes around ink that hangs together, with gaps of `gap` pixels along a line
 * counted as ink: with none, single letters; with a space's width, phrases.
 */
export function blobsOf({ width, height, data }: Gray, ink: number, gap: number): Box[] {
  const boxes: Box[] = [];
  const parents: number[] = [];
  const top = (blob: number): number => {
    while (parents[blob] !== blob) blob = parents[blob] = parents[parents[blob]];
    return blob;
  };
  let above: [first: number, last: number, blob: number][] = [];
  for (let atY = 0; atY < height; atY += 1) {
    const row: typeof above = [];
    let next = 0;
    for (let atX = 0; atX < width; atX += 1) {
      if (data[atY * width + atX] >= ink) continue;
      const first = atX;
      let last = atX;
      while (atX < width && atX - last <= gap + 1) {
        if (data[atY * width + atX] < ink) last = atX;
        atX += 1;
      }
      atX = last;
      let blob = -1;
      while (next < above.length && above[next][1] < first - 1) next += 1;
      for (let at = next; at < above.length && above[at][0] <= last + 1; at += 1) {
        const other = top(above[at][2]);
        if (blob < 0) blob = other;
        else if (other !== blob) {
          parents[other] = blob;
          const [into, from] = [boxes[blob], boxes[other]];
          into.x0 = Math.min(into.x0, from.x0);
          into.y0 = Math.min(into.y0, from.y0);
          into.x1 = Math.max(into.x1, from.x1);
        }
      }
      if (blob < 0) {
        blob = boxes.length;
        parents.push(blob);
        boxes.push({ x0: first, y0: atY, x1: last + 1, y1: atY + 1 });
      } else {
        const box = boxes[blob];
        box.x0 = Math.min(box.x0, first);
        box.x1 = Math.max(box.x1, last + 1);
        box.y1 = atY + 1;
      }
      row.push([first, last, blob]);
    }
    above = row;
  }
  return boxes.filter((_, blob) => parents[blob] === blob);
}
