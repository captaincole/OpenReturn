import { expect, it, vi } from "vitest";
import { Missing } from "../../../../src/mastra/documents/faults";
import { gray } from "../../../../src/mastra/documents/gray";
import { printIn } from "../../../../src/mastra/documents/ocr";
import type { Engine } from "../../../../src/mastra/documents/ocrEngine";

const fixture = vi.hoisted(() => ({ fault: "", engines: 0, missing: false }));
vi.mock("../../../../src/mastra/documents/ocrEngine", () => ({
  async newEngine() {
    if (fixture.missing) throw new Error("a file of the app is missing");
    fixture.engines++;
    const engine: Engine = {
      dispatchHandlers({ action }: { action?: string }, answer) {
        answer({ status: "progress", data: null });
        answer(
          action === "recognize" && fixture.fault
            ? { status: "reject", data: fixture.fault }
            : { status: "resolve", data: { blocks: [] } },
        );
      },
    };
    return { engine, data: new Uint8Array() };
  },
}));

const read = () => printIn(gray(8, 8, 255), "page");

it("reports a missing local engine and never quotes the page on failure", async () => {
  fixture.missing = true;
  await expect(read()).rejects.toBeInstanceOf(Missing);
  fixture.missing = false;
  fixture.fault = "SSN 666-47-3826";
  await expect(read()).rejects.toThrow(new Error("the OCR engine failed"));
  fixture.fault = "";
  expect(await read()).toEqual([]);
  expect(await read()).toEqual([]);
  expect(fixture.engines).toBe(2);
});
