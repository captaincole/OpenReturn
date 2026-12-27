/*
 * The one reader of a filed return, with a scripted model: the pages it sends, the facts it
 * gives a return, and what "Analyze a Return" keeps of somebody else's.
 */
import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { connectCade } from "../src/core/cade";
import {
  analyzeAsFiledReturn,
  analyzeDocument,
  recordReadingsInFiling,
} from "../src/core/documentAnalysis";
import { DocumentShelf, FILED_RETURN_READER, type ShelfProfile } from "../src/core/documentShelf";
import { filedReturnIn } from "../src/core/filedReturn";
import { FilingStore } from "../src/core/filingStore";
import { pictureOfShelf } from "../src/core/lastYearPicture";
import type { ModelConfig } from "../src/core/llm";
import { followReadHere } from "../src/core/readHere";
import { askAboutReturn, studyStateOf } from "../src/core/returnStudy";
import type { DesktopKernel, LlmProxyRequest } from "../src/kernel/types";
import { createSqliteKernel } from "./support/sqliteKernel";

/* Node has no canvas: a picture of a page is its number. */
vi.mock("../src/core/pdfRasterizer", () => ({
  renderPdfPages: async (_bytes: Uint8Array, pages: number[]) =>
    pages.map((pageNumber) => ({ pageNumber, pngBase64: `picture${pageNumber}` })),
  rasterizePdfInWebView: async () => [{ pageNumber: 1, pngBase64: "picture1" }],
}));

const PDF = readFileSync(
  new URL("../../engine/tests/scenarios/tcb-us-010/docs/04-form-1040-2024.pdf", import.meta.url),
);
const CLAUDE: ModelConfig = { provider: "anthropic", model: "test-model" };
const LOCAL: ModelConfig = { provider: "ollama", model: "test-model", baseUrl: "http://pc/v1" };

const person = (firstName: string, lastName: string, ssn: string) => ({
  firstName,
  lastName,
  ssn,
  occupation: "",
  bornBeforeThreshold: "unknown",
  blind: "unknown",
});
const PAGES = {
  pages: [1, 2].map((page) => ({
    page,
    formCode: "form_1040",
    taxYear: 2024,
    jurisdiction: "federal",
    title: "Form 1040 (2024)",
  })),
};
const FORM_1040 = {
  returnYear: 2024,
  filingStatus: "single",
  taxpayer: person("Dana", "Vance", "666-01-0041"),
  spouse: person("", "", ""),
  address: { street: "", apt: "", city: "", state: "", zip: "" },
  dependents: [],
  spouseItemizesSeparate: "unknown",
  digitalAssets: "no",
  itemized: "no",
  filedForm2555: "no",
  preparerName: "",
  form1040Lines: [
    { line: "line11", amount: 90_000 },
    { line: "line24", amount: 12_000 },
    { line: "line36", amount: 500 },
  ],
  schedule2Lines: [],
  schedule3Lines: [],
};

let kernel: DesktopKernel;
let shelf: DocumentShelf;
let sent: LlmProxyRequest[];

/* The first question is about every page; the next is about the pages of Form 1040. */
const answerTo = (request: LlmProxyRequest) =>
  request.body.includes("Classify these") ? PAGES : FORM_1040;

beforeEach(async () => {
  sent = [];
  kernel = await createSqliteKernel({
    onJsonRequest: async (request) => {
      sent.push(request);
      const text = JSON.stringify(answerTo(request));
      const answer =
        request.provider === "anthropic"
          ? { stop_reason: "end_turn", content: [{ type: "text", text }] }
          : { choices: [{ message: { content: text } }] };
      return { status: 200, body: JSON.stringify(answer) };
    },
    /* The step that sorts a file in Documents: it is a filed return. */
    onStreamRequest: async (_request, emit) => {
      const forms = [{ reader: FILED_RETURN_READER, label: "Form 1040", taxYear: 2024 }];
      for (const data of [
        {
          type: "content_block_start",
          index: 0,
          content_block: { type: "tool_use", id: "t", name: "describe_document" },
        },
        {
          type: "content_block_delta",
          index: 0,
          delta: { type: "input_json_delta", partial_json: JSON.stringify({ forms }) },
        },
        { type: "content_block_stop", index: 0 },
      ])
        emit({ type: "data", chunk: `data: ${JSON.stringify(data)}\n\n` });
    },
  });
  await connectCade(kernel);
  shelf = new DocumentShelf(kernel);
});

async function add(profile: ShelfProfile) {
  const { document } = await shelf.addFile({ profile, filename: "2024.pdf", bytes: PDF });
  return document;
}

afterEach(() => followReadHere(false));

describe("the one reader of a filed return", () => {
  it("looks at a picture of each page, then gives Claude the pages of a form as a PDF", async () => {
    await analyzeAsFiledReturn({ kernel, shelf, model: CLAUDE, document: await add("study") });
    expect(sent).toHaveLength(2);
    expect(sent[0].body).toContain("--- Original Page 2 ---");
    expect(sent[0].body).toContain("picture2");
    expect(sent[1].body).toContain("application/pdf");
  });

  it("gives any other model pictures only", async () => {
    await analyzeAsFiledReturn({ kernel, shelf, model: LOCAL, document: await add("study") });
    expect(sent[1].body).toContain("data:image/png;base64,picture1");
    expect(sent.some((request) => request.body.includes("application/pdf"))).toBe(false);
  });

  it("gives the person's own last return, from Documents, to the return of the next year", async () => {
    await analyzeDocument({ kernel, shelf, model: CLAUDE, document: await add("you") });
    const readings = await shelf.listReadings("you");
    expect(readings).toHaveLength(1);
    expect(readings[0]).toMatchObject({ label: "2024 filed tax return", taxYear: 2024 });
    expect(pictureOfShelf(readings)?.year).toBe(2024);

    const store = new FilingStore(kernel);
    const filing = await store.createFiling(2025, "Test return");
    const used = await recordReadingsInFiling({
      shelf,
      store,
      filing,
      readings,
      filenameOf: () => "2024.pdf",
    });
    expect(used.failed).toEqual([]);
    const fact = (await store.listFacts(filing.id)).find(
      (one) => one.key === "prior_year_return.form_1040",
    );
    expect(fact?.sourceNote).toContain("pp. 1, 2");
    expect(fact?.value).toMatchObject({
      taxpayer: { firstName: "Dana", ssn: "666-01-0041" },
      lines: { line11: 90_000 },
    });
  });

  it("keeps no Social Security number of a return that is only studied, in any field", async () => {
    FORM_1040.preparerName = "see 666-01-0042 and 12-3456789";
    const document = await add("study");
    await analyzeAsFiledReturn({ kernel, shelf, model: CLAUDE, document });
    const readings = await shelf.listReadings("study");
    expect(JSON.stringify(readings)).not.toContain("666-01-0041");
    expect(JSON.stringify(readings)).not.toContain("666-01-0042");
    expect(JSON.stringify(readings)).toContain("see [number removed] and 12-3456789");
    const [done] = await shelf.listDocuments("study");
    expect(studyStateOf(done, readings)).toMatchObject({
      kind: "ready",
      title: "Dana Vance · 2024 return",
    });
  });

  it("keeps the previous reading and its linked facts when local reading starts between pages and forms", async () => {
    const document = await add("you");
    await analyzeDocument({ kernel, shelf, model: CLAUDE, document });
    const readings = await shelf.listReadings("you");
    const store = new FilingStore(kernel);
    const filing = await store.createFiling(2025, "Synthetic");
    const used = await recordReadingsInFiling({
      shelf,
      store,
      filing,
      readings,
      filenameOf: () => document.filename,
    });
    expect(used.failed).toEqual([]);
    const facts = await store.listFacts(filing.id);
    expect(facts.some((row) => row.key === "prior_year_return.form_1040")).toBe(true);
    sent = [];
    await analyzeDocument({
      kernel,
      shelf,
      model: CLAUDE,
      document,
      onStage: (stage) => {
        if (stage.startsWith("Reading the forms")) followReadHere(true);
      },
    });
    expect(sent).toHaveLength(1);
    expect(sent[0].body).toContain("Classify these");
    expect(await shelf.listReadings("you")).toEqual(readings);
    expect(await store.listFacts(filing.id)).toEqual(facts);
    const [failed] = await shelf.listDocuments("you");
    expect(failed.error).toContain("Read documents on this computer");
  });

  it("keeps a studied return local if the setting changes after the first reading", async () => {
    const document = await add("study");
    await analyzeAsFiledReturn({ kernel, shelf, model: LOCAL, document });
    const [reading] = await shelf.listReadings("study");
    const stream = vi.spyOn(kernel.llm, "streamRequest");
    sent = [];
    followReadHere(true);
    await expect(
      askAboutReturn({
        kernel,
        model: CLAUDE,
        reading,
        taxYear: 2024,
        messages: [],
        onText: vi.fn(),
      }),
    ).rejects.toThrow(/Analyze a Return is off.*tax facts.*names/);
    expect(stream).not.toHaveBeenCalled();
    expect(sent).toEqual([]);
  });

  it("answers a question from the tax facts: no file, no picture, no Social Security number", async () => {
    await analyzeAsFiledReturn({ kernel, shelf, model: CLAUDE, document: await add("study") });
    const [reading] = await shelf.listReadings("study");
    const asked: LlmProxyRequest[] = [];
    kernel.llm.streamRequest = async (request, onChunk) => {
      asked.push(request);
      const text = "Line 11: $90,000.";
      const event =
        request.provider === "anthropic"
          ? { type: "content_block_delta", index: 0, delta: { type: "text_delta", text } }
          : { choices: [{ delta: { content: text } }] };
      onChunk({ type: "data", chunk: `data: ${JSON.stringify(event)}\n\n` });
    };
    /* As an earlier version stored it: the number is taken out again before it is sent. */
    const old = JSON.parse(JSON.stringify(reading).replace("Dana", "Dana 666-01-0042"));
    const messages = [{ id: "q", documentId: "d", role: "user" as const, content: "The AGI?" }];
    for (const model of [CLAUDE, LOCAL]) {
      const args = { kernel, model, reading: old, taxYear: 2024, messages, onText: () => {} };
      expect(await askAboutReturn(args)).toBe("Line 11: $90,000.");
    }
    expect(asked).toHaveLength(2);
    for (const { body } of asked) {
      expect(body).toContain("90000");
      expect(body).not.toContain("666-01-0042");
      expect(body).not.toContain("base64");
    }
  });

  it("asks for a new reading of a file that an earlier version read", () => {
    expect(filedReturnIn({ returnYear: 2024, federalForm1040: {} })).toBeNull();
  });
});
