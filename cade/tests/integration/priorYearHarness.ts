/*
 * Last year's return, from the route to the facts, with REDACT_IDS on: the real
 * route, workflow, reader, vault and databases, and a stand-in for the model's
 * server behind `fetch`. So a test sees the exact bytes that would have left.
 * app.db, mastra.db and the document store are throwaway. Import this before
 * anything from src: it points them at the files.
 */

import { PDFDocument, StandardFonts } from "@cantoo/pdf-lib";
import { MASTRA_RESOURCE_ID_KEY, RequestContext } from "@mastra/core/request-context";
import { createCanvas } from "@napi-rs/canvas";
import { Hono } from "hono";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { inspect } from "node:util";
import { vi } from "vitest";

const dir = mkdtempSync(path.join(tmpdir(), "openreturn-prior-year-"));
process.env.APP_DB_PATH = path.join(dir, "app.db");
process.env.MASTRA_DB_PATH = path.join(dir, "mastra.db");
process.env.DOCUMENTS_PATH = path.join(dir, "documents");
process.env.REDACT_IDS = "1";
process.env.CADE_MODEL = "anthropic/claude-sonnet-4-6";
process.env.ANTHROPIC_API_KEY = "test";
delete process.env.CADE_MODEL_URL;

const { Mastra } = await import("@mastra/core");
const { ConsoleLogger } = await import("../../src/mastra/server/consoleLogger");
const { createStorage } = await import("../../src/mastra/server/storage");
const { startPriorYearIngestRoute } = await import("../../src/mastra/server/routes/priorYear");
const { ingestPriorReturnWorkflow } = await import("../../src/mastra/workflows/ingestPriorReturn");
const filings = await import("../../src/mastra/db/filings");
const runs = await import("../../src/mastra/db/priorYearIngestRuns");
const { createDocument } = await import("../../src/mastra/db/userDocuments");
const { listFacts } = await import("../../src/mastra/db/taxFacts");

new Mastra({
  workflows: { ingestPriorReturn: ingestPriorReturnWorkflow },
  storage: await createStorage(),
  /* As in src/mastra/index.ts. */
  logger: new ConsoleLogger({ name: "openreturn", level: "info" }),
});

/* A page as lines of print, or a picture of one line. */
export type Drawn = string[] | { picture: string };

export async function pdfOf(pages: Drawn[]): Promise<PDFDocument> {
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  for (const drawn of pages) {
    const page = pdf.addPage([612, 792]);
    if (Array.isArray(drawn)) {
      drawn.forEach((line, index) =>
        page.drawText(line, { x: 40, y: 740 - 18 * index, size: 10, font }),
      );
      continue;
    }
    const canvas = createCanvas(612, 200);
    canvas.getContext("2d").fillText(drawn.picture, 10, 50);
    const png = await pdf.embedPng(canvas.toBuffer("image/png"));
    page.drawImage(png, { x: 0, y: 0, width: 612, height: 792 });
  }
  return pdf;
}

/* One request to the model, as it left. */
export interface Asked {
  body: string;
  /* What the taxpayer's side of it says, one text for each part. */
  texts: string[];
  /* The numbers over its pages. */
  pages: number[];
  step: "triage" | "extract";
}

/* Every line written to the console in the test, whatever wrote it. */
export const printed: string[] = [];

type Answer = (asked: Asked) => unknown;
/* Every request of the test, oldest first. */
export const asked: Asked[] = [];
let answer: Answer = () => ({});
/* What the model answers: an object, or a Response for a server that fails. */
export const setAnswer = (next: Answer) => {
  answer = next;
  asked.length = 0;
  printed.length = 0;
};

const nativeFetch = globalThis.fetch;
vi.spyOn(globalThis, "fetch").mockImplementation(async (url, init) => {
  /* The AI SDK reads a data URL with fetch: no request. */
  if (String(url).startsWith("data:")) return nativeFetch(url, init);
  if (String(url) !== "https://api.anthropic.com/v1/messages") throw new Error("unexpected host");
  const body = String(init?.body);
  const { messages } = JSON.parse(body) as {
    messages: Array<{ content: Array<{ type: string; text?: string }> }>;
  };
  const texts = messages.flatMap(({ content }) => content.map((part) => part.text ?? part.type));
  const heads = texts.flatMap((text) => /^--- Original Page (\d+) ---/.exec(text)?.[1] ?? []);
  const step = texts[0].startsWith("Classify") ? "triage" : "extract";
  const request: Asked = { body, texts, pages: heads.map(Number), step };
  asked.push(request);
  const said = answer(request);
  if (said instanceof Response) return said;
  return Response.json({
    id: "message",
    type: "message",
    role: "assistant",
    model: "scripted",
    content: [{ type: "text", text: JSON.stringify(said) }],
    stop_reason: "end_turn",
    usage: { input_tokens: 10, output_tokens: 5 },
  });
});

for (const method of ["log", "info", "warn", "error", "debug"] as const) {
  vi.spyOn(console, method).mockImplementation((...args: unknown[]) => {
    printed.push(args.map((arg) => inspect(arg, { depth: 9 })).join(" "));
  });
}

/* A new taxpayer, their return uploaded and imported through the route, to the end of the run. */
export async function importReturn(
  pages: Drawn[] | Uint8Array,
  before?: (scope: { userId: string; filingId: string }) => Promise<unknown>,
) {
  const userId = `owner-${crypto.randomUUID().slice(0, 8)}`;
  const scope = { userId, filingId: crypto.randomUUID() };
  await filings.createOwnerFiling({ ...scope, taxYear: 2025 });
  await before?.(scope);
  const bytes = pages instanceof Uint8Array ? pages : await (await pdfOf(pages)).save();
  const { id: documentId } = await createDocument({
    ...scope,
    category: "uploads",
    filename: "return-2024.pdf",
    storageSlug: "return-2024",
    extension: "pdf",
    bytes,
    mimeType: "application/pdf",
  });
  const app = new Hono();
  const route = startPriorYearIngestRoute as unknown as {
    path: string;
    handler: (ctx: never) => Response;
  };
  app.post(route.path, (ctx) => {
    const requestContext = new RequestContext([[MASTRA_RESOURCE_ID_KEY, userId]]);
    ctx.set("requestContext" as never, requestContext as never);
    return route.handler(ctx as never);
  });
  const response = await app.request(route.path, {
    method: "POST",
    body: JSON.stringify({ documentId }),
  });
  if (response.status !== 202) throw new Error(`the route answered ${response.status}`);
  const run = await vi.waitFor(
    async () => {
      const [latest] = await runs.listPriorYearRuns(scope);
      if (latest.status === "running") throw new Error("still running");
      return latest;
    },
    { timeout: 15_000, interval: 50 },
  );
  const facts = new Map((await listFacts(scope)).map((fact) => [fact.key, fact.value]));
  return { scope, run, facts };
}

/* Everything in a database as text, to look for what must not be there. */
export async function everythingIn(file: "app" | "mastra", except: string[] = []): Promise<string> {
  const { createClient } = await import("@libsql/client");
  const db = createClient({ url: `file:${path.join(dir, `${file}.db`)}` });
  const { rows } = await db.execute("SELECT name FROM sqlite_master WHERE type = 'table'");
  const texts: string[] = [];
  for (const name of rows.map((row) => String(row.name))) {
    if (except.includes(name)) continue;
    for (const row of (await db.execute(`SELECT * FROM "${name}"`)).rows) {
      const cells = Object.values(row).map((cell) =>
        cell instanceof ArrayBuffer ? Buffer.from(cell).toString("latin1") : String(cell),
      );
      texts.push(`${name}: ${cells.join(" | ")}`);
    }
  }
  return texts.join("\n");
}
