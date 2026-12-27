import {
  PDFDocument,
  PDFName,
  type PDFPage,
  type PDFRawStream,
  StandardFonts,
} from "@cantoo/pdf-lib";
import { createCanvas } from "@napi-rs/canvas";
import type { Page, Word } from "../../../../src/mastra/documents/page";

/* A line of print: where it starts, its baseline, the size of its letters, and what it says. */
export type Print = [left: number, baseline: number, size: number, text: string];

/* A page with these lines, every letter half as wide as it is high. A trailing "?" marks an unsure word. */
export function pageOf(lines: Print[], number = 1): Page {
  const words = lines.flatMap(([left, baseline, size, text]) =>
    [...text.matchAll(/\S+/g)].map((match): Word => {
      const [, printed, unsure] = /^(.*?)(\?)?$/.exec(match[0])!;
      const x0 = left + (match.index * size) / 2;
      return {
        text: printed,
        x0,
        x1: x0 + (printed.length * size) / 2,
        y0: baseline - 0.8 * size,
        y1: baseline + 0.2 * size,
        ...(unsure ? { unsure: true } : {}),
      };
    }),
  );
  return { number, width: 612, height: 792, words };
}

/* The same page as OCR gives it: every word read from a picture. */
export function scanOf(lines: Print[], number = 1): Page {
  const page = pageOf(lines, number);
  return { ...page, words: page.words.map((word) => ({ ...word, ocr: true })) };
}

/* Three-page fixtures for the window test. */
const TITLE = "Form 1099-INT Interest Income, tax year 2025";

/* A letter page of nothing but this content, drawn by pdf.js because there is a picture on it. */
export async function fileWith(
  hostile: (page: PDFPage, pdf: PDFDocument) => string,
): Promise<Uint8Array> {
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

export const readerLimitCases: [string, Parameters<typeof fileWith>[0]][] = [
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
];
