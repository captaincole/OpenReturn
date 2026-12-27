import { beforeEach, expect, it, vi } from "vitest";
import type { DocumentRead } from "../../../../src/mastra/documents/page";
import { readDocument, retryFailures } from "../../../../src/mastra/documents/read";

/* What is kept of a file that was read, and what is read again. */

const readApart = vi.hoisted(() =>
  vi.fn<(job: unknown, signal?: AbortSignal) => Promise<unknown>>(),
);
vi.mock("../../../../src/mastra/documents/reader", () => ({ readApart }));

const page = { number: 1, width: 612, height: 792, words: [] };
const READ: DocumentRead = { pages: [page] };
/* A file of its own for each test: what was read is kept for the next one. */
let count = 0;
let bytes: Buffer;
beforeEach(() => {
  readApart.mockReset().mockResolvedValue(READ);
  bytes = Buffer.from(`%PDF-1.7 ${(count += 1)}`);
});

it("reads the same file once", async () => {
  const [first, second] = [readDocument(bytes), readDocument(new Uint8Array(bytes))];
  expect(await first).toBe(await second);
  expect(readApart).toHaveBeenCalledTimes(1);
});

it.each<[string, DocumentRead]>([
  ["a file", { refused: "failed" }],
  ["a page", { pages: [page, { number: 2, refused: "failed" }] }],
])("keeps that %s failed through one turn, and tries again in the next", async (_, failed) => {
  readApart.mockResolvedValueOnce(failed);
  expect(await readDocument(bytes)).toEqual(failed);
  expect(await readDocument(bytes)).toEqual(failed);
  retryFailures();
  expect(await readDocument(bytes)).toEqual(READ);
  retryFailures();
  expect(await readDocument(bytes)).toEqual(READ);
  expect(readApart).toHaveBeenCalledTimes(2);
});

it("keeps what is wrong with the file itself", async () => {
  readApart.mockResolvedValue({ refused: "damaged" });
  await readDocument(bytes);
  retryFailures();
  expect(await readDocument(bytes)).toEqual({ refused: "damaged" });
  expect(readApart).toHaveBeenCalledTimes(1);
});

/* A reader's own error may quote the document, so neither the caller nor the console gets its words. */
it("turns a fault into a refusal and logs the error's class only", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  readApart.mockRejectedValueOnce(new RangeError("bad glyph in 'SSN 666-47-3826'"));
  expect(await readDocument(bytes)).toEqual({ refused: "failed" });
  expect(log.mock.calls).toEqual([["[documents] a file could not be read: RangeError"]]);
  expect(await readDocument(bytes)).toEqual(READ);
  log.mockRestore();
});

it("goes on for one who still waits when another who asked before is gone", async () => {
  readApart.mockImplementationOnce(
    (_, signal) =>
      new Promise((__, fail) => signal!.addEventListener("abort", () => fail(signal!.reason))),
  );
  // Either file's digest can finish first. Cancel the caller who started the shared read.
  const calls = [new AbortController(), new AbortController()];
  const reads = calls.map(({ signal }) => readDocument(bytes, undefined, signal));
  await vi.waitFor(() => expect(readApart).toHaveBeenCalledTimes(1));
  const first = calls.findIndex((call) => call.signal === readApart.mock.calls[0][1]);
  expect(first).toBeGreaterThanOrEqual(0);
  calls[first].abort();
  await expect(reads[first]).rejects.toThrow("aborted");
  expect(await reads[1 - first]).toEqual(READ);
  expect(readApart).toHaveBeenCalledTimes(2);
  expect(readApart.mock.calls[1][1]).toBe(calls[1 - first].signal);
});
