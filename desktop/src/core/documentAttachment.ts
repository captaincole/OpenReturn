/*
 * A stored file in the form a model can read: the PDF itself for Anthropic,
 * pictures of its pages for a server that takes only images. While documents are
 * read on this computer it is neither: the file goes to its reader (redactRequest.ts).
 */
import type { ProviderId } from "../kernel/types";
import type { LlmAttachment } from "./llm";
import { rasterizePdfInWebView } from "./pdfRasterizer";
import { isReadHere } from "./readHere";

const CHUNK = 0x8000;

export function uint8ToBase64(bytes: Uint8Array): string {
  let binary = "";
  for (let start = 0; start < bytes.length; start += CHUNK) {
    binary += String.fromCharCode(...bytes.subarray(start, start + CHUNK));
  }
  return btoa(binary);
}

export async function attachmentFor(args: {
  bytes: Uint8Array;
  filename: string;
  mimeType: string;
  provider: ProviderId;
  maxPages: number;
}): Promise<LlmAttachment> {
  const { bytes, filename, mimeType, provider } = args;
  if (isReadHere())
    return { filename, mimeType, base64Pages: [], isPdfNative: false, unread: bytes };
  const isPdf = mimeType === "application/pdf" || filename.toLowerCase().endsWith(".pdf");
  if (isPdf && provider === "anthropic") {
    return {
      filename,
      mimeType: "application/pdf",
      base64Pages: [uint8ToBase64(bytes)],
      isPdfNative: true,
    };
  }
  if (isPdf) {
    const pages = await rasterizePdfInWebView(bytes, args.maxPages);
    return {
      filename,
      mimeType: "image/png",
      base64Pages: pages.map((page) => page.pngBase64),
      isPdfNative: false,
    };
  }
  return {
    filename,
    mimeType: mimeType || "image/png",
    base64Pages: [uint8ToBase64(bytes)],
    isPdfNative: false,
  };
}
