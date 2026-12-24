import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { gzipSync } from "node:zlib";
import { beforeEach, expect, it, vi } from "vitest";
import { Missing } from "../../../../src/mastra/documents/faults";
import { gray } from "../../../../src/mastra/documents/gray";
import { printIn } from "../../../../src/mastra/documents/ocr";

/* The OCR engine, with another one in its place that breaks. The real one is in integration/readPicture.test.ts. */

const dir = mkdtempSync(path.join(tmpdir(), "openreturn-ocr-"));
const named = (name: string, text: string | Buffer) => {
  writeFileSync(path.join(dir, name), text);
  return path.join(dir, name);
};
const whole = {
  script: named(
    "script.js",
    `globalThis.engines = (globalThis.engines ?? 0) + 1;
    exports.setAdapter = () => {};
    exports.dispatchHandlers = ({ action }, answer) => {
      const fault = action === "recognize" && globalThis.fault;
      answer({ status: "progress" });
      answer(fault ? { status: "reject", data: fault } : { status: "resolve", data: { blocks: [] } });
    };`,
  ),
  core: named("core.js", "module.exports = async () => {};"),
  language: named("eng.gz", gzipSync("data")),
};
const files = vi.hoisted(() => ({ now: {} as Record<string, string> }));
vi.mock("../../../../src/mastra/documents/install", () => ({ engineFiles: () => files.now }));

const engine = globalThis as { fault?: string; engines?: number };
beforeEach(() => void (files.now = whole));
const read = () => printIn(gray(8, 8, 255), "page");

it("fails without a word of the page, and reads the next one with a new engine", async () => {
  engine.fault = "SSN 666-47-3826";
  await expect(read()).rejects.toThrow(new Error("the OCR engine failed"));
  delete engine.fault;
  expect(await read()).toEqual([]);
  expect(await read()).toEqual([]);
  expect(engine.engines).toBe(2);
});

it.each(["language", "script", "core"])(
  "names what is missing of an install without its %s",
  async (part) => {
    engine.fault = "to get a new engine";
    await read().catch(() => {});
    delete engine.fault;
    files.now = { ...whole, [part]: path.join(dir, "gone") };
    const error = await read().catch((reason: unknown) => reason);
    expect(error).toBeInstanceOf(Missing);
    expect((error as Error).message).toContain(path.join(dir, "gone"));
    expect((error as Error).message).not.toContain("\n");
  },
);
