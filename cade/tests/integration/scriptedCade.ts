/*
 * Cade's real agent, processors, tools and databases, with a scripted model in
 * place of the hosted one. A test sets the script for a turn and reads what the
 * tools stored. app.db and mastra.db are throwaway files; no model is called.
 * Import this before anything from src: it points the databases at the files.
 */

import { RequestContext } from "@mastra/core/request-context";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const dir = mkdtempSync(path.join(tmpdir(), "openreturn-scripted-cade-"));
process.env.APP_DB_PATH = path.join(dir, "app.db");
process.env.MASTRA_DB_PATH = path.join(dir, "mastra.db");
process.env.DECISION_REVIEW = "off";
/* A hosted model name: the scripted model replaces it before any call. */
process.env.CADE_MODEL = "anthropic/claude-sonnet-4-6";
delete process.env.CADE_MODEL_URL;

const { Mastra } = await import("@mastra/core");
const { cade } = await import("../../src/mastra/agents/cade");
const { createStorage } = await import("../../src/mastra/server/storage");
const filings = await import("../../src/mastra/db/filings");
const { mainThreadId } = await import("../../src/mastra/threads");

type Prompt = Array<{ role: string; content: unknown }>;
interface CallOptions {
  prompt: Prompt;
  tools?: Array<{ name: string }>;
}
type Content =
  | { type: "text"; text: string }
  | { type: "tool-call"; toolCallId: string; toolName: string; input: string };

/* What the model knows when it answers: one step of a turn. */
export interface Step {
  /* The system messages: Cade's instructions, his memory and what the app adds. */
  system: string;
  /* The last user message as the model was shown it. */
  said: string;
  /* Tool results since that message: 0 on the first call of the turn. */
  step: number;
  /* The last tool result as the model was shown it, as JSON text. */
  lastResult: string;
  reply(text: string): Content;
  /* A call of the tool with this id, under the name the model sees it by. */
  call(toolId: string, input: unknown): Content;
}

let script: (step: Step) => Content = ({ reply }) => reply("ok");
export const setScript = (next: (step: Step) => Content) => {
  script = next;
};

const textOf = (message: Prompt[number]) =>
  typeof message.content === "string"
    ? message.content
    : (message.content as Array<{ type: string; text?: string }>)
        .filter((part) => part.type === "text")
        .map((part) => part.text)
        .join(" ");

function respond({ prompt, tools }: CallOptions): Content {
  const lastUser = prompt.map((message) => message.role).lastIndexOf("user");
  const results = prompt.slice(lastUser).filter((message) => message.role === "tool");
  const system = prompt.filter((message) => message.role === "system");
  return script({
    system: system.map(textOf).join("\n"),
    said: textOf(prompt[lastUser]),
    step: results.length,
    lastResult: results.length ? JSON.stringify(results.at(-1)!.content) : "",
    reply: (text) => ({ type: "text", text }),
    call: (toolId, input) => {
      const camel = toolId.replace(/-([a-z])/g, (_, char: string) => char.toUpperCase());
      const name = tools?.find(
        (tool) => tool.name === toolId || tool.name.toLowerCase() === camel.toLowerCase(),
      )?.name;
      if (!name) throw new Error(`scripted model: no tool ${toolId} in this step`);
      return {
        type: "tool-call",
        toolCallId: crypto.randomUUID(),
        toolName: name,
        input: JSON.stringify(input),
      };
    },
  });
}

const usage = { inputTokens: 10, outputTokens: 5, totalTokens: 15 };
const finishOf = (content: Content) => (content.type === "text" ? "stop" : "tool-calls");

const scriptedModel = {
  specificationVersion: "v2" as const,
  provider: "scripted",
  modelId: "scripted",
  supportedUrls: {},
  async doGenerate(options: CallOptions) {
    const content = respond(options);
    return { content: [content], finishReason: finishOf(content), usage, warnings: [] };
  },
  async doStream(options: CallOptions) {
    const content = respond(options);
    return {
      stream: new ReadableStream({
        start(controller) {
          controller.enqueue({ type: "stream-start", warnings: [] });
          if (content.type === "text") {
            controller.enqueue({ type: "text-start", id: "t" });
            controller.enqueue({ type: "text-delta", id: "t", delta: content.text });
            controller.enqueue({ type: "text-end", id: "t" });
          } else {
            controller.enqueue(content);
          }
          controller.enqueue({ type: "finish", finishReason: finishOf(content), usage });
          controller.close();
        },
      }),
    };
  },
};

new Mastra({ agents: { cade }, storage: await createStorage(), logger: false });
cade.__updateModel({ model: scriptedModel as never });

/*
 * A new owner with a filing. `turn` sends one user message; `thread` is the
 * conversation id (the web app's by default), or null for a run with no memory.
 */
export async function newTaxpayer(taxYear = 2025) {
  const userId = `owner-${crypto.randomUUID().slice(0, 8)}`;
  const scope = { userId, filingId: crypto.randomUUID() };
  await filings.createOwnerFiling({ ...scope, taxYear });
  const turn = async (text: string, thread: string | null = mainThreadId(userId, taxYear)) => {
    const result = await cade.stream(text, {
      ...(thread ? { memory: { thread, resource: userId } } : {}),
      requestContext: new RequestContext([
        ["userId", userId],
        ["userEmail", `${userId}@example.com`],
      ]) as never,
    });
    return result.text;
  };
  return { userId, scope, turn };
}
