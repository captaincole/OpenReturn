import { PDFDocument, StandardFonts } from "@cantoo/pdf-lib";
import { createCanvas } from "@napi-rs/canvas";
import { crc32 } from "node:zlib";
import { afterEach, describe, expect, it, vi } from "vitest";
import { layOut } from "../../../../src/mastra/documents/layout";
import type { Page } from "../../../../src/mastra/documents/page";
import { readDocument } from "../../../../src/mastra/documents/read";

/* Reading a file: what comes back for a page of text, and the refusal for everything else. */

const LINE = "Form 1099-INT Interest Income, tax year 2025";

async function pdfOf(pages: string[][]): Promise<PDFDocument> {
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  for (const lines of pages) {
    const page = pdf.addPage([612, 792]);
    lines.forEach((line, index) =>
      page.drawText(line, { x: 40, y: 700 - 20 * index, size: 10, font }),
    );
  }
  return pdf;
}

function claiming(side: number): Buffer {
  const file = createCanvas(80, 40).toBuffer("image/png");
  file.writeUInt32BE(side, 16);
  file.writeUInt32BE(side, 20);
  file.writeUInt32BE(crc32(file.subarray(12, 29)), 29);
  return file;
}

afterEach(() => vi.restoreAllMocks());

describe("readDocument", () => {
  it("gives the words of a PDF's text layer and where they stand, from the top left", async () => {
    const pdf = await pdfOf([[LINE, "Payer's TIN 12-3456789"]]);
    const read = await readDocument(await pdf.save());
    if ("refused" in read) throw new Error(read.refused);
    const [page] = read.pages as Page[];
    expect(page).toMatchObject({ number: 1, width: 612, height: 792 });
    expect(layOut(page).text).toBe(`${LINE}\nPayer's TIN 12-3456789`);
    const form = page.words[0];
    expect(form.text).toBe("Form");
    expect(form.x0).toBeCloseTo(40, 0);
    expect(form.y0).toBeGreaterThan(80);
    expect(form.y1).toBeLessThan(96);
    /* A word is about as wide as its letters. */
    expect(form.x1 - form.x0).toBeGreaterThan(15);
    expect(form.x1 - form.x0).toBeLessThan(30);
  });

  it("refuses the pages past the limit and reads the ones before", async () => {
    const pdf = await pdfOf([[LINE], [LINE], [LINE]]);
    const read = await readDocument(await pdf.save(), { pages: 2, pictures: 1 });
    expect(read).toMatchObject({
      pages: [{ number: 1 }, { number: 2 }, { number: 3, refused: "limit" }],
    });
  });

  it("says of a blank picture that nothing is on it, by itself and as a page", async () => {
    const png = createCanvas(200, 100).toBuffer("image/png");
    expect(await readDocument(png)).toEqual({ refused: "empty" });
    const pdf = await pdfOf([[LINE]]);
    const page = pdf.addPage([612, 792]);
    page.drawImage(await pdf.embedPng(png), { x: 0, y: 0, width: 612, height: 306 });
    expect(await readDocument(await pdf.save())).toMatchObject({
      pages: [{ number: 1 }, { number: 2, refused: "empty" }],
    });
  });

  it.each([
    ["was cut off on its way", createCanvas(200, 100).toBuffer("image/png").subarray(0, 60)],
    /* Reject invalid dimensions before allocating a bitmap. */
    ["is small and claims to be a hundred thousand pixels wide and high", claiming(100_000)],
    ["is a PNG's first bytes and no more", Buffer.from("\x89PNG\r\n\x1a\nIEND", "latin1")],
    ["is a JPEG's first bytes and no more", Buffer.from([0xff, 0xd8, 0xff, 0xd9])],
  ])("refuses a picture that %s, and reads the next file", async (_, bytes) => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await readDocument(bytes)).toEqual({ refused: "damaged" });
    expect(await readDocument(await (await pdfOf([[LINE]])).save())).toMatchObject({
      pages: [{ number: 1 }],
    });
  });

  it("refuses a PDF that needs a password", async () => {
    const pdf = await pdfOf([[LINE]]);
    pdf.encrypt({ userPassword: "open sesame", ownerPassword: "owner" });
    expect(await readDocument(await pdf.save())).toEqual({ refused: "password" });
  });

  it.each([
    ["a damaged PDF", "%PDF-1.7 SSN 666-47-3826", "damaged"],
    ["a file of another type", "SSN,666-47-3826", "type"],
    ["an empty file", "", "type"],
  ])("refuses %s", async (_, text, refused) => {
    expect(await readDocument(Buffer.from(text))).toEqual({ refused });
  });

  it("writes nothing to the console about a file, whatever is wrong with it", async () => {
    const lines = (["log", "warn", "error"] as const).map((each) =>
      vi.spyOn(console, each).mockImplementation(() => {}),
    );
    await readDocument(Buffer.from("%PDF-1.7 1 0 obj <</Name (SSN 666-47-3826)>> 12-3-4 endobj"));
    for (const line of lines) expect(line).not.toHaveBeenCalled();
  });
});
