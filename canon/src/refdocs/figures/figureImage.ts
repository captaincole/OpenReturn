import { renderPageAsImage } from "unpdf";
import type { FigureRegion } from "./placeFigures";

/*
 * The picture of a chart is cut from the publisher's own page, never drawn
 * again: a person who checks a citation sees the official chart. Only ingest
 * renders, so the canvas package loads here and the server never needs it.
 */

// Pixels per PDF point: sharp on a phone, about 100 KB for half a page.
const SCALE = 2;
/* The chart's region of page `pageNum`, as PNG bytes. */
export async function renderFigureImage(
  pdf: Uint8Array,
  pageNum: number,
  region: FigureRegion,
): Promise<Uint8Array> {
  const { createCanvas, loadImage } = await import("@napi-rs/canvas");
  const pageBytes = await renderPageAsImage(new Uint8Array(pdf), pageNum, {
    scale: SCALE,
    canvasImport: () => import("@napi-rs/canvas"),
  });
  const page = await loadImage(Buffer.from(pageBytes));
  // PDF points count up from the page's bottom; pixels count down from its top.
  const left = Math.max(0, region.left * SCALE);
  const right = Math.min(page.width, region.right * SCALE);
  const top = Math.max(0, page.height - region.top * SCALE);
  const bottom = Math.min(page.height, page.height - region.bottom * SCALE);
  const width = Math.round(right - left);
  const height = Math.round(bottom - top);
  const canvas = createCanvas(width, height);
  canvas.getContext("2d").drawImage(page, left, top, width, height, 0, 0, width, height);
  return new Uint8Array(canvas.toBuffer("image/png"));
}
