import { PDFDocument, StandardFonts } from "@cantoo/pdf-lib";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { stopIfFilesRemain } from "../../../../src/mastra/redact/attachments";
import { followReadHere } from "../../../../src/mastra/redact/setting";
import {
  extractAllGroups,
  extractFormGroup,
} from "../../../../src/mastra/workflows/ingestPriorReturn/extractors";
import {
  pageParts,
  slicePdfPages,
} from "../../../../src/mastra/workflows/ingestPriorReturn/pdfPages";
import type { ReaderTools } from "../../../../src/mastra/workflows/ingestPriorReturn/readerTools";
import {
  type ExtractionGroup,
  triagePriorReturnPdf,
} from "../../../../src/mastra/workflows/ingestPriorReturn/triage";

const group: ExtractionGroup = {
  id: "one",
  kind: "federal_schedule_1",
  pages: [2],
  formCodes: ["schedule_1"],
};
let bytes: Uint8Array;

beforeAll(async () => {
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  for (const text of ["Form 1040 2024", "Schedule 1 2024"]) {
    pdf.addPage([200, 100]).drawText(text, { x: 10, y: 50, size: 10, font });
  }
  bytes = await pdf.save();
});

function reader(readsPdf: boolean) {
  const ask = vi.fn<ReaderTools["ask"]>().mockResolvedValue({
    output: { pages: [], schedule1Lines: [] },
    inputTokens: 10,
    outputTokens: 5,
  });
  const renderPages = vi.fn<ReaderTools["renderPages"]>(async (_, pages, scale) =>
    pages.map((page) => ({ page, base64Png: "image " + page + " at " + scale })),
  );
  const tools: ReaderTools = { readsPdf, ask: ask as ReaderTools["ask"], renderPages };
  return { tools, ask, renderPages };
}

afterEach(() => {
  followReadHere(false);
  vi.useRealTimers();
});

describe("a model call of the import with local reading on", () => {
  beforeEach(() => followReadHere(true));

  it.each([
    ["a PDF", { type: "file", data: "JVBERi0=", mediaType: "application/pdf" }],
    ["a picture's bytes", { type: "image", image: new Uint8Array([137, 80]) }],
    ["a link", { type: "image", image: new URL("https://files.example.com/w2.png") }],
    ["a part of a type nobody has heard of", { type: "hologram", data: "JVBERi0=" }],
    ["no part at all", null],
  ])("is stopped when it holds %s", (_, part) => {
    const content = [{ type: "text", text: "Page 1" }, part];
    expect(() => stopIfFilesRemain([{ content }])).toThrow(
      /nothing was sent.*something other than text/,
    );
  });

  it("allows text through the last check", () => {
    expect(() =>
      stopIfFilesRemain([{ content: [{ type: "text", text: "Page 1" }] }, { content: "Page 2" }]),
    ).not.toThrow();
  });

  it.each([true, false])(
    "refuses each direct entry before drawing or sending a page (native PDF %s)",
    async (readsPdf) => {
      const { tools, ask, renderPages } = reader(readsPdf);
      const refusal = /Read documents on this computer.*enter the amounts manually/;
      await expect(pageParts(tools, bytes, [2], { scale: 1, asPdf: readsPdf })).rejects.toThrow(
        refusal,
      );
      await expect(triagePriorReturnPdf(tools, bytes, 2)).rejects.toThrow(refusal);
      await expect(extractFormGroup(tools, group, bytes, 2024)).rejects.toThrow(refusal);
      await expect(extractAllGroups(tools, [group], bytes, 2024)).rejects.toThrow(refusal);
      expect(renderPages).not.toHaveBeenCalled();
      expect(ask).not.toHaveBeenCalled();
    },
  );

  it.each(["triage", "extraction"])(
    "checks again if the setting changes during %s rendering",
    async (step) => {
      followReadHere(false);
      const { tools, ask, renderPages } = reader(false);
      renderPages.mockImplementationOnce(async () => {
        followReadHere(true);
        return [{ page: 2, base64Png: "image" }];
      });
      const reading =
        step === "triage"
          ? triagePriorReturnPdf(tools, bytes, 2)
          : extractFormGroup(tools, group, bytes, 2024);
      await expect(reading).rejects.toThrow(/nothing was sent.*something other than text/);
      expect(renderPages).toHaveBeenCalledOnce();
      expect(ask).not.toHaveBeenCalled();
    },
  );
});

describe("the import's requests with local reading off", () => {
  beforeEach(() => {
    followReadHere(false);
    /* A saved PDF holds the time it was made. */
    vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-01-02T03:04:05Z") });
  });
  const picture = (page: number, scale: number) => [
    { type: "text", text: "--- Original Page " + page + " ---" },
    { type: "file", data: "image " + page + " at " + scale, mediaType: "image/png" },
  ];
  const triagePrompt =
    "Classify these 2 tax return pages (Original Pages 1, 2). Return one entry per page.";
  const extractPrompt = "Extract from tax year 2024 forms (schedule_1) on pages 2.";

  it("uses labeled pictures for triage and a slice of the PDF for a model that reads PDFs", async () => {
    const { tools, ask, renderPages } = reader(true);
    await triagePriorReturnPdf(tools, bytes, 2);
    await extractFormGroup(tools, group, bytes, 2024);
    expect(renderPages).toHaveBeenCalledExactlyOnceWith(bytes, [1, 2], 0.9);
    expect(ask.mock.calls.map(([request]) => request.parts)).toEqual([
      [{ type: "text", text: triagePrompt }, ...picture(1, 0.9), ...picture(2, 0.9)],
      [
        { type: "text", text: extractPrompt },
        { type: "text", text: "Attached PDF contains original pages: 2." },
        {
          type: "file",
          data: Buffer.from(await slicePdfPages(bytes, [2])).toString("base64"),
          mediaType: "application/pdf",
        },
      ],
    ]);
  });

  it("uses pictures for both steps with any other model", async () => {
    const { tools, ask, renderPages } = reader(false);
    await triagePriorReturnPdf(tools, bytes, 2);
    await extractFormGroup(tools, group, bytes, 2024);
    expect(renderPages.mock.calls).toEqual([
      [bytes, [1, 2], 0.9],
      [bytes, [2], 1.5],
    ]);
    expect(ask.mock.calls.map(([request]) => request.parts)).toEqual([
      [{ type: "text", text: triagePrompt }, ...picture(1, 0.9), ...picture(2, 0.9)],
      [{ type: "text", text: extractPrompt }, ...picture(2, 1.5)],
    ]);
  });

  it("gives back the answer as the model wrote it, whatever its texts look like", async () => {
    const { tools, ask } = reader(true);
    const output = { payers: ["Bank [SSN-1] (?)", ""] };
    ask.mockResolvedValueOnce({ output, inputTokens: 4, outputTokens: 2 });
    const result = await extractFormGroup(tools, group, bytes, 2024);
    expect(result.data).toEqual(output);
  });
});
