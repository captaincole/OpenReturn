/*
 * "Read documents on this computer", from a file in a message to what leaves this computer. A
 * worker that says what the test tells it stands in for the reader (e2e/specs/readHere.e2e.ts
 * has the real one), and the model's server is a script that keeps what it gets.
 */
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { Page } from "../../cade/src/mastra/documents/page";
import { readDocument } from "../../cade/src/mastra/documents/read";
import type { Job } from "../../cade/src/mastra/documents/readerJob";
import { readDocument as evaluateDocument } from "../evals/ingest/readDocument";
import { startRun } from "../evals/runs";
import { runAgentTurn } from "../src/core/agent";
import { cadeAgent, connectCade } from "../src/core/cade";
import { analyzeDocument } from "../src/core/documentAnalysis";
import { DocumentShelf } from "../src/core/documentShelf";
import { DEFAULT_DESKTOP_SETTINGS, FilingStore, type FilingRecord } from "../src/core/filingStore";
import { streamModelTurn, type LlmAttachment, type ModelConfig } from "../src/core/llm";
import { ThreadMemoryStore } from "../src/core/memory";
import { followReadHere, valueShower } from "../src/core/readHere";
import type { DesktopKernel } from "../src/kernel/types";
import { createSqliteKernel } from "./support/sqliteKernel";

const SSN = "666-47-3826";
const word = (text: string, x0: number, y0: number) => {
  return { text, x0, y0, x1: x0 + text.length * 5, y1: y0 + 10 };
};
const page = (number: number): Page => ({
  number,
  width: 612,
  height: 792,
  words: [
    ...["Employee's", "social", "security", "number"].map((text, at) =>
      word(text, 20 + at * 60, 20),
    ),
    word(SSN, 20, 34),
    word("Wages", 20, 80),
    word("148,500.00", 20, 94),
  ],
});

/* What the workers do with a job, and the ones that were made. */
let pages = 1;
let hangsOn = 0;
let spentOn = 0;
const workers: { jobs: Job[]; isEnded: boolean }[] = [];
class FakeWorker extends EventTarget {
  readonly made = { jobs: [] as Job[], isEnded: false };
  constructor() {
    super();
    workers.push(this.made);
  }
  terminate() {
    this.made.isEnded = true;
  }
  postMessage(job: Job) {
    this.made.jobs.push(job);
    const send = (data: object) => this.dispatchEvent(new MessageEvent("message", { data }));
    queueMicrotask(() => {
      /* pdf.js sends this when it finds itself in a worker. */
      send({ sourceName: "worker", targetName: "main", action: "ready" });
      send({ said: { began: true } });
      send({ said: { count: pages } });
      for (let number = job.from; number <= pages; number += 1) {
        if (number === hangsOn) return;
        if (number === spentOn) return send({ spent: true });
        send({ said: { page: page(number), pictures: 15 } });
      }
      send({ said: { read: { pages: [] } } });
    });
  }
}

const model: ModelConfig = { provider: "custom", model: "scripted", baseUrl: "http://model/v1" };
let kernel: DesktopKernel;
let store: FilingStore;
let filing: FilingRecord;
let requests: string[];
let answers: object[];

beforeEach(async () => {
  vi.stubGlobal("Worker", FakeWorker);
  vi.stubGlobal("createImageBitmap", vi.fn());
  vi.stubGlobal(
    "OffscreenCanvas",
    class {
      getContext() {
        return {};
      }
    },
  );
  [pages, hangsOn, spentOn, requests, answers] = [1, 0, 0, [], []];
  kernel = await createSqliteKernel();
  kernel.llm.streamRequest = async ({ body }, onChunk) => {
    requests.push(body);
    const choices = [{ delta: answers.shift() ?? { content: "Done." } }];
    onChunk({ type: "data", chunk: `data: ${JSON.stringify({ choices })}\n\n` });
  };
  await connectCade(kernel);
  store = new FilingStore(kernel);
  filing = await store.createFiling(2025, "Test return");
  await store.saveSettings({ ...DEFAULT_DESKTOP_SETTINGS, readHere: true });
});
afterEach(async () => {
  await store.saveSettings(DEFAULT_DESKTOP_SETTINGS);
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

/* Each its own: a file that was read before is not read again. */
let files = 0;
const newPicture = () =>
  Uint8Array.from(`\x89PNG made up ${(files += 1)}`, (letter) => letter.charCodeAt(0));

async function send(userText: string) {
  const saved = await store.saveUserDocument({
    filingId: filing.id,
    category: "uploads",
    filename: "w2.png",
    mimeType: "image/png",
    bytes: newPicture(),
  });
  return turn(userText, { documentId: saved.id, filename: saved.filename });
}

function turn(userText: string, attachment?: { documentId: string; filename: string }) {
  const memory = new ThreadMemoryStore(kernel.db);
  const threadId = `${filing.id}::return`;
  const { instructions, registry } = cadeAgent("return", memory, threadId);
  return runAgentTurn({
    kernel,
    memory,
    registry,
    model,
    systemPrompt: instructions,
    threadId,
    conversation: "return",
    ctx: { userId: filing.ownerId, filingId: filing.id, taxYear: 2025 },
    userText,
    attachment,
  });
}

const FILE = /image_url|iVBORw0|iVBOR/;

it("sends a file's text with tokens, and gives the tool and the person the real number", async () => {
  const facts = [
    { category: "identity", key: "identity.ssn", value: "[SSN-1]", sourceNote: "W-2 box a" },
  ];
  const call = { name: "record-tax-facts", arguments: JSON.stringify({ year: 2025, facts }) };
  answers = [
    { tool_calls: [{ index: 0, id: "call-1", function: call }] },
    { content: "I recorded [SSN-1]." },
  ];
  const { finalText } = await send(`Here is my W-2. My SSN is ${SSN}.`);

  expect(requests).toHaveLength(2);
  for (const request of requests) {
    expect(request).toContain('[Document \\"w2.png\\", 1 page');
    expect(request).toContain("148,500.00");
    expect(request).toContain("My SSN is [SSN-1].");
    expect(request).toContain("ID redaction is on");
    expect(request).not.toContain(SSN);
    expect(request).not.toMatch(FILE);
  }
  const [fact] = await kernel.db.query(
    "SELECT fact_value FROM tax_facts WHERE filing_id = ? AND fact_key = 'identity.ssn'",
    [filing.id],
  );
  expect(fact.fact_value).toBe(JSON.stringify(SSN));
  const show = await valueShower({ userId: filing.ownerId, filingId: filing.id });
  expect(show(finalText)).toBe("I recorded …3826.");
  expect(show("[SSN-9]")).toBe("[SSN-9]");
});

it("keeps the same attachment boundary in the desktop ingest evaluation", async () => {
  const base64 = btoa("%PDF-1.7 synthetic input for the worker");
  followReadHere(false);
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(atob(base64))));
  const result = await startRun({
    kernel,
    model,
    evalId: "ingest",
    scope: "short",
    filter: "alex",
  });
  expect(result).toMatchObject({ status: "completed", total: 1 });
  expect(await kernel.db.query("SELECT id FROM filings")).toEqual([{ id: filing.id }]);
  expect(requests).toHaveLength(1);
  expect(requests[0]).toContain("148,500.00");
  expect(requests[0]).toContain("[SSN-1]");
  expect(requests[0]).not.toContain(SSN);
  expect(requests[0]).not.toContain(base64);
});

it("removes only the hidden evaluation return when saving a document fails", async () => {
  const save = vi
    .spyOn(FilingStore.prototype, "saveUserDocument")
    .mockRejectedValueOnce(new Error("Cannot save the test file"));
  try {
    await expect(
      evaluateDocument({ kernel, model, filename: "sample.pdf", bytes: new Uint8Array(1) }),
    ).rejects.toThrow("Cannot save the test file");
  } finally {
    save.mockRestore();
  }
  expect(requests).toHaveLength(0);
  expect(await kernel.db.query("SELECT id FROM filings")).toEqual([{ id: filing.id }]);
  expect(
    await kernel.db.query("SELECT id FROM users WHERE email LIKE '%@eval.desktop.local'"),
  ).toEqual([]);
});

it("changes nothing while it is off", async () => {
  await store.saveSettings(DEFAULT_DESKTOP_SETTINGS);
  vi.stubGlobal("OffscreenCanvas", undefined);
  const made = workers.length;
  await send(`My SSN is ${SSN}.`);
  expect(requests[0]).toContain(SSN);
  expect(requests[0]).toMatch(/"image_url":\{"url":"data:image\/png;base64,/);
  expect(requests[0]).not.toContain("ID redaction is on");
  expect(workers).toHaveLength(made);
});

it("sends nothing when no page can be read and accepts a manual reply", async () => {
  spentOn = 1;
  await expect(send("Please read my W-2.")).rejects.toThrow(/enter the figures by hand/i);
  expect(requests).toEqual([]);
  await turn("Box 1 is $148,500.");
  expect(requests).toHaveLength(1);
  expect(requests[0]).toContain("148,500");
  expect(requests[0]).not.toMatch(FILE);
});

it("keeps the readable pages when one page fails", async () => {
  [pages, spentOn] = [2, 1];
  await send("Please read my W-2.");
  expect(requests).toHaveLength(1);
  expect(requests[0]).toContain("Page 1: not read");
  expect(requests[0]).toContain("--- Page 2 ---");
  expect(requests[0]).toContain("148,500.00");
  expect(requests[0]).not.toMatch(FILE);
  expect(requests[0]).not.toContain(SSN);
});

it("refuses an unreadable file before starting a model request", async () => {
  const saved = await store.saveUserDocument({
    filingId: filing.id,
    category: "uploads",
    filename: "unreadable.png",
    mimeType: "image/png",
    bytes: new TextEncoder().encode("No image here"),
  });
  await expect(
    turn("Please read my W-2.", { documentId: saved.id, filename: saved.filename }),
  ).rejects.toThrow(/enter the figures by hand/i);
  expect(requests).toEqual([]);
});

it("refuses an upload on an older web view, and the person can still type the figures", async () => {
  vi.stubGlobal("OffscreenCanvas", undefined);
  const made = workers.length;
  await expect(send("Here is my W-2.")).rejects.toThrow(/update .*enter the figures by hand/i);
  expect(requests).toEqual([]);
  await turn("Box 1 is $148,500.");
  expect(requests).toHaveLength(1);
  expect(requests[0]).toContain("148,500");
  expect(requests[0]).not.toContain("[Attached");
  expect(requests[0]).not.toMatch(FILE);
  expect(workers).toHaveLength(made);
});

it("keeps a file from an earlier turn out of a manual reply on an older web view", async () => {
  await send("Here is my W-2.");
  expect(requests[0]).toContain("148,500.00");
  vi.stubGlobal("createImageBitmap", undefined);
  await turn("What comes next?");
  expect(requests).toHaveLength(2);
  expect(requests[1]).toContain("What comes next?");
  expect(requests[1]).not.toContain("148,500.00");
  expect(requests[1]).not.toMatch(FILE);
});

/* Check the registries that each conversation actually uses. */
it("gives no tool a token that was never issued", async () => {
  const ctx = { userId: filing.ownerId, filingId: filing.id, taxYear: 2025 };
  const memory = new ThreadMemoryStore(kernel.db);
  for (const conversation of ["return", "deductions"] as const) {
    const { registry } = cadeAgent(conversation, memory, "thread");
    const names = registry.toolNames().filter((name) => name !== "updateWorkingMemory");
    expect(names.length).toBeGreaterThan(5);
    for (const name of names) {
      const call = registry.getTool(name)!.execute({ probe: "[SSN-9]" }, ctx);
      await expect(call, name).rejects.toThrow("[SSN-9]");
    }
  }
});

it("ends a worker that hangs on a page, and reads the next page with another", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "performance"] });
  [pages, hangsOn] = [3, 2];
  const earlier = new Set(workers.flatMap(({ jobs }) => jobs));
  const isAtWork = ({ jobs }: { jobs: Job[] }) => jobs.some((job) => !earlier.has(job));
  const reading = readDocument(newPicture());
  await vi.waitFor(() => expect(workers.some(isAtWork)).toBe(true));
  const hanging = workers.find(isAtWork)!;
  await vi.advanceTimersByTimeAsync(120_000);
  const read = await reading;
  expect(hanging.isEnded).toBe(true);
  expect(workers.at(-1)!.jobs.map(({ from }) => from)).toEqual([3]);
  expect(read).toMatchObject({
    pages: [{ number: 1 }, { number: 2, refused: "failed" }, { number: 3 }],
  });
});

it("replaces a worker at its canvas limit without losing the pages on either side", async () => {
  [pages, spentOn] = [3, 2];
  const read = await readDocument(newPicture());
  expect(read).toMatchObject({
    pages: [{ number: 1 }, { number: 2, refused: "failed" }, { number: 3 }],
  });
  expect(workers.at(-2)?.isEnded).toBe(true);
  expect(workers.at(-1)?.jobs.map(({ from }) => from)).toEqual([3]);
});

it("sends nothing of a file that belongs to no return", async () => {
  const shelf = new DocumentShelf(kernel);
  const { document } = await shelf.addFile({
    profile: "you",
    filename: "w2.png",
    bytes: newPicture(),
  });
  await analyzeDocument({ kernel, shelf, model, document });
  const [failed] = await shelf.listDocuments("you");
  expect(failed).toMatchObject({ status: "failed", error: expect.stringContaining("is off") });

  /* A call that a later change adds, with no return or with pages made for a model that sees. */
  const pagesOfIt: LlmAttachment = {
    filename: "w2.png",
    mimeType: "image/png",
    base64Pages: ["iVBOR"],
    isPdfNative: false,
  };
  const ask = (userId?: string) =>
    streamModelTurn({
      transport: kernel.llm,
      config: model,
      system: "",
      messages: [{ role: "user", content: "Read it.", attachment: pagesOfIt }],
      tools: [],
      userId,
    });
  await expect(ask()).rejects.toThrow("is off");
  await expect(ask(filing.ownerId)).rejects.toThrow("nothing was sent");
  expect(requests).toEqual([]);
});

it.each(["anthropic", "openai", "custom", "ollama"] as const)(
  "keeps replayed files, plans, calls, errors and results local on %s",
  async (provider) => {
    const input = { ssn: SSN, wages: 148500 };
    const messages = [
      {
        role: "user" as const,
        content: "Please check this.",
        attachment: {
          filename: "form.pdf",
          mimeType: "application/pdf",
          base64Pages: [],
          isPdfNative: false,
          unread: new TextEncoder().encode("%PDF-1.7 synthetic " + provider),
        },
      },
      {
        role: "assistant" as const,
        content: "",
        toolCalls: [{ id: "one", name: "record", arguments: input }],
      },
      {
        role: "tool" as const,
        toolCallId: "one",
        content: JSON.stringify({
          ssn: SSN,
          copy: { type: "image", data: "duplicate-file" },
          amount: 148500,
        }),
      },
      {
        role: "assistant" as const,
        content: "Try again.",
        toolCalls: [{ id: "two", name: "record", arguments: input }],
      },
      { role: "tool" as const, toolCallId: "two", content: "Invalid SSN " + SSN },
      {
        role: "user" as const,
        content: "Continue. data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAE=",
      },
    ];
    kernel.llm.streamRequest = async ({ body }) => {
      requests.push(body);
    };
    await streamModelTurn({
      transport: kernel.llm,
      config: { ...model, provider },
      userId: filing.ownerId,
      system: ["A fixed instruction", "Working memory: SSN " + SSN],
      messages,
      tools: [],
    });
    expect(requests).toHaveLength(1);
    expect(requests[0]).not.toContain(SSN);
    expect(requests[0]).not.toMatch(/duplicate-file|iVBORw|image_url|"document"|JVBER/);
    expect(requests[0]).toContain("Working memory: SSN [SSN-1]");
    expect(requests[0]).toContain("Invalid SSN [SSN-1]");
    expect(requests[0]).toContain("148,500.00");
    expect(requests[0]).toContain("148500");
    expect(input.ssn).toBe(SSN);
  },
);

it("covers a deductions turn and keeps the vault with its own return", async () => {
  const ctx = { userId: filing.ownerId, filingId: filing.id, taxYear: 2025 };
  const memory = new ThreadMemoryStore(kernel.db);
  const threadId = filing.id + "::deductions";
  const { instructions, registry } = cadeAgent("deductions", memory, threadId);
  await runAgentTurn({
    kernel,
    memory,
    threadId,
    registry,
    model,
    ctx,
    conversation: "deductions",
    systemPrompt: instructions,
    userText: "My SSN is " + SSN + ".",
  });
  expect(requests[0]).not.toContain(SSN);
  expect(requests[0]).toContain("[SSN-1]");
  expect((await valueShower(ctx))("[SSN-1]")).toBe("…3826");
  const other = await store.createFiling(2025, "Second");
  const show = await valueShower({ userId: other.ownerId, filingId: other.id });
  expect(show("[SSN-1]")).toBe("[SSN-1]");
  await store.deleteFiling(filing.id);
  expect((await valueShower(ctx))("[SSN-1]")).toBe("[SSN-1]");
  expect(await store.listFilings()).toMatchObject([{ id: other.id }]);
});

it("never repeats the native PDF from an earlier setting or alters the stored file", async () => {
  const bytes = new TextEncoder().encode("%PDF-1.7 stored synthetic");
  const saved = await store.saveUserDocument({
    filingId: filing.id,
    category: "uploads",
    filename: "w2.pdf",
    mimeType: "application/pdf",
    bytes,
  });
  const memory = new ThreadMemoryStore(kernel.db);
  const threadId = filing.id + "::return";
  const ctx = { userId: filing.ownerId, filingId: filing.id, taxYear: 2025 };
  const run = async (first: boolean) => {
    const { instructions, registry } = cadeAgent("return", memory, threadId);
    await runAgentTurn({
      kernel,
      memory,
      threadId,
      registry,
      ctx,
      conversation: "return",
      model: { provider: "anthropic", model: "scripted" },
      systemPrompt: instructions,
      userText: first ? "SSN " + SSN : "Check again.",
      attachment: first ? { documentId: saved.id, filename: saved.filename } : undefined,
    });
  };
  kernel.llm.streamRequest = async ({ body }, send) => {
    requests.push(body);
    const event = {
      type: "content_block_delta",
      index: 0,
      delta: { type: "text_delta", text: "Done." },
    };
    send({ type: "data", chunk: "data: " + JSON.stringify(event) + "\n\n" });
  };
  followReadHere(false);
  await run(true);
  followReadHere(true);
  await run(false);
  expect(requests[0]).toContain(btoa(new TextDecoder().decode(bytes)));
  expect(requests[0]).toContain(SSN);
  expect(requests[1]).not.toContain(SSN);
  expect(requests[1]).not.toMatch(/JVBER|"document"|"image"/);
  expect(requests[1]).toContain("[SSN-1]");
  expect(requests[1]).toContain("148,500.00");
  const [row] = await kernel.db.query("SELECT storage_path FROM user_documents WHERE id = ?", [
    saved.id,
  ]);
  expect(await kernel.blobs.readBlob(String(row.storage_path))).toEqual(bytes);
});
