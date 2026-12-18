/*
 * Deterministic PDF page plumbing for vision-first prior-year return ingestion:
 * counts pages, detects password-protected PDFs, slices arbitrary 1-based page
 * subsets (no MAX_PAGES cap!), and renders PNG images when needed.
 */

import { PDFDocument } from "@cantoo/pdf-lib";
import { requireVisionAllowed } from "../../redact/attachments";

export const TRIAGE_RENDER_SCALE = 0.9;
export const EXTRACT_RENDER_SCALE = 1.5;

export interface PdfInspection {
  pageCount: number;
}

/* Throws a clean user-facing error on encrypted or corrupted PDFs. */
export async function inspectPdf(bytes: Uint8Array): Promise<PdfInspection> {
  if (bytes.byteLength < 4 || Buffer.from(bytes.subarray(0, 4)).toString("ascii") !== "%PDF") {
    throw new Error("Uploaded file is not a valid PDF document.");
  }
  const { createIsomorphicCanvasFactory, getDocumentProxy } = await import("unpdf");
  const canvasImport = () => import("@napi-rs/canvas");
  try {
    const doc = await getDocumentProxy(new Uint8Array(bytes), {
      CanvasFactory: await createIsomorphicCanvasFactory(canvasImport),
    });
    const pageCount = doc.numPages;
    await doc.destroy();
    return { pageCount };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    if (/password|encrypt/i.test(message)) {
      throw new Error(
        "This PDF is password-protected. Please unlock or print-to-PDF and upload an unlocked copy.",
      );
    }
    throw new Error(`Could not read PDF: ${message}`);
  }
}

export interface RenderedPage {
  page: number;
  base64Png: string;
}

/* Renders only the requested 1-based pages at the chosen scale via unpdf + @napi-rs/canvas. */
export async function renderPagesToPng(
  bytes: Uint8Array,
  pageNumbers: readonly number[],
  scale: number,
): Promise<RenderedPage[]> {
  const { createIsomorphicCanvasFactory, getDocumentProxy, renderPageAsImage } =
    await import("unpdf");
  const canvasImport = () => import("@napi-rs/canvas");
  const doc = await getDocumentProxy(new Uint8Array(bytes), {
    CanvasFactory: await createIsomorphicCanvasFactory(canvasImport),
  });
  try {
    const rendered: RenderedPage[] = [];
    for (const page of pageNumbers) {
      if (page < 1 || page > doc.numPages) continue;
      const png = await renderPageAsImage(doc, page, { canvasImport, scale });
      rendered.push({ page, base64Png: Buffer.from(png as ArrayBuffer).toString("base64") });
    }
    return rendered;
  } finally {
    await doc.destroy();
  }
}

/* Slices the requested 1-based pages into a compact sub-PDF for PDF-native cloud models. */
export async function slicePdfPages(
  bytes: Uint8Array,
  pageNumbers: readonly number[],
): Promise<Uint8Array> {
  const source = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const total = source.getPageCount();
  const indices = pageNumbers.filter((page) => page >= 1 && page <= total).map((page) => page - 1);
  const target = await PDFDocument.create();
  const copied = await target.copyPages(source, indices);
  for (const page of copied) target.addPage(page);
  return target.save();
}

export type VisionMessageContentPart =
  | { type: "text"; text: string }
  | { type: "file"; data: string; mediaType: string; filename?: string };

export interface VisionPayloadOpts {
  scale: number;
  /** True for PDF-native cloud models (Anthropic/Google) when page numbering isn't needed per image. */
  useNativePdf: boolean;
  label: string;
}

export async function buildVisionMessages(
  prompt: string,
  bytes: Uint8Array,
  pageNumbers: readonly number[],
  opts: VisionPayloadOpts,
) {
  /* Shared preflight for PNG triage and both extraction formats. */
  requireVisionAllowed();
  const parts: VisionMessageContentPart[] = [{ type: "text", text: prompt }];
  if (opts.useNativePdf) {
    const sliced = await slicePdfPages(bytes, pageNumbers);
    parts.push({
      type: "text",
      text: `Attached PDF contains original pages: ${pageNumbers.join(", ")}.`,
    });
    parts.push({
      type: "file",
      data: Buffer.from(sliced).toString("base64"),
      mediaType: "application/pdf",
      filename: `${opts.label}.pdf`,
    });
  } else {
    const pngs = await renderPagesToPng(bytes, pageNumbers, opts.scale);
    for (const item of pngs) {
      parts.push({ type: "text", text: `--- Original Page ${item.page} ---` });
      parts.push({
        type: "file",
        data: item.base64Png,
        mediaType: "image/png",
        filename: `${opts.label}-p${item.page}.png`,
      });
    }
  }
  return [{ role: "user" as const, content: parts }];
}
