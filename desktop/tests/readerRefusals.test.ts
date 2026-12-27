import { runInNewContext } from "node:vm";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { build } from "vite";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { tokenFor, valuesOfUser } from "../../cade/src/db/idVault";
import * as matcher from "../../cade/src/redact/find";
import { enqueueReview } from "../../cade/src/workflows/reviewDecision";
import { EVALS, startRun } from "../evals/runs";
import { connectCanon } from "../src/canonHost";
import { askQuestion } from "../src/core/askTurn";
import { connectCade } from "../src/core/cade";
import { analyzeAsFiledReturn, analyzeDocument } from "../src/core/documentAnalysis";
import { DocumentShelf } from "../src/core/documentShelf";
import { readReturnPdf } from "../src/core/filedReturn";
import { DEFAULT_DESKTOP_SETTINGS, FilingStore } from "../src/core/filingStore";
import { type ModelConfig } from "../src/core/llm";
import {
  displayPlan,
  followReadHere,
  isReadHere,
  READ_HERE,
  valueShower,
} from "../src/core/readHere";
import { displayedMessages } from "../src/core/state/conversationMessages";
import type { DesktopKernel } from "../src/kernel/types";
import { ChatMessage } from "../src/ui/chat/ChatMessage";
import { Markdown } from "../src/ui/Markdown";
import { SettingsView } from "../src/ui/SettingsView";
import { createSqliteKernel } from "./support/sqliteKernel";

let kernel: DesktopKernel;
let store: FilingStore;
const model: ModelConfig = {
  provider: "custom",
  model: "scripted",
  baseUrl: "http://127.0.0.1/v1",
};
const filename = "synthetic.pdf";
const pdfBytes = new TextEncoder().encode("%PDF-1.7");
beforeEach(async () => {
  kernel = await createSqliteKernel({
    corpus: [
      {
        blockId: "irs-1040-inst-2025::sec::standard-deduction::b01",
        publisher: "IRS",
        title: "Form 1040",
        text: "The standard deduction is $15,750.",
      },
    ],
  });
  kernel.llm.streamRequest = vi.fn().mockRejectedValue(new Error("Unexpected model request"));
  kernel.llm.jsonRequest = vi.fn().mockRejectedValue(new Error("Unexpected model request"));
  await connectCade(kernel);
  store = new FilingStore(kernel);
  await store.saveSettings({ ...DEFAULT_DESKTOP_SETTINGS, readHere: true });
});
afterEach(async () => {
  await store.saveSettings(DEFAULT_DESKTOP_SETTINGS);
});

it("loads the saved switch into both the reader and the Your Documents section", async () => {
  for (const readHere of [true, false]) {
    if (!readHere) await store.saveSettings(DEFAULT_DESKTOP_SETTINGS);
    followReadHere(!readHere);
    const settings = await store.loadSettings();
    expect(isReadHere()).toBe(readHere);
    const html = renderToStaticMarkup(
      createElement(SettingsView, {
        kernel,
        corpusStatus: null,
        settings,
        onSaveSettings: async () => {},
        onLibrariesChanged: async () => {},
        onKeysChanged: () => {},
      }),
    );
    const section = html.split('id="settings-documents"')[1]?.split("</section>")[0];
    expect(section).toContain(READ_HERE);
    expect(section.includes('checked=""')).toBe(readHere);
  }
});

it("shows tokens in stored replies and tools before clipping, leaving the person's words alone", async () => {
  const filing = await store.createFiling(2025, "Synthetic");
  const scope = { userId: filing.ownerId, filingId: filing.id };
  // The token crosses the preview limit, but the displayed name fits.
  const token = await tokenFor(scope, "NAME", "Elm");
  expect(token).toBe("[NAME-1]");
  const show = await valueShower(scope);
  const render = (role: "assistant" | "tool" | "user", content: string) => {
    const [message] = displayedMessages([
      {
        id: "line",
        threadId: "thread",
        createdAt: "",
        role,
        content,
        toolName: "t",
        toolCallId: null,
        toolCallsJson: null,
      },
    ]);
    return renderToStaticMarkup(
      createElement(ChatMessage, { message, busy: false, show, onOpenDocument: () => {} }),
    );
  };
  expect(render("assistant", token)).toContain("Elm");
  expect(render("tool", "x".repeat(133) + token)).toContain("Elm");
  expect(render("user", token)).toContain(token);
});

it("stops the shared filed-return reader and its window evaluation before opening a PDF", async () => {
  const explanation = "Reading last year's return is off";
  await expect(readReturnPdf({ kernel, model, filename, bytes: pdfBytes })).rejects.toThrow(
    explanation,
  );
  // An evaluation can start in a fresh page before the settings panel has loaded.
  followReadHere(false);
  const load = vi
    .spyOn(
      EVALS.find((one) => one.id === "prior-year")!,
      "load",
    )
    .mockResolvedValue([]);
  try {
    const run = await startRun({ kernel, model, evalId: "prior-year", scope: "short" });
    expect(run).toMatchObject({ status: "failed", error: expect.stringContaining(explanation) });
    // A change made in the open app wins over an older preference still on disk.
    await store.saveSettings(DEFAULT_DESKTOP_SETTINGS);
    followReadHere(true);
    const again = await startRun({ kernel, model, evalId: "prior-year", scope: "short" });
    expect(again.error).toContain(explanation);
    expect(load).not.toHaveBeenCalled();
  } finally {
    load.mockRestore();
  }
  expect(kernel.llm.jsonRequest).not.toHaveBeenCalled();
  expect(kernel.llm.streamRequest).not.toHaveBeenCalled();
});
it.each([
  ["The Documents page", analyzeDocument],
  ["Analyze a Return", analyzeAsFiledReturn],
] as const)("explains why %s is off", async (name, analyze) => {
  const shelf = new DocumentShelf(kernel);
  const { document } = await shelf.addFile({ profile: "you", filename, bytes: pdfBytes });
  await analyze({ kernel, model, shelf, document });
  const [failed] = await shelf.listDocuments("you");
  expect(failed).toMatchObject({
    status: "failed",
    error: expect.stringContaining(name + " is off"),
  });
  expect(kernel.llm.streamRequest).not.toHaveBeenCalled();
  expect(kernel.llm.jsonRequest).not.toHaveBeenCalled();
});
it("displays the current return's words without changing stored plan text", () => {
  const raw = [
    { id: "1", title: "Review [NAME-1]", status: "doing" as const, note: "Verify [SSN-1]" },
  ];
  const display = (name: string) =>
    displayPlan(raw, (text) => text.replace("[NAME-1]", name).replace("[SSN-1]", "…0091"));
  expect(display("Willow")[0]).toMatchObject({ title: "Review Willow", note: "Verify …0091" });
  expect(display("Elm")[0].title).toBe("Review Elm");
  expect(raw[0]).toMatchObject({ title: "Review [NAME-1]", note: "Verify [SSN-1]" });
});

/*
 * Vite replaces process.env in a browser build. Exercise the actual setting and Cade's
 * check together in the emitted script. Only the unrelated display dependencies are stubs.
 */
it("keeps the saved switch and the file gate together in the production page", async () => {
  const result = await build({
    configFile: false,
    envFile: false,
    publicDir: false,
    logLevel: "silent",
    build: {
      write: false,
      rollupOptions: {
        input: "src/core/readHere.ts",
        preserveEntrySignatures: "strict",
        external: /@openreturn\/engine|\/idVault$|\/redact\/(kinds|tokens)$/,
        output: { format: "cjs" },
      },
    },
  });
  if (!("output" in result)) throw new Error("Expected one build of the settings page");
  const [script] = result.output;
  const page = {} as typeof import("../src/core/readHere");
  runInNewContext(script.code, { exports: page, require: () => ({}) });
  expect(page.isReadHere()).toBe(false);
  page.followReadHere(true);
  expect(page.isReadHere()).toBe(true);
  expect(() => page.stopIfReadHere("Reading")).toThrow(/Enter the figures by hand/);
  page.followReadHere(false);
  expect(page.isReadHere()).toBe(false);
  expect(() => page.stopIfReadHere("Reading")).not.toThrow();
});

it.each(["", "- "])(
  "keeps a token and amount before Markdown can read a link definition (%s)",
  (prefix) => {
    const show = (text: string) => text.replaceAll("[ORG-1]", "**Quillstone**");
    const html = renderToStaticMarkup(
      createElement(Markdown, {
        show,
        children: prefix + "[ORG-1]: $148,500.00\n\n`[ORG-1]` [detail](/info/[ORG-1])",
      }),
    );
    expect(html).toContain("**Quillstone**: $148,500.00");
    const literal = renderToStaticMarkup(
      createElement(Markdown, { children: prefix + "[ORG-1]: $148,500.00" }),
    );
    expect(literal).toContain("[ORG-1]: $148,500.00");
    expect(html).toContain(">**Quillstone**</code>");
    expect(html).not.toContain("<strong");
    expect(html).not.toMatch(/href="[^"]*Quillstone/);
  },
);

/* A scripted judge behind the desktop's real Ask and review workflows. */
function judges(turnOn = false) {
  const prompts: string[] = [];
  kernel.llm.jsonRequest = async (request) => {
    if (request.url.includes("/api/embed")) return { status: 404, body: "no embeddings" };
    const body = JSON.parse(request.body);
    prompts.push(body.messages[0].content);
    if (turnOn && prompts.length === 1)
      await store.saveSettings({ ...DEFAULT_DESKTOP_SETTINGS, readHere: true });
    const fields = body.output_config.format.schema.properties;
    const reply =
      "coverage" in fields
        ? {
            coverage: "covered",
            answer: "See [ORG-1] [1].",
            citations: [{ passage: 1, quote: "The standard deduction is $15,750." }],
            missingDocuments: [],
            gaps: [],
            statuteQueries: [],
            conflicts: [],
          }
        : "riskTier" in fields
          ? {
              riskTier: "low",
              rationale: "Agrees.",
              consequenceNotes: "Small.",
              dissentingConsiderations: [],
            }
          : { queries: ["standard deduction"], namedDocuments: [] };
    return {
      status: 200,
      body: JSON.stringify({
        stop_reason: "end_turn",
        content: [{ type: "text", text: JSON.stringify(reply) }],
      }),
    };
  };
  connectCanon(kernel, { provider: "anthropic", model: "scripted" });
  return prompts;
}

const question =
  "Can Haruki Tanizawa deduct a uniform that Quillstone requires? Is 4455667788 a problem?";
const ask = (threadId: string | null = null) =>
  askQuestion({
    threadId: threadId ?? crypto.randomUUID(),
    turnId: crypto.randomUUID(),
    first: !threadId,
    question: threadId ? "How much?" : question,
    jurisdictions: ["federal"],
    onStage: () => {},
  });

it("covers Ask and its history from every personal filing, excluding demo, eval and revoked owners", async () => {
  const own = async (type: "you" | "eval" | "demo" = "you") => {
    const filing = await store.createFiling(2025, "Synthetic", type);
    return { userId: filing.ownerId, filingId: filing.id };
  };
  const first = await own();
  const second = await own();
  const removed = await own();
  const foreign = await own();
  await kernel.db.execute("UPDATE users SET email = 'example@other.test' WHERE id = ?", [
    foreign.userId,
  ]);
  await tokenFor(first, "NAME", "Haruki");
  await tokenFor(first, "NAME", "Tanizawa");
  await tokenFor(first, "ORG", "Quillstone");
  await tokenFor(second, "ACCT", "4455667788");
  for (const scope of [await own("demo"), await own("eval"), removed, foreign])
    await tokenFor(scope, "ORG", "Example");
  await kernel.db.execute(
    "UPDATE filing_members SET revoked_at = '2025-01-02' WHERE filing_id = ?",
    [removed.filingId],
  );
  expect((await valuesOfUser("local")).map((entry) => entry.value).sort()).toEqual([
    "4455667788",
    "Haruki",
    "Quillstone",
    "Tanizawa",
  ]);
  expect(await valuesOfUser(first.userId)).toHaveLength(3);
  expect(await store.listFilings()).toHaveLength(4);
  const prompts = judges();
  const firstTurn = await ask();
  expect(firstTurn.turns[0].question).toBe(question);
  expect(firstTurn.turns[0]).toMatchObject({ status: "completed", answer: "See Quillstone [1]." });
  expect((await ask(firstTurn.id)).turns[1].status).toBe("completed");
  expect(prompts).toHaveLength(4);
  for (const prompt of prompts) {
    expect(prompt).not.toMatch(/Haruki|Tanizawa|Quillstone|4455667788/);
    expect(prompt).toContain("[ACCT-1]");
    expect(prompt).toContain("[ORG-1]");
  }
});

it.each(["Ask", "review"])(
  "stops an uncovered %s before the next judge after switching on",
  async (which) => {
    await store.saveSettings(DEFAULT_DESKTOP_SETTINGS);
    const prompts = judges(true);
    if (which === "Ask") {
      expect((await ask()).turns[0].status).toBe("failed");
    } else {
      const filing = await store.createFiling(2025, "Synthetic");
      const id = await store.recordDecision(filing.id, 2025, {
        decisionKey: "decisions.scope.must_file_federal",
        decision: true,
        rationale: question,
      });
      const run = await enqueueReview({ userId: filing.ownerId, filingId: filing.id }, id);
      expect(run.finalVerdict).toBe("review_failed");
    }
    expect(prompts).toHaveLength(1);
    expect(prompts[0]).toContain("Quillstone");
    // The interrupted run must not prevent a fresh question.
    expect((await ask()).turns[0].status).toBe("completed");
  },
);

it("checks Ask against the same vault values even when the matcher misses a number", async () => {
  const personal = await store.createFiling(2025, "Personal");
  await tokenFor({ userId: personal.ownerId, filingId: personal.id }, "ACCT", "4455667788");
  const prompts = judges();
  const missed = vi
    .spyOn(matcher, "maskIds")
    .mockImplementationOnce((texts) => ({ texts, restore: (text) => text }));
  try {
    const turn = (await ask()).turns[0];
    expect(prompts).toEqual([]);
    expect(turn.error).toMatch(/nothing was sent/i);
  } finally {
    missed.mockRestore();
  }
});

it("covers a free-form library query before the embedding model, only while local reading is on", async () => {
  const own = await store.createFiling(2025, "Personal");
  await tokenFor({ userId: own.ownerId, filingId: own.id }, "ACCT", "4455667788");
  const sent: string[] = [];
  kernel.llm.jsonRequest = async (request) => {
    sent.push(request.body);
    return { status: 200, body: JSON.stringify({ embeddings: [[1]] }) };
  };
  connectCanon(kernel, null);
  const { embedQuery, resolveEmbeddings } = await import("../../canon/src/refdocs/embeddings");
  const query = "Basis of 4455667788 for SSN 666-40-1327";
  await embedQuery(resolveEmbeddings(), query);
  followReadHere(false);
  await embedQuery(resolveEmbeddings(), query);
  expect(sent).toHaveLength(2);
  expect(sent[0]).not.toMatch(/4455667788|666-40-1327/);
  expect(sent[0]).toContain("[ACCT-1]");
  expect(sent[0]).toContain("[SSN-1]");
  expect(sent[1]).toContain(query);
});
