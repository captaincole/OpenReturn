import { decodePDFRawStream, PDFDocument, type PDFArray, type PDFRawStream } from "@cantoo/pdf-lib";
import { describe, expect, it } from "vitest";
import { stampUnfinished } from "../../../../src/mastra/tools/core/stampUnfinished";

/* Where the stamp starts on the only page of a PDF whose page box is `box`. */
async function stampAt(box: [left: number, bottom: number, width: number, height: number]) {
  const blank = await PDFDocument.create();
  blank.addPage().setMediaBox(...box);
  const page = (await PDFDocument.load(await stampUnfinished(await blank.save()))).getPage(0);
  const content = (page.node.Contents() as PDFArray)
    .asArray()
    .map((ref) => page.doc.context.lookup(ref) as PDFRawStream)
    .map((stream) => Buffer.from(decodePDFRawStream(stream).decode()).toString())
    .join("\n");
  const [, left, bottom] = /1 0 0 1 (\S+) (\S+) Tm/.exec(content) ?? [];
  return { left: Number(left), bottom: Number(bottom) };
}

describe("stampUnfinished", () => {
  it("puts the stamp in the top margin, also when the page box does not start at 0", async () => {
    const usual = await stampAt([0, 0, 612, 792]);
    expect(usual.left).toBeCloseTo(213.5, 0);
    expect(usual.bottom).toBe(772);
    /* Form 8609-A's page box. */
    const moved = await stampAt([-46, -32, 612, 792]);
    expect(moved.left).toBeCloseTo(usual.left - 46);
    expect(moved.bottom).toBeCloseTo(usual.bottom - 32);
  });
});
