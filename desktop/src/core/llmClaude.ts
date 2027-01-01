/* Claude's messages API: the request, and the events of its streamed answer. */
import {
  defaultEndpoint,
  stoppedAnswer,
  toolCallFrom,
  type LlmAttachment,
  type LlmMessage,
  type LlmToolCall,
  type LlmTurnResult,
  type StreamRequest,
  type TokenUsage,
} from "./llmTypes";
import { sseReader } from "./sse";

type Block = Record<string, unknown>;

function fileBlocks({ isPdfNative, base64Pages, mimeType }: LlmAttachment): Block[] {
  if (!isPdfNative)
    return base64Pages.map((data) => ({
      type: "image",
      source: { type: "base64", media_type: mimeType, data },
    }));
  const source = { type: "base64", media_type: "application/pdf", data: base64Pages[0] };
  /* A later question about the same file reads it from the provider's cache. */
  return [{ type: "document", source, cache_control: { type: "ephemeral" } }];
}

function personBlocks({ content, attachment }: LlmMessage): string | Block[] {
  if (!attachment || attachment.base64Pages.length === 0) return content;
  return [...fileBlocks(attachment), { type: "text", text: content }];
}

const cadeBlocks = ({ content, toolCalls = [] }: LlmMessage): Block[] => [
  ...(content ? [{ type: "text", text: content }] : []),
  ...toolCalls.map(({ id, name, arguments: input }) => ({ type: "tool_use", id, name, input })),
];

const resultBlock = ({ content, toolCallId }: LlmMessage): Block => ({
  type: "tool_result",
  tool_use_id: toolCallId ?? "tool-call",
  content,
});

/** Claude wants the results of tools that it called together in one message. */
export function toClaudeMessages(messages: LlmMessage[]): unknown[] {
  const out: { role: string; content: string | Block[] }[] = [];
  let results: Block[] | null = null;
  for (const message of messages) {
    if (message.role === "tool") {
      if (!results) out.push({ role: "user", content: (results = []) });
      results.push(resultBlock(message));
      continue;
    }
    results = null;
    out.push(
      message.role === "user"
        ? { role: "user", content: personBlocks(message) }
        : { role: "assistant", content: cadeBlocks(message) },
    );
  }
  return out;
}

const requestBody = ({
  config,
  maxTokens,
  system,
  messages,
  tools,
  requiredTool,
}: StreamRequest) => ({
  model: config.model,
  max_tokens: maxTokens,
  stream: true,
  system,
  messages: toClaudeMessages(messages),
  ...(tools.length > 0
    ? {
        tools: tools.map(({ name, description, parameters }) => ({
          name,
          description,
          input_schema: parameters,
        })),
      }
    : {}),
  ...(requiredTool ? { tool_choice: { type: "tool", name: requiredTool } } : {}),
});

type Counts = Partial<
  Record<
    "input_tokens" | "cache_read_input_tokens" | "cache_creation_input_tokens" | "output_tokens",
    number
  >
>;

interface ClaudeEvent {
  type: string;
  index?: number;
  message?: { usage?: Counts };
  content_block?: { type: string; id?: string; name?: string };
  delta?: { type?: string; text?: string; partial_json?: string; stop_reason?: string };
  usage?: Counts;
  error?: unknown;
}

/* Claude counts the tokens it read from its cache, and wrote to it, apart from the others. */
const inputTokens = (usage: Counts = {}): number =>
  (usage.input_tokens ?? 0) +
  (usage.cache_read_input_tokens ?? 0) +
  (usage.cache_creation_input_tokens ?? 0);

/** The answer as far as its events have come. */
class ClaudeAnswer {
  text = "";
  error: string | null = null;
  stopReason: string | undefined;
  usage: TokenUsage | undefined;
  readonly toolCalls: LlmToolCall[] = [];
  private readonly open = new Map<number, { id: string; name: string; json: string }>();

  constructor(private readonly onEvent: StreamRequest["onEvent"]) {}

  read = (event: ClaudeEvent): void => {
    const index = event.index ?? 0;
    switch (event.type) {
      case "message_start":
        this.usage = { input: inputTokens(event.message?.usage), output: 0 };
        break;
      case "content_block_start":
        if (event.content_block?.type === "tool_use") {
          const { id = "", name = "" } = event.content_block;
          this.open.set(index, { id, name, json: "" });
        }
        break;
      case "content_block_delta":
        this.readDelta(index, event.delta);
        break;
      case "content_block_stop":
        this.closeToolCall(index);
        break;
      case "message_delta":
        this.stopReason = event.delta?.stop_reason ?? this.stopReason;
        if (event.usage?.output_tokens !== undefined)
          this.usage = { input: this.usage?.input ?? 0, output: event.usage.output_tokens };
        break;
      case "error":
        this.error = stoppedAnswer(event.error);
        break;
    }
  };

  private readDelta(index: number, delta: ClaudeEvent["delta"]): void {
    if (delta?.type === "text_delta" && delta.text) {
      this.text += delta.text;
      this.onEvent?.({ type: "text-delta", delta: delta.text });
    }
    const call = this.open.get(index);
    if (delta?.type === "input_json_delta" && call) call.json += delta.partial_json ?? "";
  }

  private closeToolCall(index: number): void {
    const call = this.open.get(index);
    if (!call) return;
    this.open.delete(index);
    const toolCall = toolCallFrom(call);
    this.toolCalls.push(toolCall);
    this.onEvent?.({ type: "tool-call", toolCall });
  }
}

export async function streamClaude(request: StreamRequest): Promise<LlmTurnResult> {
  const answer = new ClaudeAnswer(request.onEvent);
  const reader = sseReader(answer.read);
  await request.transport.streamRequest(
    {
      provider: "anthropic",
      url: defaultEndpoint(request.config),
      headers: { "content-type": "application/json", "anthropic-version": "2023-06-01" },
      body: JSON.stringify(requestBody(request)),
      keychainProvider: "anthropic",
    },
    (event) => {
      if (event.type === "error") answer.error = event.message;
      if (event.type === "data") reader.push(event.chunk);
    },
    request.signal,
  );
  const throwError = () => {
    if (answer.error) throw new Error(answer.error);
  };
  throwError();
  /* The last line can hold the reason. */
  reader.end();
  throwError();
  const { text, toolCalls, stopReason, usage } = answer;
  return { text, toolCalls, stopReason, usage };
}
