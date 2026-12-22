import type { DocumentRead, Limits, Page, UnreadPage, Word } from "./page";

/*
 * Reads a PDF's text layer. pdf.js gives runs of text with a width and no word
 * boxes, so a run is cut at its spaces, each word as wide as its share of the
 * letters: close enough to tell which column it stands in.
 *
 * A page with next to no text is a picture of one (a scan), or its letters are
 * drawn as shapes. Neither can be read here, so the page is refused.
 */

/* A page with less than this is no page of text. An earlier redaction tool for tax forms settled on it. */
const TEXT_THRESHOLD = 30;

type Pdf = Awaited<ReturnType<(typeof import("unpdf"))["getDocumentProxy"]>>;
type PdfPage = Awaited<ReturnType<Pdf["getPage"]>>;
interface Run {
  str: string;
  transform: number[];
  width: number;
  height: number;
}

/* The words of a run, along its baseline. `ascent` and `descent` are usual shares of the letters' height. */
const [ASCENT, DESCENT] = [0.8, 0.2];
function wordsOf({ str, transform, width }: Run, toPage: number[]): Word[] {
  const [scaleX, , , scaleY, offsetX, offsetY] = toPage;
  const size = Math.hypot(transform[2], transform[3]);
  const left = transform[4] * scaleX + offsetX;
  const baseline = transform[5] * scaleY + offsetY;
  return [...str.matchAll(/\S+/g)].map((word) => ({
    text: word[0],
    x0: left + (width * word.index) / str.length,
    x1: left + (width * (word.index + word[0].length)) / str.length,
    y0: baseline - ASCENT * size,
    y1: baseline + DESCENT * size,
  }));
}

async function readPage(page: PdfPage, number: number): Promise<Page | UnreadPage> {
  const { width, height, transform } = page.getViewport({ scale: 1 });
  const { items } = await page.getTextContent();
  /* Upright text on an upright page only: turned text would be put in the wrong place. */
  const turned = (run: Run) => Math.abs(run.transform[1]) > 0.01 || Math.abs(transform[1]) > 0.01;
  const runs = items.filter((item) => "str" in item && !!item.str.trim()) as Run[];
  if (runs.some(turned)) return { number, refused: "failed" };
  const words = runs.flatMap((run) => wordsOf(run, transform));
  const letters = words.reduce((sum, word) => sum + word.text.length, 0);
  if (letters < TEXT_THRESHOLD) return { number, refused: "picture" };
  const fields = (await page.getAnnotations()).some(
    (each: { subtype?: string; fieldValue?: unknown }) =>
      each.subtype === "Widget" && !!each.fieldValue && each.fieldValue !== "Off",
  );
  return { number, width, height, words, ...(fields ? { notes: ["fields"] } : {}) };
}

const isPassword = (error: unknown) => error instanceof Error && error.name === "PasswordException";

export async function readPdf(bytes: Uint8Array, limits: Limits): Promise<DocumentRead> {
  const { getDocumentProxy } = await import("unpdf");
  let pdf: Pdf;
  try {
    /*
     * A copy: pdf.js takes the buffer it is given for itself. Errors only: its
     * warnings go to the console and quote what they could not parse.
     */
    pdf = await getDocumentProxy(new Uint8Array(bytes), { verbosity: 0 });
  } catch (error) {
    return { refused: isPassword(error) ? "password" : "damaged" };
  }
  try {
    if (pdf.isPureXfa) return { refused: "xfa" };
    const pages: Array<Page | UnreadPage> = [];
    for (let number = 1; number <= pdf.numPages; number += 1) {
      pages.push(
        number > limits.pages
          ? { number, refused: "limit" }
          : await readPage(await pdf.getPage(number), number),
      );
    }
    return { pages };
  } finally {
    await pdf.destroy();
  }
}
