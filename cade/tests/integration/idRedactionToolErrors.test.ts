/*
 * REDACT_IDS on: a tool that fails in every way a tool can fail, each time
 * repeating the real numbers it was handed. A real agent with the redactor and
 * the tool wrapper runs it; the model is scripted and records its prompts. No
 * prompt, no log line and nothing streamed to the browser may hold a number,
 * and the model must still get the tool's own words. One account number has
 * five digits: nothing recognizes that in free text, only the call that
 * resolved its token knows it.
 */

import { Agent } from "@mastra/core/agent";
import { RequestContext } from "@mastra/core/request-context";
import { createTool } from "@mastra/core/tools";
import { Memory } from "@mastra/memory";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { z } from "zod";

const dir = mkdtempSync(path.join(tmpdir(), "openreturn-tool-errors-test-"));
process.env.APP_DB_PATH = path.join(dir, "app.db");
process.env.MASTRA_DB_PATH = path.join(dir, "mastra.db");
/* A hosted model name: the scripted model stands in for it. */
process.env.CADE_MODEL = "anthropic/claude-sonnet-4-6";
delete process.env.CADE_MODEL_URL;
process.env.REDACT_IDS = "1";

const { Mastra } = await import("@mastra/core");
const { IdRedactor } = await import("../../src/mastra/agents/idRedactor");
const { withIdTokensAll } = await import("../../src/mastra/redact/withIdTokens");
const { ConsoleLogger } = await import("../../src/mastra/server/consoleLogger");
const { createStorage } = await import("../../src/mastra/server/storage");
const { cadeRequestContextSchema } = await import("../../src/mastra/server/requestContext");
const filings = await import("../../src/mastra/db/filings");
const { mainThreadId } = await import("../../src/mastra/threads");

const userId = "owner-test";
const SSN = "666-12-3456";
const ACCOUNT = "4455667788";
const SHORT_ACCOUNT = "44556";
const NUMBERS = [SSN, "666123456", ACCOUNT, SHORT_ACCOUNT];

const failing = createTool({
  id: "failing-tool",
  description: "Fails in the way asked for",
  requestContextSchema: cadeRequestContextSchema,
  inputSchema: z.object({ mode: z.string(), ssn: z.string(), accountNumber: z.string() }),
  outputSchema: z.object({ ok: z.boolean(), detail: z.string().optional() }),
  execute: async ({ mode, ssn, accountNumber }) => {
    const both = `${ssn} with account ${accountNumber}`;
    if (mode === "throws") throw new Error(`cannot use ${both}; ask the taxpayer`);
    if (mode === "throws-with-cause")
      throw new Error("failed; try again", { cause: new Error(`inner ${both}`) });
    if (mode === "returns-an-error") return { error: true, message: `rejected ${both}` } as never;
    if (mode === "returns-a-wrong-shape")
      return { ok: "no", echoed: { ssn, n: accountNumber } } as never;
    if (mode === "repeats-them") return { ok: true, detail: `we used ${both}` };
    return { ok: true, detail: `id ${ssn.replace(/-/g, "")} acct ${accountNumber}` };
  },
});

type Prompt = Array<{ role: string; content: unknown }>;
interface CallOptions {
  prompt: Prompt;
  tools?: Array<{ name: string }>;
}
const prompts: string[] = [];
const usage = { inputTokens: 10, outputTokens: 5, totalTokens: 15 };

/* Calls the tool once with the tokens the first message was shown as, then says "done". */
function respond({ prompt, tools }: CallOptions) {
  const lastUser = prompt.map((message) => message.role).lastIndexOf("user");
  const said = JSON.stringify(prompt[lastUser].content);
  const called = prompt.slice(lastUser).some((message) => message.role === "tool");
  const mode = said.match(/mode=([a-z-]+)/)?.[1];
  if (!mode || called) return { type: "text" as const, text: "done" };
  const accountNumber = said.includes("short") ? "[ACCT-2]" : "[ACCT-1]";
  return {
    type: "tool-call" as const,
    toolCallId: crypto.randomUUID(),
    toolName: tools!.find((tool) => /failing/i.test(tool.name))!.name,
    input: JSON.stringify({ mode, ssn: "[SSN-1]", accountNumber }),
  };
}

const scriptedModel = {
  specificationVersion: "v2" as const,
  provider: "scripted",
  modelId: "scripted",
  supportedUrls: {},
  async doGenerate(options: CallOptions) {
    prompts.push(JSON.stringify(options.prompt));
    const content = respond(options);
    const finishReason = content.type === "text" ? "stop" : "tool-calls";
    return { content: [content], finishReason, usage, warnings: [] };
  },
  async doStream(options: CallOptions) {
    prompts.push(JSON.stringify(options.prompt));
    const content = respond(options);
    return {
      stream: new ReadableStream({
        start(controller) {
          controller.enqueue({ type: "stream-start", warnings: [] });
          if (content.type === "text") {
            controller.enqueue({ type: "text-start", id: "t" });
            controller.enqueue({ type: "text-delta", id: "t", delta: content.text });
            controller.enqueue({ type: "text-end", id: "t" });
          } else controller.enqueue(content);
          const finishReason = content.type === "text" ? "stop" : "tool-calls";
          controller.enqueue({ type: "finish", finishReason, usage });
          controller.close();
        },
      }),
    };
  },
};

const agent = new Agent({
  id: "tool-errors",
  name: "Tool errors",
  instructions: "Call the tool.",
  model: scriptedModel as never,
  requestContextSchema: cadeRequestContextSchema,
  inputProcessors: [new IdRedactor()],
  tools: withIdTokensAll({ failing }),
  memory: new Memory(),
});

const logs: string[] = [];
const streamed: string[] = [];

async function turn(text: string) {
  const result = await agent.stream(text, {
    memory: { thread: mainThreadId(userId, 2025), resource: userId },
    requestContext: new RequestContext([
      ["userId", userId],
      ["userEmail", "owner@example.test"],
    ]) as never,
  });
  for await (const chunk of result.fullStream) streamed.push(JSON.stringify(chunk));
}

/* What the model was shown for the last tool call. */
function lastToolResult(): string {
  const prompt = JSON.parse(prompts.at(-1)!) as Prompt;
  return JSON.stringify(prompt.filter((message) => message.role === "tool").at(-1)?.content);
}

beforeAll(async () => {
  for (const level of ["log", "warn", "error", "debug", "info"] as const) {
    vi.spyOn(console, level).mockImplementation((...args: unknown[]) => {
      const shown = (arg: unknown) =>
        arg instanceof Error ? `${arg.stack} ${JSON.stringify(arg)}` : JSON.stringify(arg);
      logs.push(args.map(shown).join(" "));
    });
  }
  new Mastra({
    agents: { agent },
    storage: await createStorage(),
    logger: new ConsoleLogger({ name: "tool-errors", level: "debug" }),
  });
  await filings.createOwnerFiling({ userId, filingId: crypto.randomUUID(), taxYear: 2025 });
  await turn(
    `My SSN is ${SSN}. Checking account ${ACCOUNT}. My other account number is ${SHORT_ACCOUNT}.`,
  );
});
afterAll(() => {
  vi.restoreAllMocks();
  delete process.env.REDACT_IDS;
});

describe("a tool that repeats the numbers it was handed", () => {
  it("is called with the tokens the taxpayer's message was shown as", () => {
    expect(prompts[0]).toContain(
      "My SSN is [SSN-1]. Checking account [ACCT-1]. My other account number is [ACCT-2].",
    );
  });

  it.each([
    ["throws", "cannot use [SSN-1] with account [ACCT-1]; ask the taxpayer"],
    ["throws short", "cannot use [SSN-1] with account [ACCT-2]; ask the taxpayer"],
    ["throws-with-cause", "failed; try again"],
    ["throws-with-cause short", "failed; try again"],
    ["returns-an-error", "rejected [SSN-1] with account [ACCT-1]"],
    ["returns-an-error short", "rejected [SSN-1] with account [ACCT-2]"],
    ["returns-a-wrong-shape", "[ACCT-1]"],
    ["returns-a-wrong-shape short", "[ACCT-2]"],
    ["repeats-them", "we used [SSN-1] with account [ACCT-1]"],
    ["repeats-them short", "we used [SSN-1] with account [ACCT-2]"],
    ["repeats-them-compactly", "acct [ACCT-1]"],
    ["repeats-them-compactly short", "acct [ACCT-2]"],
  ])("%s: the model gets the tool's words with tokens", async (mode, shown) => {
    await turn(`go mode=${mode}`);
    expect(lastToolResult()).toContain(shown);
    const held = (texts: string[]) =>
      NUMBERS.filter((number) => texts.some((text) => text.includes(number)));
    expect({ prompts: held(prompts), logs: held(logs), streamed: held(streamed) }).toEqual({
      prompts: [],
      logs: [],
      streamed: [],
    });
  });
});
