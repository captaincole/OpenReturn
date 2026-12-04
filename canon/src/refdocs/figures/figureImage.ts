import { renderPageAsImage } from "unpdf";
import type { FigureRegion } from "./placeFigures";

/*
 * The picture of a chart is cut from the publisher's own page, never drawn
 * again: a person who checks a citation sees the official chart. Only ingest
 * renders, so the canvas package loads here and the server never needs it.
 */

// Pixels per PDF point: sharp on a phone, about 100 KB for half a page.
const SCALE = 2;
// The region covers the words; the boxes' borders sit this far outside them.
const BORDER_MARGIN_POINTS = 12;
// The region's top already has one line of height above the title.
const TOP_MARGIN_POINTS = 4;
// A box around other boxes has its bottom border this far under the last words.
const BOTTOM_MARGIN_POINTS = 20;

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
  const left = Math.max(0, (region.left - BORDER_MARGIN_POINTS) * SCALE);
  const right = Math.min(page.width, (region.right + BORDER_MARGIN_POINTS) * SCALE);
  const top = Math.max(0, page.height - (region.top + TOP_MARGIN_POINTS) * SCALE);
  const bottom = Math.min(
    page.height,
    page.height - (region.bottom - BOTTOM_MARGIN_POINTS) * SCALE,
  );
  const width = Math.round(right - left);
  const height = Math.round(bottom - top);
  const canvas = createCanvas(width, height);
  canvas.getContext("2d").drawImage(page, left, top, width, height, 0, 0, width, height);
  return new Uint8Array(canvas.toBuffer("image/png"));
}
