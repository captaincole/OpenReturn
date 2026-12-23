import { tellFault } from "./faults";
import type { DocumentRead, Limits, Note, Page, UnreadPage } from "./page";
import { type Annotation, type Field, fieldsOf, fieldWords } from "./pdfFields";
import { openPdf, type OpenPdf, type PdfPage } from "./pdfFile";
import type { PdfFont } from "./pdfLetters";
import { type Budget, isPoor, lookAt, partsOf } from "./pdfLook";
import { type Painting, paintingOf } from "./pdfPaint";
import type { Matrix } from "./pdfPlace";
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
async function paint({ pdf }: OpenPdf, page: PdfPage, fields: Field[]) {
  const { OPS } = await import("unpdf/pdfjs");
  const layers = await pdf.getOptionalContentConfig();
  const operations = await page.getOperatorList();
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
  const fields = fieldsOf((await page.getAnnotations()) as Annotation[]);
  const { painting, rotation, width, height, toPage } = await paint(open, page, fields);
  const read = wordsOf(painting, { width, height });
  read.words.push(
    ...fieldWords(fields, toPage, read.words, { width, height, areas: painting.areas }),
  );
  const parts = partsOf(painting, read, [0, 0, width, height]);
  const seen = await lookAt(parts, { page, rotation }, read.words, budget);
  page.cleanup();
  const isDamaged = open.hasLost();
  /* What is left says too little to be taken for the page, or a scan that is lost leaves it blank. */
  const isLost = "refused" in seen ? seen.refused === "empty" : isPoor(seen.words);
  if (isDamaged && isLost) return { number, refused: "damaged" };
  if ("refused" in seen) return { number, refused: seen.refused };
  const { words } = seen;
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

/* What there is to say while a file is read: how many pages it has, then each page, and how many pictures may still be read. */
export type Progress = { count: number } | { page: Page | UnreadPage; pictures: number };
/* For a file that is read in more than one go: the first page to read, from 1, and who hears of each. */
export interface Going {
  from: number;
  say(progress: Progress): Promise<void>;
}

/* One bad page costs that page. */
async function readPages(
  { from, say }: Going,
  open: OpenPdf,
  limits: Limits,
): Promise<DocumentRead> {
  const { info } = await open.pdf.getMetadata();
  const count = open.pdf.numPages;
  await say({ count });
  const budget: Budget = { pictures: limits.pictures, read: new Map() };
  const pages: Array<Page | UnreadPage> = [];
  for (let number = from; number <= count; number += 1) {
    let page: Page | UnreadPage = { number, refused: "limit" };
    if (number <= limits.pages)
      try {
        page = await readPage(open, number, budget);
      } catch (error) {
        tellFault("a page could not be read", error);
        page = { number, refused: "failed" };
      }
    if (number === 1 && isShell(page, info)) return { refused: "xfa" };
    pages.push(page);
    await say({ page, pictures: budget.pictures });
  }
  return { pages };
}

export async function readPdf(
  bytes: Uint8Array,
  limits: Limits,
  going: Going = { from: 1, say: async () => {} },
): Promise<DocumentRead> {
  let open: OpenPdf;
  try {
    open = await openPdf(bytes);
  } catch (error) {
    return { refused: isPassword(error) ? "password" : "damaged" };
  }
  try {
    return await readPages(going, open, limits);
  } finally {
    await open.close();
  }
}
