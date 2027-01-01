/*
 * What the model client takes and gives, whichever provider answers. Rust adds the API key to
 * each request (src-tauri/src/llm_proxy.rs), so no key is in the page.
 */

import type { LlmTransport, ProviderId } from "../kernel/types";
import type { ToolJsonSchema } from "./tools";

export interface ModelConfig {
  provider: ProviderId;
  model: string;
  /** Optional override for Ollama / LM Studio / OpenAI-compatible servers. */
  baseUrl?: string;
  maxOutputTokens?: number;
  /** Sent as `reasoning_effort` to an OpenAI-compatible server (Ollama, custom). */
  reasoningEffort?: "low" | "medium" | "high";
}

/** Ollama and custom servers speak the OpenAI chat completions API. */
export function isOpenAiCompatible(provider: ProviderId): boolean {
  return provider === "openai" || provider === "ollama" || provider === "custom";
}

/** The keychain entry whose key Rust adds to the request. Ollama needs none. */
export function keychainProviderFor(provider: ProviderId): ProviderId | undefined {
  return provider === "ollama" ? undefined : provider;
}

export function reasoningField(config: ModelConfig): { reasoning_effort?: string } {
  return config.reasoningEffort ? { reasoning_effort: config.reasoningEffort } : {};
}

export interface LlmToolCall {
  id: string;
  name: string;
  arguments: Record<string, unknown>;
  /** Why the arguments could not be read. They are then empty, and the tool must not run. */
  problem?: string;
  /** Opaque thinking state returned by Gemini on a tool call; must be echoed back unchanged. */
  thoughtSignature?: string;
}

export interface LlmAttachment {
  filename: string;
  mimeType: string;
  /** Raw base64 (without data: prefix) — PDF for Anthropic/Google, or PNG pages for OpenAI/Ollama. */
  base64Pages: string[];
  isPdfNative: boolean;
}

export interface LlmMessage {
  role: "user" | "assistant" | "tool";
  content: string;
  attachment?: LlmAttachment;
  toolCalls?: LlmToolCall[];
  toolCallId?: string;
  toolName?: string;
}

/** Tokens the model read (the cached ones too) and wrote. */
export interface TokenUsage {
  input: number;
  output: number;
}

export interface LlmTurnResult {
  text: string;
  toolCalls: LlmToolCall[];
  /** Absent when the server does not count. */
  usage?: TokenUsage;
  /** Why the model stopped, in the provider's word ("end_turn", "max_tokens", "refusal"), when it says. */
  stopReason?: string;
}

export type StreamEvent =
  { type: "text-delta"; delta: string } | { type: "tool-call"; toolCall: LlmToolCall };

export function defaultEndpoint(config: ModelConfig): string {
  if (config.baseUrl) {
    const trimmed = config.baseUrl.replace(/\/+$/, "");
    if (config.provider === "anthropic") return `${trimmed}/v1/messages`;
    if (config.provider === "google") {
      return `${trimmed}/v1beta/models/${config.model}:generateContent`;
    }
    return `${trimmed}/chat/completions`;
  }
  switch (config.provider) {
    case "anthropic":
      return "https://api.anthropic.com/v1/messages";
    case "openai":
      return "https://api.openai.com/v1/chat/completions";
    case "ollama":
      return "http://127.0.0.1:11434/v1/chat/completions";
    case "custom":
      throw new Error("Enter the address of your custom model server in Settings.");
    case "google":
      return `https://generativelanguage.googleapis.com/v1beta/models/${config.model}:generateContent`;
  }
}

/** One request for a streamed answer, with the provider's own form still to come. */
export interface StreamRequest {
  transport: LlmTransport;
  config: ModelConfig;
  system: string;
  messages: LlmMessage[];
  tools: ToolJsonSchema[];
  /** The model must answer with this tool, not with words. */
  requiredTool?: string;
  maxTokens?: number;
  onEvent?: (event: StreamEvent) => void;
  signal?: AbortSignal;
}

/** A server that fails after its first words sends the reason as a line of the stream. */
export function stoppedAnswer(error: unknown): string {
  /* Google names its kind of error "status", the others "type". */
  const { message, type, status } = Object(error) as Record<string, unknown>;
  const reason = [error, message, type, status].find((part) => part && typeof part === "string");
  return `The provider stopped the answer: ${String(reason ?? "unknown error")}`;
}

/* A model that runs into its output limit stops in the middle of the arguments. */
export function toolCallFrom(call: { id: string; name: string; json: string }): LlmToolCall {
  const { id, name, json } = call;
  if (json === "") return { id, name, arguments: {} };
  try {
    return { id, name, arguments: JSON.parse(json) as Record<string, unknown> };
  } catch {
    const problem = `The arguments of ${name} are not complete JSON, so it did not run. Call it again, with fewer items in one call.`;
    return { id, name, arguments: {}, problem };
  }
}
