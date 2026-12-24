import { RequestContext } from "@mastra/core/request-context";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import type { CadeRequestContext } from "../../src/mastra/server/requestContext";

/*
 * The attachment tests run Cade's two real agents with their processors, tools
 * and memory over temp databases. The model is scripted: it records every
 * prompt it is sent, so a test can say exactly what a provider would have
 * received. REDACT_IDS is on; a test turns it off for one case with vi.stubEnv.
 */

const dir = mkdtempSync(path.join(tmpdir(), "openreturn-attachments-test-"));
process.env.APP_DB_PATH = path.join(dir, "app.db");
process.env.MASTRA_DB_PATH = path.join(dir, "mastra.db");
process.env.DECISION_REVIEW = "off";
/* A hosted model that reads PDFs itself: the scripted model replaces it before any call. */
process.env.CADE_MODEL = "anthropic/claude-sonnet-4-6";
delete process.env.CADE_MODEL_URL;
process.env.REDACT_IDS = "1";

const { Mastra } = await import("@mastra/core");
const { cade } = await import("../../src/mastra/agents/cade");
const { cadeDeductions } = await import("../../src/mastra/agents/cadeDeductions");
const { createStorage } = await import("../../src/mastra/server/storage");
const filings = await import("../../src/mastra/db/filings");
const threads = await import("../../src/mastra/threads");

export const userId = "owner-test";
export const scope = { userId, filingId: crypto.randomUUID() };

export const conversations = {
  return: { agent: cade, thread: threads.mainThreadId(userId, 2025) },
  deductions: { agent: cadeDeductions, thread: threads.deductionsThreadId(userId, 2025) },
};
export type ConversationName = keyof typeof conversations;

export type Prompt = Array<{ role: string; content: unknown }>;
type CallOptions = { prompt: Prompt; tools?: Array<{ name: string }> };
type Content =
  | { type: "text"; text: string }
  | { type: "tool-call"; toolCallId: string; toolName: string; input: string };

/* Every prompt the model was sent, as JSON, oldest first. */
export const prompts: string[] = [];

export const reply = (text: string): Content => ({ type: "text", text });

/* Call one tool once after the user's message, then answer: a turn of two model calls. */
export const callThenReply =
  (tool: RegExp, input: unknown) =>
  ({ prompt, tools }: CallOptions): Content => {
    const lastUser = prompt.map((message) => message.role).lastIndexOf("user");
    const toolRan = prompt.slice(lastUser).some((message) => message.role === "tool");
    const toolName = tools?.find((each) => tool.test(each.name))?.name;
    if (toolRan || !toolName) return reply("Done.");
    return {
      type: "tool-call",
      toolCallId: crypto.randomUUID(),
      toolName,
      input: JSON.stringify(input),
    };
  };

let script: (options: CallOptions) => Content = () => reply("Understood.");
export const setScript = (next: typeof script) => {
  script = next;
};

const usage = { inputTokens: 10, outputTokens: 5, totalTokens: 15 };
const finishOf = (content: Content) => (content.type === "text" ? "stop" : "tool-calls");

const scriptedModel = {
  specificationVersion: "v2" as const,
  provider: "scripted",
  modelId: "scripted-recorder",
  supportedUrls: {},
  async doGenerate(options: CallOptions) {
    prompts.push(JSON.stringify(options.prompt));
    const content = script(options);
    return { content: [content], finishReason: finishOf(content), usage, warnings: [] };
  },
  async doStream(options: CallOptions) {
    prompts.push(JSON.stringify(options.prompt));
    const content = script(options);
    const stream = new ReadableStream({
      start(controller) {
        controller.enqueue({ type: "stream-start", warnings: [] });
        if (content.type === "text") {
          controller.enqueue({ type: "text-start", id: "t" });
          controller.enqueue({ type: "text-delta", id: "t", delta: content.text });
          controller.enqueue({ type: "text-end", id: "t" });
        } else controller.enqueue(content);
        controller.enqueue({ type: "finish", finishReason: finishOf(content), usage });
        controller.close();
      },
    });
    return { stream };
  },
};

new Mastra({ agents: { cade, cadeDeductions }, storage: await createStorage(), logger: false });
cade.__updateModel({ model: scriptedModel as never });
cadeDeductions.__updateModel({ model: scriptedModel as never });
await filings.createOwnerFiling({ ...scope, taxYear: 2025 });

const requestContext = () =>
  new RequestContext<CadeRequestContext>([
    ["userId", userId],
    ["userEmail", "alex@example.com"],
  ]);

export interface Turn {
  /* The prompts of this turn only, one for each model call. */
  sent: string[];
  /* Whether a processor stopped the turn. */
  tripwire: boolean;
}

/* One turn, as the web app sends it (stream) or as a script would (generate). */
export async function send(
  conversation: ConversationName,
  messages: unknown,
  options: { mode?: "stream" | "generate"; context?: unknown } = {},
): Promise<Turn> {
  const { agent, thread } = conversations[conversation];
  const before = prompts.length;
  const call = {
    memory: { thread, resource: userId },
    requestContext: requestContext(),
    ...(options.context ? { context: options.context } : {}),
  } as never;
  let tripwire = false;
  if (options.mode === "generate") {
    const result = await agent.generate(messages as never, call);
    tripwire = Boolean((result as { tripwire?: unknown }).tripwire);
  } else {
    const result = await agent.stream(messages as never, call);
    for await (const chunk of result.fullStream) tripwire ||= chunk.type === "tripwire";
  }
  return { sent: prompts.slice(before), tripwire };
}

/* Put messages in a thread as an earlier turn left them, without running a turn. */
export async function seed(
  conversation: ConversationName,
  messages: Array<{ role: "user" | "assistant"; content: Record<string, unknown> }>,
): Promise<void> {
  const { agent, thread } = conversations[conversation];
  const memory = await agent.getMemory();
  if (!memory) throw new Error("the agent has no memory");
  if (!(await memory.getThreadById({ threadId: thread }))) {
    await memory.createThread({ threadId: thread, resourceId: userId, saveThread: true });
  }
  /* Just now and in order, so they are the newest messages of the thread. */
  const start = Date.now() - messages.length;
  await memory.saveMessages({
    messages: messages.map((message, index) => ({
      id: crypto.randomUUID(),
      createdAt: new Date(start + index),
      threadId: thread,
      resourceId: userId,
      role: message.role,
      content: { format: 2, ...message.content },
    })) as never,
  });
}

/* The content of every stored message, as JSON rows. */
export async function storedMessages(): Promise<string[]> {
  const { createClient } = await import("@libsql/client");
  const db = createClient({ url: `file:${process.env.MASTRA_DB_PATH}` });
  const rows = (await db.execute("SELECT content FROM mastra_messages ORDER BY createdAt")).rows;
  return rows.map((row) => String(row.content));
}

/* The types of the parts in a prompt that are neither text nor part of a tool call. */
export const fileParts = (prompt: string): string[] =>
  (JSON.parse(prompt) as Prompt).flatMap((message) =>
    Array.isArray(message.content)
      ? (message.content as Array<{ type: string }>)
          .map((part) => part.type)
          .filter((type) => !["text", "reasoning", "tool-call", "tool-result"].includes(type))
      : [],
  );

/* What the model was shown of the conversation, without the system text. */
export const conversationOf = (prompt: string): Prompt =>
  (JSON.parse(prompt) as Prompt).filter((message) => message.role !== "system");

export const base64 = (text: string) => Buffer.from(text).toString("base64");
