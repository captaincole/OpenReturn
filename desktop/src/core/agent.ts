/*
 * Mastra-free Cade Agent Loop (~145 LOC).
 *
 * Replaces @mastra/core/agent + @mastra/memory + ToolSearchProcessor:
 * - Persists messages, working memory (plan), and lazily loaded tools in app.db.
 * - Streams text deltas & tool-call events directly to the React UI.
 * - Supports dynamic skill loading (`load_skill`) & lazy tool activation (`load_tool`).
 * - Easy for any user + coding LLM to inspect, customize, or extend.
 */

import { workSignal } from "../../../cade/src/mastra/returnWork";
import type { DesktopKernel } from "../kernel/types";
import { fileLoader, rememberFile, withFiles } from "./conversationFiles";
import { streamModelTurn, type LlmMessage, type LlmToolCall, type ModelConfig } from "./llm";
import { ThreadMemoryStore, type WorkingMemory } from "./memory";
import { ToolAndSkillRegistry, zodToParameters, type ToolContext } from "./tools";
import { TurnTrace } from "./trace";

export type AgentEvent =
  | { type: "text-delta"; delta: string }
  | { type: "tool-start"; toolCall: LlmToolCall }
  | { type: "tool-result"; toolCallId: string; name: string; result: unknown }
  | { type: "step-complete"; step: number }
  | { type: "done"; finalText: string; steps: number; loadedTools: string[] };

export interface RunAgentTurnArgs {
  kernel: DesktopKernel;
  memory: ThreadMemoryStore;
  registry: ToolAndSkillRegistry;
  model: ModelConfig;
  systemPrompt: string;
  threadId: string;
  conversation: "return" | "deductions";
  ctx: ToolContext;
  userText: string;
  /** The stored document that came with this message. */
  attachment?: { documentId: string; filename: string };
  maxSteps?: number;
  onEvent?: (event: AgentEvent) => void;
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function renderWorkingMemoryBlock(wm: WorkingMemory): string {
  if (wm.plan.length === 0) return "";
  const lines = wm.plan.map(
    (item) => `- [${item.status}] ${item.title}${item.note ? ` — ${item.note}` : ""}`,
  );
  return ["## Current Plan (Working Memory)", ...lines].join("\n");
}

function storedToLlmMessages(
  rows: Awaited<ReturnType<ThreadMemoryStore["listMessages"]>>,
): (LlmMessage & { id: string })[] {
  return rows.map((row) => ({
    id: row.id,
    role: row.role,
    content: row.content,
    toolCalls: row.toolCallsJson ? (JSON.parse(row.toolCallsJson) as LlmToolCall[]) : undefined,
    toolCallId: row.toolCallId ?? undefined,
    toolName: row.toolName ?? undefined,
  }));
}

interface TurnOutcome {
  finalText: string;
  steps: number;
  loadedTools: string[];
}

/** Runs one turn of Cade and keeps its trace, also when the turn fails. */
export async function runAgentTurn(args: RunAgentTurnArgs): Promise<TurnOutcome> {
  const trace = await TurnTrace.start(args.kernel.db, {
    filingId: args.ctx.filingId,
    conversation: args.conversation,
    message: args.userText,
    model: `${args.model.provider}/${args.model.model}`,
  });
  try {
    const outcome = await runSteps(args, trace);
    await trace.end(outcome.finished ? undefined : `Stopped after ${outcome.steps} steps.`);
    return outcome;
  } catch (err) {
    await trace.end(err);
    throw err;
  }
}

async function runSteps(
  args: RunAgentTurnArgs,
  trace: TurnTrace,
): Promise<TurnOutcome & { finished: boolean }> {
  const { kernel, memory, registry, model, systemPrompt, threadId, conversation, ctx, userText } =
    args;
  const maxSteps = args.maxSteps ?? 12;
  const signal = workSignal(ctx.filingId);

  await memory.ensureTables();
  await memory.ensureThread(threadId, ctx.filingId, conversation);

  /* Persist user message first so thread history survives crashes/restarts. */
  const userMsgId = makeId("msg-u");
  await memory.appendMessage({
    id: userMsgId,
    threadId,
    role: "user",
    content: args.attachment ? `[Attached ${args.attachment.filename}]\n${userText}` : userText,
    toolCallsJson: null,
    toolCallId: null,
    toolName: null,
  });

  if (args.attachment) await rememberFile(kernel.db, userMsgId, args.attachment.documentId);
  const loadFile = fileLoader(kernel, model);

  const loadedTools = await memory.getLoadedTools(threadId);
  const metaTools = new Map(registry.createMetaTools(loadedTools).map((tool) => [tool.name, tool]));

  let finalText = "";
  let step = 0;
  /* False when the turn used its last step and the model still asked for a tool. */
  let finished = false;

  while (step < maxSteps) {
    signal.throwIfAborted();
    step += 1;
    const rawHistory = await memory.listMessages(threadId);
    const history = await withFiles(kernel.db, storedToLlmMessages(rawHistory), loadFile);
    const workingMemory = await memory.getWorkingMemory(threadId);

    const dynamicSystem = [
      systemPrompt,
      registry.renderSkillIndex(),
      renderWorkingMemoryBlock(workingMemory),
    ]
      .filter(Boolean)
      .join("\n\n");

    const activeTools = [
      ...Array.from(metaTools.values()).map((tool) => ({
        name: tool.name,
        description: tool.description,
        parameters: zodToParameters(tool.inputSchema),
      })),
      ...registry.activeToolSchemas(loadedTools),
    ];

    const offered = { messages: history.length, tools: activeTools.map((tool) => tool.name) };
    const turn = await trace.modelCall(offered, () =>
      streamModelTurn({
        transport: kernel.llm,
        config: model,
        system: dynamicSystem,
        messages: history,
        tools: activeTools,
        onEvent: (event) => {
          if (event.type === "text-delta") {
            args.onEvent?.({ type: "text-delta", delta: event.delta });
          }
        },
        signal,
      }),
    );
    signal.throwIfAborted();

    await memory.appendMessage({
      id: makeId("msg-a"),
      threadId,
      role: "assistant",
      content: turn.text,
      toolCallsJson: turn.toolCalls.length > 0 ? JSON.stringify(turn.toolCalls) : null,
      toolCallId: null,
      toolName: null,
    });

    if (turn.text) finalText = turn.text;

    if (turn.toolCalls.length === 0) {
      args.onEvent?.({ type: "step-complete", step });
      finished = true;
      break;
    }

    for (const toolCall of turn.toolCalls) {
      signal.throwIfAborted();
      args.onEvent?.({ type: "tool-start", toolCall });
      const tool = metaTools.get(toolCall.name) ?? registry.getTool(toolCall.name);

      const result = await trace.toolCall(toolCall.name, toolCall.arguments, async () => {
        if (toolCall.problem) return { error: toolCall.problem };
        if (!tool)
          return { error: `Unknown tool "${toolCall.name}". Call load_tool first if lazy.` };
        const parsed = tool.inputSchema.safeParse(toolCall.arguments);
        if (!parsed.success) return { error: `Invalid arguments: ${parsed.error.message}` };
        try {
          return await tool.execute(parsed.data, ctx);
        } catch (err) {
          return { error: err instanceof Error ? err.message : String(err) };
        }
      });

      /* Persist any newly activated lazy tools immediately. */
      if (toolCall.name === "load_tool") {
        await memory.setLoadedTools(threadId, loadedTools);
      }

      args.onEvent?.({ type: "tool-result", toolCallId: toolCall.id, name: toolCall.name, result });
      await memory.appendMessage({
        id: makeId("msg-t"),
        threadId,
        role: "tool",
        content: JSON.stringify(result),
        toolCallsJson: null,
        toolCallId: toolCall.id,
        toolName: toolCall.name,
      });
    }

    args.onEvent?.({ type: "step-complete", step });
  }

  const loadedList = Array.from(loadedTools);
  args.onEvent?.({ type: "done", finalText, steps: step, loadedTools: loadedList });
  return { finalText, steps: step, loadedTools: loadedList, finished };
}
