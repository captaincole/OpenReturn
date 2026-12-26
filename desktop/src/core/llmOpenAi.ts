/* The OpenAI chat completions API, which Ollama and most other servers speak too. */
import {
  defaultEndpoint,
  keychainProviderFor,
  reasoningField,
  stoppedAnswer,
  toolCallFrom,
  type LlmMessage,
  type LlmToolCall,
  type LlmTurnResult,
  type StreamRequest,
  type TokenUsage,
} from "./llmTypes";
import { sseReader } from "./sse";

function personContent({ content, attachment }: LlmMessage): unknown {
  if (!attachment || attachment.base64Pages.length === 0) return content;
  const pictures = attachment.base64Pages.map((page) => ({
    type: "image_url",
    image_url: { url: `data:${attachment.mimeType};base64,${page}` },
  }));
  return [{ type: "text", text: content }, ...pictures];
}

const calledTool = ({ id, name, arguments: input }: LlmToolCall) => ({
  id,
  type: "function",
  function: { name, arguments: JSON.stringify(input) },
});

function toOpenAiMessage(message: LlmMessage): unknown {
  const { role, content, toolCalls = [], toolCallId } = message;
  if (role === "user") return { role, content: personContent(message) };
  if (role === "tool") return { role, tool_call_id: toolCallId ?? "tool-call", content };
  const calls = toolCalls.length > 0 ? { tool_calls: toolCalls.map(calledTool) } : {};
  return { role, content: content || null, ...calls };
}

/* Ollama's chat API does not take tool_choice; the prompt alone asks for the tool there. */
const forcedTool = ({ config, requiredTool }: StreamRequest) =>
  requiredTool && config.provider !== "ollama"
    ? { tool_choice: { type: "function", function: { name: requiredTool } } }
    : {};

const requestBody = (request: StreamRequest) => ({
  model: request.config.model,
  max_tokens: request.maxTokens,
  stream: true,
  /* A custom server may refuse a field it does not know, so only the others get it. */
  ...(request.config.provider === "custom" ? {} : { stream_options: { include_usage: true } }),
  ...reasoningField(request.config),
  messages: [{ role: "system", content: request.system }, ...request.messages.map(toOpenAiMessage)],
  ...(request.tools.length > 0
    ? {
        tools: request.tools.map(({ name, description, parameters }) => ({
          type: "function",
          function: { name, description, parameters },
        })),
      }
    : {}),
  ...forcedTool(request),
});

interface ToolCallPiece {
  index: number;
  id?: string;
  function?: { name?: string; arguments?: string };
}

interface OpenAiEvent {
  error?: unknown;
  usage?: { prompt_tokens?: number; completion_tokens?: number } | null;
  choices?: {
    delta?: { content?: string | null; tool_calls?: ToolCallPiece[] };
    finish_reason?: string | null;
  }[];
}

/** The answer as far as its events have come. */
class OpenAiAnswer {
  text = "";
  error: string | null = null;
  stopReason: string | undefined;
  usage: TokenUsage | undefined;
  private readonly calls = new Map<number, { id: string; name: string; json: string }>();

  constructor(private readonly onEvent: StreamRequest["onEvent"]) {}

  read = ({ error, usage, choices }: OpenAiEvent): void => {
    if (error) this.error = stoppedAnswer(error);
    if (usage)
      this.usage = { input: usage.prompt_tokens ?? 0, output: usage.completion_tokens ?? 0 };
    const choice = choices?.[0];
    /* "length" is Claude's "max_tokens". */
    const reason = choice?.finish_reason;
    if (reason) this.stopReason = reason === "length" ? "max_tokens" : reason;
    if (choice?.delta?.content) {
      this.text += choice.delta.content;
      this.onEvent?.({ type: "text-delta", delta: choice.delta.content });
    }
    choice?.delta?.tool_calls?.forEach(this.readToolCall);
  };

  /* A server sends the name once, and the arguments in pieces. */
  private readToolCall = ({ index, id, function: piece }: ToolCallPiece): void => {
    const call = this.calls.get(index) ?? { id: `call-${index}`, name: "", json: "" };
    this.calls.set(index, {
      id: id ?? call.id,
      name: call.name + (piece?.name ?? ""),
      json: call.json + (piece?.arguments ?? ""),
    });
  };

  toolCalls(): LlmToolCall[] {
    return [...this.calls]
      .sort(([left], [right]) => left - right)
      .map(([, call]) => toolCallFrom(call));
  }
}

export async function streamOpenAiCompatible(request: StreamRequest): Promise<LlmTurnResult> {
  const answer = new OpenAiAnswer(request.onEvent);
  const reader = sseReader(answer.read);
  const { provider } = request.config;
  await request.transport.streamRequest(
    {
      provider,
      url: defaultEndpoint(request.config),
      headers: { "content-type": "application/json" },
      body: JSON.stringify(requestBody(request)),
      keychainProvider: keychainProviderFor(provider),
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
  const toolCalls = answer.toolCalls();
  toolCalls.forEach((toolCall) => request.onEvent?.({ type: "tool-call", toolCall }));
  return { text: answer.text, toolCalls, usage: answer.usage, stopReason: answer.stopReason };
}
