import { createCanvas } from "@napi-rs/canvas";
import { once } from "node:events";
import type { Worker as Thread, WorkerOptions } from "node:worker_threads";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { gray } from "../../../../src/mastra/documents/gray";
import { inTurn, printIn } from "../../../../src/mastra/documents/ocr";
import { readPicture } from "../../../../src/mastra/documents/picture";

/*
 * The thread that reads a picture, with another program in the engine's place: one that
 * ends, breaks or never answers. Reading with the real engine is in
 * integration/readPicture.test.ts.
 */

const fake = vi.hoisted(() => ({ onPage: "", threads: [] as Thread[] }));

vi.mock("node:worker_threads", async (original) => {
  const real = await original<typeof import("node:worker_threads")>();
  class Worker extends real.Worker {
    constructor(_script: string, options: WorkerOptions) {
      const program = `
        const { parentPort } = require("node:worker_threads");
        parentPort.on("message", ({ jobId, action }) => {
          const answer = (status, data) => parentPort.postMessage({ jobId, status, data });
          if (action !== "recognize") return answer("resolve");
          ${fake.onPage}
        });`;
      super(program, { ...options, eval: true });
      fake.threads.push(this);
    }
  }
  return { ...real, Worker };
});

const WORKS = `answer("resolve", { blocks: [] });`;
const read = () => inTurn(() => printIn(gray(8, 8, 255), "page"));
const FAILED = "the OCR engine failed";

beforeEach(() => {
  fake.threads.length = 0;
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
});
/* The thread is the module's own, so each test ends it, as a minute with nothing to read does. */
afterEach(async () => {
  const last = fake.threads.at(-1)!;
  const ended = last.threadId === -1 ? undefined : once(last, "exit");
  vi.advanceTimersByTime(60_000);
  await ended;
  vi.useRealTimers();
});

it.each([
  ["ends", "process.exit(3);"],
  ["throws", "throw new Error('SSN 666-47-3826');"],
  ["answers with an error", "answer('reject', 'SSN 666-47-3826');"],
])(
  "fails, without a word of the page, when the thread %s, and reads the next page",
  async (_, fault) => {
    fake.onPage = fault;
    await expect(read()).rejects.toThrow(new Error(FAILED));
    fake.onPage = WORKS;
    expect(await read()).toEqual([]);
    expect(fake.threads).toHaveLength(2);
  },
);

it("refuses the picture, with one line that says nothing of it", async () => {
  fake.onPage = "throw new Error('SSN 666-47-3826');";
  const line = vi.spyOn(console, "error").mockImplementation(() => {});
  const picture = createCanvas(200, 100).toBuffer("image/png");
  expect(await readPicture(picture)).toEqual({ refused: "failed" });
  expect(line.mock.calls).toEqual([["[documents] a picture could not be read: Error"]]);
  line.mockRestore();
});

it("fails when a page takes two minutes, and ends the thread that is stuck on it", async () => {
  fake.onPage = "for (;;);";
  const failed = expect(read()).rejects.toThrow(new Error(FAILED));
  await vi.waitFor(() => expect(fake.threads).toHaveLength(1));
  const ended = once(fake.threads[0], "exit");
  await vi.advanceTimersByTimeAsync(120_000);
  await failed;
  await ended;
  fake.onPage = WORKS;
  expect(await read()).toEqual([]);
});

it("reads one picture at a time, in one thread, and ends it after a minute with none", async () => {
  fake.onPage = WORKS;
  const order: string[] = [];
  const picture = (name: string) =>
    inTurn(async () => {
      order.push(`${name} starts`);
      await printIn(gray(8, 8, 255), "page");
      await printIn(gray(8, 8, 255), "line");
      order.push(`${name} ends`);
    });
  await Promise.all([picture("one"), picture("two"), picture("three")]);
  expect(order).toEqual(
    ["one", "two", "three"].flatMap((name) => [`${name} starts`, `${name} ends`]),
  );
  expect(fake.threads).toHaveLength(1);
  const ended = once(fake.threads[0], "exit");
  vi.advanceTimersByTime(59_000);
  expect(fake.threads[0].threadId).toBeGreaterThan(0);
  vi.advanceTimersByTime(1_000);
  await ended;
});
