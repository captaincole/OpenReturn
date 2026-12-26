/*
 * One document goes to Cade in a new return, through the app's own turn loop, tools and model
 * client, as when a person attaches it. The return is hidden, and it is gone after the reading.
 * The eval's prompt is short, so the score is about reading; the skills and the ingest tools
 * are Cade's own.
 */
import { ingestingDocuments } from "../../../cade/src/mastra/agents/cade.instructions";
import { runAgentTurn } from "../../src/core/agent";
import { readingRegistry } from "../../src/core/cade";
import { FilingStore, type FilingRecord } from "../../src/core/filingStore";
import type { ModelConfig } from "../../src/core/llm";
import { ThreadMemoryStore } from "../../src/core/memory";
import { listTurns } from "../../src/core/trace";
import type { DesktopKernel } from "../../src/kernel/types";
import type { Reading } from "./reading";

const INSTRUCTIONS = `You ingest tax documents. The user uploads one document. Read it and call the matching ingest tools with every value on it.

${ingestingDocuments}

Use plain numbers for dollar amounts (79000.00, not "$79,000.00"). Do not ask the user questions and do not record other facts. After the ingest calls, reply with one short sentence.`;

/* The skill, the tool load, then one call per form and per 20 trades of a consolidated 1099. */
const MAX_STEPS = 10;

export async function readDocument(args: {
  kernel: DesktopKernel;
  model: ModelConfig;
  filename: string;
  bytes: Uint8Array;
}): Promise<Reading> {
  const store = new FilingStore(args.kernel);
  const filing = await store.createFiling(2025, "Eval", "eval");
  try {
    return await readInto(filing, args, store);
  } finally {
    await store.deleteFiling(filing.id);
  }
}

async function readInto(
  filing: FilingRecord,
  { kernel, model, filename, bytes }: Parameters<typeof readDocument>[0],
  store: FilingStore,
): Promise<Reading> {
  const memory = new ThreadMemoryStore(kernel.db);
  const document = await store.saveUserDocument({
    filingId: filing.id,
    category: "uploads",
    filename,
    mimeType: "application/pdf",
    bytes,
  });
  const started = Date.now();
  let error: string | undefined;
  let replyText = "";
  try {
    const turn = await runAgentTurn({
      kernel,
      memory,
      registry: readingRegistry(),
      model,
      systemPrompt: INSTRUCTIONS,
      threadId: `${filing.id}::return`,
      conversation: "return",
      ctx: { userId: filing.ownerId, filingId: filing.id, taxYear: filing.taxYear },
      userText: "Here is one of my tax documents.",
      attachment: { documentId: document.id, filename: document.filename },
      maxSteps: MAX_STEPS,
    });
    replyText = turn.finalText;
  } catch (err) {
    error = (err instanceof Error ? err.message : String(err)).slice(0, 300);
  }
  const latencyMs = Date.now() - started;
  const work = await workIn(kernel, filing);
  return { facts: await store.listFacts(filing.id), ...work, latencyMs, replyText, error };
}

/* What the trace of the reading says: the readers Cade called, and the tokens. */
async function workIn(kernel: DesktopKernel, filing: FilingRecord) {
  const [turn] = await listTurns(kernel.db, filing.id);
  const steps = turn?.steps ?? [];
  const tokens = (side: "input" | "output") =>
    steps.reduce((sum, step) => sum + (step.tokens?.[side] ?? 0), 0);
  return {
    toolCalls: steps
      .filter((step) => step.kind === "tool" && step.name.startsWith("ingest"))
      .map((step) => step.name),
    inputTokens: tokens("input"),
    outputTokens: tokens("output"),
  };
}
