/*
 * Browser/WebView-native PDF-to-PNG rasterizer using pdfjs-dist + HTML <canvas>.
 * Completely eliminates @napi-rs/canvas (which wraps Skia C++) from the desktop app!
 */

import { drawEvenCovered } from "./coveredWindow";
import { loadPdfjs } from "./pdfjs";

const MAX_PAGES = 8;
const RENDER_SCALE = 1.5;

export interface RasterizedPage {
  pageNumber: number;
  pngBase64: string;
  width: number;
  height: number;
}

/** Draws the first pages of a PDF, for a model that takes no PDF. */
export function rasterizePdfInWebView(
  pdfBytes: Uint8Array,
  maxPages: number = MAX_PAGES,
): Promise<RasterizedPage[]> {
  const first = Array.from({ length: maxPages }, (_, index) => index + 1);
  return renderPdfPages(pdfBytes, first, RENDER_SCALE);
}

/** Draws the named pages, counted from 1. A page that the file does not have is left out. */
export async function renderPdfPages(
  pdfBytes: Uint8Array,
  pageNumbers: readonly number[],
  scale: number,
): Promise<RasterizedPage[]> {
  if (typeof document === "undefined") {
    throw new Error("Drawing a PDF needs the canvas of a page.");
  }

  const pdfjs = await loadPdfjs();
  const loadingTask = pdfjs.getDocument({ data: pdfBytes.slice() });
  const doc = await loadingTask.promise;
  const pages: RasterizedPage[] = [];

  for (const pageNumber of pageNumbers.filter((one) => one >= 1 && one <= doc.numPages)) {
    const page = await doc.getPage(pageNumber);
    const viewport = page.getViewport({ scale });
    const canvas = document.createElement("canvas");
    canvas.width = Math.ceil(viewport.width);
    canvas.height = Math.ceil(viewport.height);
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Could not acquire 2D canvas context");

    await drawEvenCovered(() => page.render({ canvasContext: ctx, viewport, canvas }).promise);
    const dataUrl = canvas.toDataURL("image/png");
    const pngBase64 = dataUrl.slice(dataUrl.indexOf(",") + 1);
    pages.push({
      pageNumber,
      pngBase64,
      width: canvas.width,
      height: canvas.height,
    });
  }

  await doc.destroy();
  return pages;
}
