/*
 * Mastra-free Cade Agent Loop (~145 LOC).
 *
 * Replaces @mastra/core/agent + @mastra/memory + ToolSearchProcessor:
 * - Persists messages, working memory (plan), and lazily loaded tools in app.db.
 * - Streams text deltas & tool-call events directly to the React UI.
 * - Supports dynamic skill loading (`load_skill`) & lazy tool activation (`load_tool`).
 * - Easy for any user + coding LLM to inspect, customize, or extend.
 */

import type { DesktopKernel } from "../kernel/types";
import {
  streamModelTurn,
  type LlmAttachment,
  type LlmMessage,
  type LlmToolCall,
  type ModelConfig,
} from "./llm";
import { ThreadMemoryStore, type WorkingMemory } from "./memory";
import { ToolAndSkillRegistry, type ToolContext } from "./tools";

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
  attachment?: LlmAttachment;
  maxSteps?: number;
  onEvent?: (event: AgentEvent) => void;
  signal?: AbortSignal;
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
): LlmMessage[] {
  return rows.map((row) => ({
    role: row.role,
    content: row.content,
    toolCalls: row.toolCallsJson ? (JSON.parse(row.toolCallsJson) as LlmToolCall[]) : undefined,
    toolCallId: row.toolCallId ?? undefined,
    toolName: row.toolName ?? undefined,
  }));
}

export async function runAgentTurn(args: RunAgentTurnArgs): Promise<{
  finalText: string;
  steps: number;
  loadedTools: string[];
}> {
  const { kernel, memory, registry, model, systemPrompt, threadId, conversation, ctx, userText } =
    args;
  const maxSteps = args.maxSteps ?? 12;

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

  const loadedTools = await memory.getLoadedTools(threadId);
  const metaTools = new Map(
    registry.createMetaTools(loadedTools).map((tool) => [tool.name, tool]),
  );

  let finalText = "";
  let step = 0;

  while (step < maxSteps) {
    step += 1;
    const rawHistory = await memory.listMessages(threadId);
    const history = storedToLlmMessages(rawHistory);
    /* Attach in-memory PDF/PNG payload to the current user message without bloating app.db */
    if (args.attachment) {
      const idx = rawHistory.findIndex((m) => m.id === userMsgId);
      if (idx >= 0) history[idx].attachment = args.attachment;
    }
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
        parameters: registry.activeToolSchemas(new Set()).length >= 0
          ? {
              type: "object",
              properties:
                tool.name === "load_skill"
                  ? { name: { type: "string", description: "Skill name to load" } }
                  : {
                      names: {
                        type: "array",
                        items: { type: "string" },
                        description: "Lazy tool names to activate",
                      },
                    },
              required: [tool.name === "load_skill" ? "name" : "names"],
            }
          : {},
      })),
      ...registry.activeToolSchemas(loadedTools),
    ];

    const turn = await streamModelTurn({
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
      signal: args.signal,
    });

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
      break;
    }

    for (const toolCall of turn.toolCalls) {
      args.onEvent?.({ type: "tool-start", toolCall });
      const tool = metaTools.get(toolCall.name) ?? registry.getTool(toolCall.name);

      let result: unknown;
      if (!tool) {
        result = { error: `Unknown tool "${toolCall.name}". Call load_tool first if lazy.` };
      } else {
        const parsed = tool.inputSchema.safeParse(toolCall.arguments);
        if (!parsed.success) {
          result = { error: `Invalid arguments: ${parsed.error.message}` };
        } else {
          try {
            result = await tool.execute(parsed.data, ctx);
          } catch (err) {
            result = { error: err instanceof Error ? err.message : String(err) };
          }
        }
      }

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
  return { finalText, steps: step, loadedTools: loadedList };
}
