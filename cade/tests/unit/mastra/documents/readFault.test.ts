import { expect, it, vi } from "vitest";
import { readDocument } from "../../../../src/mastra/documents/read";

vi.mock("../../../../src/mastra/documents/pdf", () => ({
  readPdf: () => Promise.reject(new RangeError("bad glyph in 'SSN 666-47-3826'")),
}));

/* A reader's own error may quote the document, so neither the caller nor the console gets its words. */
it("turns a reader's fault into a refusal and logs the error's class only", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  expect(await readDocument(Buffer.from("%PDF-1.7"))).toEqual({ refused: "failed" });
  expect(log.mock.calls).toEqual([["[documents] a file could not be read: RangeError"]]);
});
