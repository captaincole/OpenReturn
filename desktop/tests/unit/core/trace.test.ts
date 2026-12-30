/*
 * The trace of a turn, over a real SQLite database and a scripted model: each model call and
 * tool call in order, with its tokens and its error, gone with the return.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { runAgentTurn } from "../../../src/core/agent";
import { logError } from "../../../src/core/appLog";
import { connectCade } from "../../../src/core/cade";
import { FilingStore, type FilingRecord } from "../../../src/core/filingStore";
import { settleInterruptedRuns } from "../../../src/core/interruptedRuns";
import { ThreadMemoryStore } from "../../../src/core/memory";
import { ToolAndSkillRegistry } from "../../../src/core/tools";
import { listTurns, tracedTransport, TurnTrace } from "../../../src/core/trace";
import type { DesktopKernel } from "../../../src/kernel/types";
import { createSqliteKernel } from "../support/sqliteKernel";

const event = (data: unknown) => `data: ${JSON.stringify(data)}\n\n`;
const usage = (input: number, output: number, events: string[]) => [
  event({
    type: "message_start",
    message: { usage: { input_tokens: input, cache_read_input_tokens: 5 } },
  }),
  ...events,
  event({
    type: "message_delta",
    delta: { stop_reason: "end_turn" },
    usage: { output_tokens: output },
  }),
];
const says = (text: string) =>
  event({ type: "content_block_delta", index: 0, delta: { type: "text_delta", text } });
const asksFor = (name: string, input: unknown) =>
  [
    { type: "content_block_start", index: 0, content_block: { type: "tool_use", id: "t1", name } },
    {
      type: "content_block_delta",
      index: 0,
      delta: { type: "input_json_delta", partial_json: JSON.stringify(input) },
    },
    { type: "content_block_stop", index: 0 },
  ].map(event);

let kernel: DesktopKernel;
let filing: FilingRecord;
let answers: (string[] | Error)[];

beforeEach(async () => {
  answers = [];
  kernel = await createSqliteKernel({
    onStreamRequest: async (_request, emit) => {
      const next = answers.shift() ?? new Error("no answer in the script");
      if (next instanceof Error) emit({ type: "error", message: next.message });
      else for (const chunk of next) emit({ type: "data", chunk });
    },
    onJsonRequest: async () => ({
      status: 200,
      body: JSON.stringify({ usage: { input_tokens: 7, output_tokens: 3 }, secret: "$79,000" }),
    }),
  });
  await connectCade(kernel);
  filing = await new FilingStore(kernel).createFiling(2025, "Test return");
});

function addingRegistry(): ToolAndSkillRegistry {
  const registry = new ToolAndSkillRegistry();
  registry.registerTool({
    name: "add",
    description: "Adds",
    inputSchema: z.object({ left: z.number(), right: z.number() }),
    execute: async (input) => {
      const { left, right } = input as { left: number; right: number };
      if (right === 0) throw new Error("nothing to add");
      return { sum: left + right };
    },
  });
  return registry;
}

function say(userText: string, maxSteps?: number, registry = addingRegistry()) {
  return runAgentTurn({
    kernel,
    memory: new ThreadMemoryStore(kernel.db),
    registry,
    model: { provider: "anthropic", model: "test-model" },
    systemPrompt: "Test",
    threadId: `${filing.id}::return`,
    conversation: "return",
    ctx: { userId: filing.ownerId, filingId: filing.id, taxYear: 2025 },
    userText,
    maxSteps,
  });
}

describe("the trace of a turn", () => {
  it("has each model call and tool call, in order, with its tokens", async () => {
    answers = [
      usage(100, 10, asksFor("add", { left: 1, right: 2 })),
      usage(120, 4, [says("Three.")]),
    ];
    await say("What is 1 + 2?");
    const [turn] = await listTurns(kernel.db, filing.id);
    expect(turn).toMatchObject({
      message: "What is 1 + 2?",
      model: "anthropic/test-model",
      status: "completed",
      error: null,
    });
    expect(turn.durationMs).toBeGreaterThanOrEqual(0);
    expect(turn.steps.map(({ kind, name, tokens }) => ({ kind, name, tokens }))).toEqual([
      { kind: "model", name: "anthropic/test-model", tokens: { input: 105, output: 10 } },
      { kind: "tool", name: "add", tokens: null },
      { kind: "model", name: "anthropic/test-model", tokens: { input: 125, output: 4 } },
    ]);
    expect(turn.steps[0].output).toMatchObject({ toolCalls: ["add"] });
    expect(turn.steps[1]).toMatchObject({ input: { left: 1, right: 2 }, output: { sum: 3 } });
    expect(turn.steps[2].output).toMatchObject({ text: "Three.", stopReason: "end_turn" });
  });

  it("names a tool's error, and the turn goes on", async () => {
    answers = [usage(1, 1, asksFor("add", { left: 1, right: 0 })), usage(1, 1, [says("Sorry.")])];
    await say("Add nothing");
    const [turn] = await listTurns(kernel.db, filing.id);
    expect(turn.status).toBe("completed");
    expect(turn.steps[1].error).toBe("nothing to add");
  });

  it("keeps a turn that the model broke, with its reason", async () => {
    answers = [new Error("overloaded")];
    await expect(say("Hello")).rejects.toThrow("overloaded");
    const [turn] = await listTurns(kernel.db, filing.id);
    expect(turn).toMatchObject({ status: "failed", error: "overloaded" });
    expect(turn.steps[0].error).toBe("overloaded");
  });

  it("says when a turn ran out of steps", async () => {
    answers = [usage(1, 1, asksFor("add", { left: 1, right: 2 }))];
    await say("Again", 1);
    const [turn] = await listTurns(kernel.db, filing.id);
    expect(turn).toMatchObject({ status: "failed", error: "Stopped after 1 steps." });
  });

  it("closes a turn that the app's closing cut off", async () => {
    const turn = { filingId: filing.id, conversation: "return", message: "Hi", model: "m" };
    await TurnTrace.start(kernel.db, turn);
    await settleInterruptedRuns();
    expect((await listTurns(kernel.db, filing.id))[0]).toMatchObject({ status: "failed" });
  });

  it("never stops the turn, also for an output that is no JSON", async () => {
    const trace = await TurnTrace.start(kernel.db, {
      filingId: filing.id,
      conversation: "return",
      message: "Hi",
      model: "m",
    });
    const warned = vi.spyOn(console, "warn").mockImplementation(() => {});
    const loop: Record<string, unknown> = {};
    loop.self = loop;
    expect(await trace.toolCall("odd", {}, async () => loop)).toBe(loop);
    expect(warned).toHaveBeenCalled();
    warned.mockRestore();
  });

  it("ends when its return is deleted: no other tool runs, and no other model call", async () => {
    answers = [usage(1, 1, asksFor("remove-return", {})), usage(1, 1, [says("Still here.")])];
    const registry = new ToolAndSkillRegistry();
    registry.registerTool({
      name: "remove-return",
      description: "Stands for the person, who deletes the return during the turn",
      inputSchema: z.object({}),
      execute: async () => new FilingStore(kernel).deleteFiling(filing.id),
    });
    const warned = vi.spyOn(console, "warn").mockImplementation(() => {});
    await expect(say("Hello", undefined, registry)).rejects.toThrow();
    warned.mockRestore();
    expect(answers).toHaveLength(1);
    expect(await kernel.db.query("SELECT * FROM desktop_messages")).toEqual([]);
  });

  it("goes with its return", async () => {
    answers = [usage(1, 1, [says("Hi.")])];
    await say("Hello");
    await new FilingStore(kernel).deleteFiling(filing.id);
    expect(await kernel.db.query("SELECT * FROM trace_turns")).toEqual([]);
    expect(await kernel.db.query("SELECT * FROM trace_steps")).toEqual([]);
  });
});

describe("a call outside a turn", () => {
  it("has its name, time and tokens, and no content", async () => {
    const transport = tracedTransport(kernel.llm, kernel.db, "judge: rule");
    await transport.jsonRequest({ provider: "anthropic", url: "x", headers: {}, body: "$79,000" });
    const rows = await kernel.db.query("SELECT * FROM trace_steps");
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ name: "judge: rule", input_tokens: 7, output_tokens: 3 });
    expect(JSON.stringify(rows)).not.toContain("79,000");
  });

  it("is kept for the newest 500 only: no return owns it, so no deletion takes it", async () => {
    const transport = tracedTransport(kernel.llm, kernel.db, "judge: rule");
    const ask = () =>
      transport.jsonRequest({ provider: "anthropic", url: "x", headers: {}, body: "" });
    for (let call = 1; call <= 503; call++) await ask();
    const [{ kept }] = await kernel.db.query("SELECT count(*) AS kept FROM trace_steps");
    expect(kept).toBe(500);
  });
});

describe("the app's log", () => {
  it("keeps the newest errors only", async () => {
    for (let line = 1; line <= 503; line++) await logError(kernel.db, "error", line);
    const rows = await kernel.db.query("SELECT message FROM app_log ORDER BY id");
    expect(rows).toHaveLength(500);
    expect(rows.at(-1)?.message).toBe("error 503");
  });
});
