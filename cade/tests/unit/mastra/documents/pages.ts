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
