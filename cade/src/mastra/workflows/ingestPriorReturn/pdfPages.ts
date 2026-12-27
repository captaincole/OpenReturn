/*
 * The pages of a filed return for the model: how many there are, some of them as a small PDF,
 * or a picture of each. There is no limit on the number of pages.
 */
import { ParseSpeeds, PDFDocument } from "@cantoo/pdf-lib";
import { stopIfReadingLocally, type MessagePart, type ReaderTools } from "./readerTools";

export const TRIAGE_RENDER_SCALE = 0.9;
export const EXTRACT_RENDER_SCALE = 1.5;

const PDF_MARK = "%PDF";

const LOCKED =
  "This PDF is password-protected. Please unlock or print-to-PDF and upload an unlocked copy.";

/*
 * Opens the file, or throws in words for the person. Tax software often protects a return
 * against changes only: that file opens with the empty password. Without a password pdf-lib
 * would give its pages with no text on them. No pause while it parses: a covered window slows
 * each timer (engine/src/render/pdfIo.ts).
 */
async function open(bytes: Uint8Array): Promise<PDFDocument> {
  if (new TextDecoder("latin1").decode(bytes.subarray(0, PDF_MARK.length)) !== PDF_MARK)
    throw new Error("Uploaded file is not a valid PDF document.");
  try {
    return await PDFDocument.load(bytes, { password: "", parseSpeed: ParseSpeeds.Fastest });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    throw new Error(/password|encrypt/i.test(message) ? LOCKED : `Could not read PDF: ${message}`);
  }
}

export const countPages = async (bytes: Uint8Array): Promise<number> =>
  (await open(bytes)).getPageCount();

/** The named pages, counted from 1, as a PDF of their own. */
export async function slicePdfPages(
  bytes: Uint8Array,
  pageNumbers: readonly number[],
): Promise<Uint8Array> {
  const source = await open(bytes);
  const total = source.getPageCount();
  const indices = pageNumbers.filter((page) => page >= 1 && page <= total).map((page) => page - 1);
  const target = await PDFDocument.create();
  for (const page of await target.copyPages(source, indices)) target.addPage(page);
  return target.save({ objectsPerTick: Infinity });
}

function toBase64(bytes: Uint8Array): string {
  const chunk = 0x8000;
  let binary = "";
  for (let start = 0; start < bytes.length; start += chunk)
    binary += String.fromCharCode(...bytes.subarray(start, start + chunk));
  return btoa(binary);
}

/** The pages for the model, each with its number in the return. */
export async function pageParts(
  tools: ReaderTools,
  bytes: Uint8Array,
  pages: readonly number[],
  opts: { scale: number; asPdf: boolean },
): Promise<MessagePart[]> {
  stopIfReadingLocally();
  if (opts.asPdf)
    return [
      { type: "text", text: `Attached PDF contains original pages: ${pages.join(", ")}.` },
      {
        type: "file",
        data: toBase64(await slicePdfPages(bytes, pages)),
        mediaType: "application/pdf",
      },
    ];
  const drawn = await tools.renderPages(bytes, pages, opts.scale);
  return drawn.flatMap((item): MessagePart[] => [
    { type: "text", text: `--- Original Page ${item.page} ---` },
    { type: "file", data: item.base64Png, mediaType: "image/png" },
  ]);
}
