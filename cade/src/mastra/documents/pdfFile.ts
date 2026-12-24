/*
 * Opens a PDF with pdf.js, in the process that reads files (readerProcess.ts): a broken or
 * hostile file can keep the parser busy for hours or make it fill the memory, and there it
 * is stopped.
 */

export type Pdf = Awaited<ReturnType<(typeof import("unpdf"))["getDocumentProxy"]>>;
export type PdfPage = Awaited<ReturnType<Pdf["getPage"]>>;

export interface OpenPdf {
  pdf: Pdf;
  /* A page, by its number from 1. */
  page(number: number): Promise<PdfPage>;
  /* Whether the parser had to leave something out of the page last asked for. */
  hasLost(): boolean;
  close(): Promise<void>;
}

/* A page of letter size at 1200 dots per inch. A larger image is not decoded. */
const PIXELS = 140_000_000;

/*
 * pdf.js reads on when a part of a page can't be read, and only says so on the console,
 * often with words from the file. So it is heard out while a file is open, one at a time,
 * and nothing of it gets through.
 */
const LOST = new RegExp(
  [
    "flate stream",
    "ignoring (?:XObject|errors during|sub-stream|annotation data|the rest of the image)",
    "Unable to decode",
    "exceeded maximum allowed size",
    "Image dimensions are missing",
    "loadFont - ",
    "Font .* is not available",
    "Type3 font resource",
    "Filter .* is not supported",
    "Invalid stream",
  ].join("|"),
);
/* Everything that pdf.js can say. */
const VERBOSE = 5;

function listen() {
  const heard = { hasLost: false, end: () => void Object.assign(console, own) };
  const { log, info, warn } = console;
  const own = { log, info, warn };
  const hear = (text: unknown) => void (heard.hasLost ||= LOST.test(String(text)));
  Object.assign(console, { log: hear, info: hear, warn: hear });
  return heard;
}

export async function openPdf(bytes: Uint8Array): Promise<OpenPdf> {
  const { createIsomorphicCanvasFactory, getDocumentProxy } = await import("unpdf");
  const heard = listen();
  try {
    const pdf = await getDocumentProxy(new Uint8Array(bytes), {
      verbosity: VERBOSE,
      /* Says which letters a font names (pdfLetters.ts). */
      fontExtraProperties: true,
      maxImageSize: PIXELS,
      /* A page is drawn on it where it must be looked at; pdf.js wants it from the start. */
      CanvasFactory: await createIsomorphicCanvasFactory(() => import("@napi-rs/canvas")),
    });
    const page = (number: number) => {
      heard.hasLost = false;
      return pdf.getPage(number);
    };
    const close = async () => {
      await pdf.destroy().catch(() => {});
      heard.end();
    };
    return { pdf, page, hasLost: () => heard.hasLost, close };
  } catch (error) {
    heard.end();
    throw error;
  }
}
