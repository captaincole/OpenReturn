/*
 * Mastra-free Cade Agent Loop (~145 LOC).
 *
 * Replaces @mastra/core/agent + @mastra/memory + ToolSearchProcessor:
 * - Persists messages, working memory (plan), and lazily loaded tools in app.db.
 * - Streams text deltas & tool-call events directly to the React UI.
 * - Supports dynamic skill loading (`load_skill`) & lazy tool activation (`load_tool`).
 * - Easy for any user + coding LLM to inspect, customize, or extend.
 */

import { requireDocumentReader } from "../../../cade/src/mastra/documents/apart";
import { workSignal } from "../../../cade/src/mastra/returnWork";
import type { DesktopKernel } from "../kernel/types";
import { fileLoader, rememberFile, withFiles } from "./conversationFiles";
import {
  streamModelTurn,
  type LlmMessage,
  type LlmToolCall,
  type LlmTurnResult,
  type ModelConfig,
} from "./llm";
import { ThreadMemoryStore, type WorkingMemory } from "./memory";
import { isReadHere } from "./readHere";
import { ToolAndSkillRegistry, zodToParameters, type AgentTool, type ToolContext } from "./tools";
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

/* The message is stored first, so the conversation has it also when the turn fails. */
async function storeUserMessage(args: RunAgentTurnArgs): Promise<void> {
  const { kernel, memory, attachment, threadId, userText } = args;
  await memory.ensureTables();
  await memory.ensureThread(threadId, args.ctx.filingId, args.conversation);
  /* A refused upload must not leave a link that blocks the next typed reply. */
  if (attachment && isReadHere()) requireDocumentReader();
  const id = makeId("msg-u");
  await memory.appendMessage({
    id,
    threadId,
    role: "user",
    content: attachment ? `[Attached ${attachment.filename}]\n${userText}` : userText,
    toolCallsJson: null,
    toolCallId: null,
    toolName: null,
  });
  if (attachment) await rememberFile(kernel.db, id, attachment.documentId);
}

/* What stays the same from one step of a turn to the next. */
interface Turn {
  args: RunAgentTurnArgs;
  trace: TurnTrace;
  signal: AbortSignal;
  loadFile: ReturnType<typeof fileLoader>;
  /** Grows when Cade calls load_tool. */
  loadedTools: Set<string>;
  metaTools: Map<string, AgentTool>;
}

/** Asks the model for the next step, with the conversation so far, and stores its answer. */
async function askModel(turn: Turn): Promise<LlmTurnResult> {
  const { args, trace, signal, loadFile, loadedTools, metaTools } = turn;
  const { kernel, memory, registry, threadId } = args;
  const rawHistory = await memory.listMessages(threadId);
  const history = await withFiles(kernel.db, storedToLlmMessages(rawHistory), loadFile);
  const workingMemory = await memory.getWorkingMemory(threadId);
  const system = [
    args.systemPrompt,
    registry.renderSkillIndex(),
    renderWorkingMemoryBlock(workingMemory),
  ].filter(Boolean);
  const tools = [
    ...Array.from(metaTools.values()).map((tool) => ({
      name: tool.name,
      description: tool.description,
      parameters: zodToParameters(tool.inputSchema),
    })),
    ...registry.activeToolSchemas(loadedTools),
  ];

  const offered = { messages: history.length, tools: tools.map((tool) => tool.name) };
  const answer = await trace.modelCall(offered, () =>
    streamModelTurn({
      transport: kernel.llm,
      config: args.model,
      system,
      messages: history,
      userId: args.ctx.userId,
      tools,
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
    content: answer.text,
    toolCallsJson: answer.toolCalls.length > 0 ? JSON.stringify(answer.toolCalls) : null,
    toolCallId: null,
    toolName: null,
  });
  return answer;
}

/** Runs one tool. A fault is a result that Cade reads, never an error that ends the turn. */
async function resultOf(toolCall: LlmToolCall, tool: AgentTool | undefined, ctx: ToolContext) {
  if (toolCall.problem) return { error: toolCall.problem };
  if (!tool) return { error: `Unknown tool "${toolCall.name}". Call load_tool first if lazy.` };
  const parsed = tool.inputSchema.safeParse(toolCall.arguments);
  if (!parsed.success) return { error: `Invalid arguments: ${parsed.error.message}` };
  try {
    return await tool.execute(parsed.data, ctx);
  } catch (err) {
    return { error: err instanceof Error ? err.message : String(err) };
  }
}

async function runToolCall(turn: Turn, toolCall: LlmToolCall): Promise<void> {
  const { args, trace, loadedTools, metaTools } = turn;
  const { memory, registry, threadId } = args;
  args.onEvent?.({ type: "tool-start", toolCall });
  const tool = metaTools.get(toolCall.name) ?? registry.getTool(toolCall.name);
  const result = await trace.toolCall(toolCall.name, toolCall.arguments, () =>
    resultOf(toolCall, tool, args.ctx),
  );

  /* Persist any newly activated lazy tools immediately. */
  if (toolCall.name === "load_tool") await memory.setLoadedTools(threadId, loadedTools);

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

async function runSteps(
  args: RunAgentTurnArgs,
  trace: TurnTrace,
): Promise<TurnOutcome & { finished: boolean }> {
  const maxSteps = args.maxSteps ?? 12;
  const signal = workSignal(args.ctx.filingId);
  await storeUserMessage(args);
  const loadFile = fileLoader(args.kernel, args.model);
  const loadedTools = await args.memory.getLoadedTools(args.threadId);
  const metaTools = new Map(
    args.registry.createMetaTools(loadedTools).map((tool) => [tool.name, tool]),
  );
  const turn: Turn = { args, trace, signal, loadFile, loadedTools, metaTools };

  let finalText = "";
  let step = 0;
  /* False when the turn used its last step and the model still asked for a tool. */
  let finished = false;
  while (step < maxSteps && !finished) {
    signal.throwIfAborted();
    step += 1;
    const answer = await askModel(turn);
    if (answer.text) finalText = answer.text;
    for (const toolCall of answer.toolCalls) {
      signal.throwIfAborted();
      await runToolCall(turn, toolCall);
    }
    args.onEvent?.({ type: "step-complete", step });
    finished = answer.toolCalls.length === 0;
  }

  const loadedList = Array.from(loadedTools);
  args.onEvent?.({ type: "done", finalText, steps: step, loadedTools: loadedList });
  return { finalText, steps: step, loadedTools: loadedList, finished };
}
