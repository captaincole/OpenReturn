import { PDFDocument } from "@cantoo/pdf-lib";
import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { openPdf, savePdf } from "../../../src/render/pdfIo.js";

const blank = readFileSync(
  new URL("../../../../sources/2025/forms/federal/1040/blank.pdf", import.meta.url),
);

describe("opening and saving a form", () => {
  afterEach(() => vi.restoreAllMocks());

  it("waits for no timer: a covered window slows each one", async () => {
    const timer = vi.spyOn(globalThis, "setTimeout");
    const saved = await savePdf(await openPdf(blank));
    expect(timer).not.toHaveBeenCalled();
    const again = await PDFDocument.load(saved);
    expect(again.getPageCount()).toBe((await PDFDocument.load(blank)).getPageCount());
  });
});
