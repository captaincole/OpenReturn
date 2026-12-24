import {
  PDFDocument,
  PDFName,
  type PDFPage,
  type PDFRawStream,
  StandardFonts,
} from "@cantoo/pdf-lib";
import { createCanvas } from "@napi-rs/canvas";
import { expect, it, vi } from "vitest";
import { readDocument } from "../../src/mastra/documents/read";

/*
 * Files of a few kilobytes that would hang the server or take all of its memory, read as an
 * upload is: the page costs itself, the pages around it are read, and the server's own thread
 * answers all the while.
 */

const TITLE = "Form 1099-INT Interest Income, tax year 2025";

/* A letter page of nothing but this content, drawn by pdf.js because there is a picture on it. */
async function fileWith(hostile: (page: PDFPage, pdf: PDFDocument) => string): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const canvas = createCanvas(20, 20);
  canvas.getContext("2d").fillRect(2, 2, 9, 9);
  const picture = await pdf.embedPng(canvas.toBuffer("image/png"));
  for (const isHostile of [false, true, false]) {
    const page = pdf.addPage([612, 792]);
    if (!isHostile) page.drawText(TITLE, { x: 40, y: 700, font });
    else {
      page.drawImage(picture, { x: 0, y: 0, width: 612, height: 792 });
      const content = pdf.context.flateStream(hostile(page, pdf));
      page.node.addContentStream(pdf.context.register(content));
    }
  }
  return pdf.save();
}

/* A form of its own that paints this. */
function form(pdf: PDFDocument, paints: string, resources: object = {}) {
  const stream: PDFRawStream = pdf.context.flateStream(paints, {
    ...{ Type: "XObject", Subtype: "Form", BBox: [0, 0, 612, 792] },
    Group: { S: "Transparency", CS: "DeviceRGB" },
    Resources: resources as never,
  });
  return pdf.context.register(stream);
}

it.each<[string, Parameters<typeof fileWith>[0]]>([
  [
    "is masked a thousand times over",
    (page, pdf) => {
      const mask = { Type: "Mask", S: "Luminosity", G: form(pdf, "1 g 0 0 612 792 re f") };
      page.node.setExtGState(PDFName.of("M"), pdf.context.obj({ SMask: mask }) as never);
      page.node.setXObject(PDFName.of("F"), form(pdf, "0 g 0 0 612 792 re f"));
      return "q /M gs /F Do Q ".repeat(1000);
    },
  ],
  [
    "draws a hundred million lines",
    (page, pdf) => {
      let last = form(pdf, "0 0 m 9 9 l S ".repeat(100));
      for (let depth = 0; depth < 6; depth += 1)
        last = form(pdf, "/X Do ".repeat(10), { XObject: { X: last } });
      page.node.setXObject(PDFName.of("X"), last);
      return "/X Do";
    },
  ],
])(
  "gives up a page that %s, and answers meanwhile",
  async (_, hostile) => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const file = await fileWith(hostile);
    /* The first file starts the process, which loads what reads it. */
    await readDocument(await (await PDFDocument.create()).save());
    let [last, longest] = [performance.now(), 0];
    const beat = setInterval(() => {
      longest = Math.max(longest, performance.now() - last);
      last = performance.now();
    }, 10);
    const read = await readDocument(file);
    clearInterval(beat);
    expect(read).toMatchObject({
      pages: [{ number: 1 }, { number: 2, refused: "failed" }, { number: 3 }],
    });
    expect(read).not.toMatchObject({ pages: [{}, {}, { refused: expect.anything() }] });
    expect(longest).toBeLessThan(1_000);
    expect(log.mock.calls).toEqual([["[documents] the reader ended on page 2: SIGKILL"]]);
    log.mockRestore();
  },
  /* The reader's own limit for a page is two minutes. */
  180_000,
);
