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

export async function rasterizePdfInWebView(
  pdfBytes: Uint8Array,
  maxPages: number = MAX_PAGES,
): Promise<RasterizedPage[]> {
  if (typeof document === "undefined") {
    throw new Error("rasterizePdfInWebView requires a browser/WebView DOM canvas.");
  }

  const pdfjs = await loadPdfjs();
  const loadingTask = pdfjs.getDocument({ data: pdfBytes.slice() });
  const doc = await loadingTask.promise;
  const pageCount = Math.min(doc.numPages, maxPages);
  const pages: RasterizedPage[] = [];

  for (let pageNumber = 1; pageNumber <= pageCount; pageNumber += 1) {
    const page = await doc.getPage(pageNumber);
    const viewport = page.getViewport({ scale: RENDER_SCALE });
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
