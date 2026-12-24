import { PDFDocument, StandardFonts } from "@cantoo/pdf-lib";
import { Agent } from "@mastra/core/agent";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { extractFormGroup } from "../../../../src/mastra/workflows/ingestPriorReturn/extractors";
import { TEXT_RULES } from "../../../../src/mastra/workflows/ingestPriorReturn/pageTexts";
import {
  renderPagesToPng,
  returnPictures,
  slicePdfPages,
} from "../../../../src/mastra/workflows/ingestPriorReturn/pdfPages";
import {
  type ExtractionGroup,
  triagePriorReturnPdf,
} from "../../../../src/mastra/workflows/ingestPriorReturn/triage";
import { runVisionJudge } from "../../../../src/mastra/workflows/ingestPriorReturn/visionJudge";

/*
 * What the prior-year import's one model call may carry. With REDACT_IDS on it is
 * text or nothing, whoever built the request (tests/integration/priorYearRedacted.test.ts
 * runs the import itself). With it off the requests are the ones they always
 * were. Every model call of the import is Agent.generate, so the tests watch
 * that one method.
 */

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

const answer = { pages: [], schedule1Lines: [] };
beforeEach(() => {
  vi.stubEnv("CADE_MODEL", "anthropic/scripted");
  vi.stubEnv("CADE_MODEL_URL", "");
  vi.spyOn(Agent.prototype, "generate").mockResolvedValue({ object: answer, usage: {} } as never);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("a model call of the import with REDACT_IDS on", () => {
  beforeEach(() => vi.stubEnv("REDACT_IDS", "1"));
  const judge = (content: unknown) =>
    runVisionJudge("test", "test", [{ role: "user", content }], z.object({}));

  it.each([
    ["a PDF", { type: "file", data: "JVBERi0=", mediaType: "application/pdf" }],
    ["a picture's bytes", { type: "image", image: new Uint8Array([137, 80]) }],
    ["a link", { type: "image", image: new URL("https://files.example.com/w2.png") }],
    ["a part of a type nobody has heard of", { type: "hologram", data: "JVBERi0=" }],
    ["no part at all", null],
  ])("is stopped when it holds %s", async (_, part) => {
    await expect(judge([{ type: "text", text: "Page 1" }, part])).rejects.toThrow(
      /nothing was sent.*something other than text/,
    );
    expect(Agent.prototype.generate).not.toHaveBeenCalled();
  });

  it("goes out when it holds text", async () => {
    await judge([{ type: "text", text: "Page 1" }]);
    await judge("Page 1");
    expect(Agent.prototype.generate).toHaveBeenCalledTimes(2);
  });

  it("is stopped when a step is given the return as pictures", async () => {
    const pages = await returnPictures(bytes);
    await expect(triagePriorReturnPdf(pages)).rejects.toThrow(/nothing was sent/);
    await expect(extractFormGroup(group, pages, 2024)).rejects.toThrow(/nothing was sent/);
    expect(Agent.prototype.generate).not.toHaveBeenCalled();
  });
});

describe("the import's requests with REDACT_IDS off", () => {
  beforeEach(() => {
    vi.stubEnv("REDACT_IDS", "0");
    /* A saved PDF holds the time it was made. */
    vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-01-02T03:04:05Z") });
  });
  const base64 = (part: Uint8Array) => Buffer.from(part).toString("base64");
  const picture = async (page: number, scale: number, label: string) => {
    const [{ base64Png }] = await renderPagesToPng(bytes, [page], scale);
    return [
      { type: "text", text: `--- Original Page ${page} ---` },
      {
        type: "file",
        data: base64Png,
        mediaType: "image/png",
        filename: `${label}-p${page}.png`,
      },
    ];
  };
  const sent = () => {
    const { calls, contexts } = vi.mocked(Agent.prototype.generate).mock;
    const instructions = contexts.map((agent) => (agent as unknown as Agent).getInstructions());
    expect(JSON.stringify(instructions)).toContain("tax");
    expect(JSON.stringify(instructions)).not.toContain(TEXT_RULES.slice(0, 40));
    return calls.map(([messages]) => messages);
  };
  const triagePrompt =
    "Classify these 2 tax return pages (Original Pages 1, 2). Return one entry per page.";
  const extractPrompt = "Extract from tax year 2024 forms (schedule_1) on pages 2.";

  it("are labeled pictures for triage and a slice of the PDF for a model that reads PDFs", async () => {
    const pages = await returnPictures(bytes);
    await triagePriorReturnPdf(pages);
    await extractFormGroup(group, pages, 2024);
    const triage = [
      { type: "text", text: triagePrompt },
      ...(await picture(1, 0.9, "triage-p1-2")),
      ...(await picture(2, 0.9, "triage-p1-2")),
    ];
    const extract = [
      { type: "text", text: extractPrompt },
      { type: "text", text: "Attached PDF contains original pages: 2." },
      {
        type: "file",
        data: base64(await slicePdfPages(bytes, [2])),
        mediaType: "application/pdf",
        filename: "one.pdf",
      },
    ];
    expect(sent()).toEqual([
      [{ role: "user", content: triage }],
      [{ role: "user", content: extract }],
    ]);
  });

  it("are pictures for both steps with any other model", async () => {
    vi.stubEnv("CADE_MODEL_URL", "http://localhost:9/v1");
    await extractFormGroup(group, await returnPictures(bytes), 2024);
    const extract = [{ type: "text", text: extractPrompt }, ...(await picture(2, 1.5, "one"))];
    expect(sent()).toEqual([[{ role: "user", content: extract }]]);
  });

  it("give back the answer as the model wrote it, whatever its texts look like", async () => {
    const schema = z.object({ payers: z.array(z.string()) });
    const object = { payers: ["Bank [SSN-1] (?)", ""] };
    vi.mocked(Agent.prototype.generate).mockResolvedValue({ object, usage: {} } as never);
    const { ask } = await returnPictures(bytes);
    const request = { step: "extract", id: "one", label: "one", instructions: "", prompt: "" };
    const judged = await ask({ ...request, step: "extract", pages: [1], schema });
    expect(judged.output).toEqual(object);
  });
});
