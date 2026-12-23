import type { DocumentRead, Limits, Note, Page, UnreadPage } from "./page";
import { type Annotation, type Field, fieldsOf, fieldWords } from "./pdfFields";
import type { PdfFont } from "./pdfLetters";
import { type Budget, isPoor, lookAt, partsOf } from "./pdfLook";
import { type Painting, paintingOf } from "./pdfPaint";
import type { Matrix } from "./pdfPlace";
import { type OpenPdf, openPdf, type PdfPage, Stopped } from "./pdfThread";
import { turnOf, wordsOf } from "./pdfWords";

/*
 * Reads a PDF: the words it prints, the values of its form fields, and what stands
 * on it as a picture. Each page is taken as a reader sees it. What nobody can see is
 * left out, and what can be seen but is no text is looked at, or named as not read.
 *
 * pdfPaint.ts follows what a page paints, pdfWords.ts makes words of it, pdfFields.ts
 * reads the fields and pdfLook.ts the pictures.
 */

/* What the page paints, turned so that most of its text is upright. */
async function paint({ pdf, within }: OpenPdf, page: PdfPage, fields: Field[]) {
  const { OPS } = await import("unpdf/pdfjs");
  const layers = await within(pdf.getOptionalContentConfig());
  const operations = await within(page.getOperatorList());
  const skipped = new Set(fields.map(({ annotation }) => annotation.id));
  const turned = (turn: number) => {
    const rotation = page.rotate + turn;
    const { width, height, transform } = page.getViewport({ scale: 1, rotation });
    const painting: Painting = paintingOf({
      width,
      height,
      toPage: transform as Matrix,
      operations,
      codes: OPS,
      font: (name) =>
        (page.commonObjs.has(name) ? page.commonObjs.get(name) : undefined) as PdfFont,
      isLayerOn: (layer) => layers.isVisible(layer),
      skipped,
    });
    return { painting, rotation, width, height, toPage: transform as Matrix };
  };
  const upright = turned(0);
  const turn = turnOf(upright.painting.glyphs);
  return turn ? turned(turn) : upright;
}

async function readPage(open: OpenPdf, number: number, budget: Budget): Promise<Page | UnreadPage> {
  const page = await open.page(number);
  const fields = fieldsOf((await open.within(page.getAnnotations())) as Annotation[]);
  const { painting, rotation, width, height, toPage } = await paint(open, page, fields);
  const read = wordsOf(painting, { width, height });
  read.words.push(...fieldWords(fields, toPage, read.words));
  const parts = partsOf(painting, read, [0, 0, width, height]);
  const seen = await lookAt(parts, { page, rotation, within: open.within }, read.words, budget);
  page.cleanup();
  if ("refused" in seen) return { number, refused: seen.refused };
  const { words } = seen;
  const isDamaged = open.hasLost();
  /* What is left says too little to be taken for the page. */
  if (isDamaged && isPoor(words)) return { number, refused: "failed" };
  const notes: Note[] = [...seen.notes, ...(isDamaged ? ["damaged" as const] : [])];
  return { number, width, height: read.height, words, ...(notes.length ? { notes } : {}) };
}

/*
 * A form that only Adobe Reader can open keeps its pages in a format of its own (XFA).
 * Everyone else is shown a page that asks to wait, or an empty one.
 */
const SHELL = /message is not eventually replaced|you need a later version of the PDF viewer/i;
function isShell(first: Page | UnreadPage, info: { IsXFAPresent?: boolean }): boolean {
  if (!("words" in first)) return false;
  const text = first.words.map((word) => word.text).join(" ");
  return SHELL.test(text) || (!text && !!info.IsXFAPresent);
}

const isPassword = (error: unknown) => error instanceof Error && error.name === "PasswordException";

/* One bad page costs that page, and the ones after it only when the parser had to be stopped. */
async function readPages(open: OpenPdf, limits: Limits): Promise<Array<Page | UnreadPage>> {
  const budget: Budget = { pictures: limits.pictures, read: new Map() };
  const pages: Array<Page | UnreadPage> = [];
  let isStopped = false;
  for (let number = 1; number <= open.pdf.numPages; number += 1) {
    if (number > limits.pages) pages.push({ number, refused: "limit" });
    else if (isStopped) pages.push({ number, refused: "failed" });
    else
      try {
        pages.push(await readPage(open, number, budget));
      } catch (error) {
        /* The class only: the message may quote the document. */
        const name = error instanceof Error ? error.constructor.name : typeof error;
        console.error(`[documents] a page could not be read: ${name}`);
        isStopped = error instanceof Stopped;
        pages.push({ number, refused: "failed" });
      }
  }
  return pages;
}

export async function readPdf(bytes: Uint8Array, limits: Limits): Promise<DocumentRead> {
  let open: OpenPdf;
  try {
    open = await openPdf(bytes);
  } catch (error) {
    return { refused: isPassword(error) ? "password" : "damaged" };
  }
  try {
    const { info } = await open.within(open.pdf.getMetadata());
    const pages = await readPages(open, limits);
    return isShell(pages[0], info) ? { refused: "xfa" } : { pages };
  } finally {
    await open.close();
  }
}
