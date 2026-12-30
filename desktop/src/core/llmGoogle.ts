/* Google's Gemini generateContent API: the request, and the events of its streamed answer. */
import {
  defaultEndpoint,
  type LlmAttachment,
  type LlmMessage,
  type LlmToolCall,
  type LlmTurnResult,
  type StreamRequest,
  type TokenUsage,
} from "./llmTypes";
import { sseReader } from "./sse";

type Part = Record<string, unknown>;
type Content = { role: string; parts: Part[] };

function fileParts({ base64Pages, mimeType }: LlmAttachment): Part[] {
  return base64Pages.map((data) => ({ inlineData: { mimeType, data } }));
}

function personParts({ content, attachment }: LlmMessage): Part[] {
  const files = attachment && attachment.base64Pages.length > 0 ? fileParts(attachment) : [];
  return [...files, { text: content }];
}

function modelParts({ content, toolCalls = [] }: LlmMessage): Part[] {
  return [
    ...(content ? [{ text: content }] : []),
    ...toolCalls.map(({ name, arguments: args, thoughtSignature }) => ({
      functionCall: { name, args },
      ...(thoughtSignature ? { thoughtSignature } : {}),
    })),
  ];
}

function responseObject(content: string): Record<string, unknown> {
  try {
    const parsed: unknown = JSON.parse(content);
    if (typeof parsed === "object" && parsed !== null && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
    return { result: parsed };
  } catch {
    return { result: content };
  }
}

const toolPart = ({ content, toolName }: LlmMessage): Part => ({
  functionResponse: { name: toolName ?? "tool", response: responseObject(content) },
});

/** Gemini expects tool responses grouped in one user turn, and thought signatures preserved. */
export function toGoogleContents(messages: LlmMessage[]): Content[] {
  const out: Content[] = [];
  let results: Part[] | null = null;
  for (const message of messages) {
    if (message.role === "tool") {
      if (!results) out.push({ role: "user", parts: (results = []) });
      results.push(toolPart(message));
      continue;
    }
    results = null;
    out.push(
      message.role === "user"
        ? { role: "user", parts: personParts(message) }
        : { role: "model", parts: modelParts(message) },
    );
  }
  return out;
}

const toolConfigOf = (requiredTool?: string) =>
  requiredTool
    ? {
        toolConfig: {
          functionCallingConfig: { mode: "ANY", allowedFunctionNames: [requiredTool] },
        },
      }
    : {};

const requestBody = (request: StreamRequest) => ({
  ...(request.system ? { systemInstruction: { parts: [{ text: request.system }] } } : {}),
  contents: toGoogleContents(request.messages),
  ...(request.maxTokens === undefined
    ? {}
    : { generationConfig: { maxOutputTokens: request.maxTokens } }),
  ...(request.tools.length > 0
    ? {
        tools: [
          {
            functionDeclarations: request.tools.map(({ name, description, parameters }) => ({
              name,
              description,
              parametersJsonSchema: parameters,
            })),
          },
        ],
      }
    : {}),
  ...toolConfigOf(request.requiredTool),
});

interface GooglePart {
  text?: string;
  thought?: boolean;
  thoughtSignature?: string;
  functionCall?: { id?: string; name?: string; args?: Record<string, unknown> };
}

interface GoogleUsage {
  promptTokenCount?: number;
  candidatesTokenCount?: number;
  thoughtsTokenCount?: number;
}

interface GoogleEvent {
  candidates?: Array<{ content?: { parts?: GooglePart[] }; finishReason?: string }>;
  usageMetadata?: GoogleUsage;
  error?: { message?: string; status?: string };
}

function stopReasonOf(reason: string | undefined): string | undefined {
  if (!reason) return undefined;
  if (reason === "STOP") return "end_turn";
  if (reason === "MAX_TOKENS") return "max_tokens";
  if (reason === "SAFETY" || reason === "RECITATION" || reason === "PROHIBITED_CONTENT") {
    return "refusal";
  }
  return reason.toLowerCase();
}

export function googleUsageOf(usage: GoogleUsage | undefined): TokenUsage | undefined {
  if (typeof usage?.promptTokenCount !== "number") return undefined;
  const output = (usage.candidatesTokenCount ?? 0) + (usage.thoughtsTokenCount ?? 0);
  return { input: usage.promptTokenCount, output };
}

/** The answer as far as its streamed chunks have arrived. */
class GoogleAnswer {
  text = "";
  error: string | null = null;
  stopReason: string | undefined;
  usage: TokenUsage | undefined;
  readonly toolCalls: LlmToolCall[] = [];

  constructor(private readonly onEvent: StreamRequest["onEvent"]) {}

  read = (event: GoogleEvent): void => {
    if (event.error) {
      this.error = `The provider stopped the answer: ${event.error.message ?? event.error.status ?? "unknown error"}`;
      return;
    }
    const counts = googleUsageOf(event.usageMetadata);
    if (counts) this.usage = counts;
    const candidate = event.candidates?.[0];
    const reason = stopReasonOf(candidate?.finishReason);
    if (reason) this.stopReason = reason;
    for (const part of candidate?.content?.parts ?? []) this.readPart(part);
  };

  private readPart(part: GooglePart): void {
    if (part.functionCall?.name) {
      const toolCall: LlmToolCall = {
        id: part.functionCall.id ?? `call-${this.toolCalls.length}`,
        name: part.functionCall.name,
        arguments: part.functionCall.args ?? {},
        ...(part.thoughtSignature ? { thoughtSignature: part.thoughtSignature } : {}),
      };
      this.toolCalls.push(toolCall);
      this.onEvent?.({ type: "tool-call", toolCall });
      return;
    }
    if (!part.thought && typeof part.text === "string" && part.text.length > 0) {
      this.text += part.text;
      this.onEvent?.({ type: "text-delta", delta: part.text });
    }
  }
}

const streamEndpoint = (config: StreamRequest["config"]) =>
  defaultEndpoint(config).replace(":generateContent", ":streamGenerateContent?alt=sse");

export async function streamGoogle(request: StreamRequest): Promise<LlmTurnResult> {
  const answer = new GoogleAnswer(request.onEvent);
  const reader = sseReader(answer.read);
  await request.transport.streamRequest(
    {
      provider: "google",
      url: streamEndpoint(request.config),
      headers: { "content-type": "application/json" },
      body: JSON.stringify(requestBody(request)),
      keychainProvider: "google",
    },
    (event) => {
      if (event.type === "error") answer.error = event.message;
      if (event.type === "data") reader.push(event.chunk);
    },
    request.signal,
  );
  if (answer.error) throw new Error(answer.error);
  reader.end();
  if (answer.error) throw new Error(answer.error);
  const { text, toolCalls, stopReason, usage } = answer;
  return { text, toolCalls, stopReason, usage };
}
