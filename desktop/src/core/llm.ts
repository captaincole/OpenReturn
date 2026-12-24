/*
 * Thin, Mastra-free LLM client over DesktopKernel.llm (LlmTransport).
 * Supports Anthropic, OpenAI / Ollama (OpenAI-compatible), and Google Gemini.
 *
 * On desktop (Tauri v2), requests flow through Rust's reqwest + OS Keychain proxy:
 * API keys are injected in Rust and NEVER touch WebView JavaScript memory.
 */

import { z } from "zod";
import type { LlmTransport, ProviderId } from "../kernel/types";
import {
  askForTool,
  isForcedToolRefusal,
  refusesForcedToolUse,
  rememberForcedToolRefusal,
} from "./forcedToolUse";
import { zodToParameters, type ToolJsonSchema } from "./tools";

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
function isOpenAiCompatible(provider: ProviderId): boolean {
  return provider === "openai" || provider === "ollama" || provider === "custom";
}

/** The keychain entry whose key Rust adds to the request. Ollama needs none. */
function keychainProviderFor(provider: ProviderId): ProviderId | undefined {
  return provider === "ollama" ? undefined : provider;
}

function reasoningField(config: ModelConfig): { reasoning_effort?: string } {
  return config.reasoningEffort ? { reasoning_effort: config.reasoningEffort } : {};
}

export interface LlmToolCall {
  id: string;
  name: string;
  arguments: Record<string, unknown>;
}

export interface LlmAttachment {
  filename: string;
  mimeType: string;
  /** Raw base64 (without data: prefix) — PDF for Anthropic, or PNG pages for OpenAI/Ollama. */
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

function defaultEndpoint(config: ModelConfig): string {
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

/** Formats internal messages for Anthropic's /v1/messages API (with native PDF & image blocks). */
function toAnthropicMessages(messages: LlmMessage[]): unknown[] {
  const out: unknown[] = [];
  for (const msg of messages) {
    if (msg.role === "user") {
      if (msg.attachment && msg.attachment.base64Pages.length > 0) {
        const blocks: unknown[] = [];
        if (msg.attachment.isPdfNative) {
          blocks.push({
            type: "document",
            source: {
              type: "base64",
              media_type: "application/pdf",
              data: msg.attachment.base64Pages[0],
            },
            /* A later question about the same file reads it from the provider's cache. */
            cache_control: { type: "ephemeral" },
          });
        } else {
          for (const page of msg.attachment.base64Pages) {
            blocks.push({
              type: "image",
              source: { type: "base64", media_type: msg.attachment.mimeType, data: page },
            });
          }
        }
        blocks.push({ type: "text", text: msg.content });
        out.push({ role: "user", content: blocks });
      } else {
        out.push({ role: "user", content: msg.content });
      }
    } else if (msg.role === "assistant") {
      const blocks: unknown[] = [];
      if (msg.content) blocks.push({ type: "text", text: msg.content });
      for (const tc of msg.toolCalls ?? []) {
        blocks.push({ type: "tool_use", id: tc.id, name: tc.name, input: tc.arguments });
      }
      out.push({ role: "assistant", content: blocks });
    } else if (msg.role === "tool") {
      out.push({
        role: "user",
        content: [
          {
            type: "tool_result",
            tool_use_id: msg.toolCallId ?? "tool-call",
            content: msg.content,
          },
        ],
      });
    }
  }
  return out;
}

/** Formats internal messages for OpenAI / Ollama /v1/chat/completions API (with rasterized PNG pages). */
function toOpenAiMessages(system: string, messages: LlmMessage[]): unknown[] {
  const out: unknown[] = [{ role: "system", content: system }];
  for (const msg of messages) {
    if (msg.role === "user") {
      if (msg.attachment && msg.attachment.base64Pages.length > 0) {
        const parts: unknown[] = [{ type: "text", text: msg.content }];
        for (const page of msg.attachment.base64Pages) {
          parts.push({
            type: "image_url",
            image_url: { url: `data:${msg.attachment.mimeType};base64,${page}` },
          });
        }
        out.push({ role: "user", content: parts });
      } else {
        out.push({ role: "user", content: msg.content });
      }
    } else if (msg.role === "assistant") {
      out.push({
        role: "assistant",
        content: msg.content || null,
        ...(msg.toolCalls && msg.toolCalls.length > 0
          ? {
              tool_calls: msg.toolCalls.map((tc) => ({
                id: tc.id,
                type: "function",
                function: { name: tc.name, arguments: JSON.stringify(tc.arguments) },
              })),
            }
          : {}),
      });
    } else if (msg.role === "tool") {
      out.push({
        role: "tool",
        tool_call_id: msg.toolCallId ?? "tool-call",
        content: msg.content,
      });
    }
  }
  return out;
}

/** A server that fails after its first words sends the reason as a line of the stream. */
function stoppedAnswer(error: unknown): string {
  const { message, type } = Object(error) as Record<string, unknown>;
  const reason = [error, message, type].find((part) => part && typeof part === "string");
  return `The provider stopped the answer: ${String(reason ?? "unknown error")}`;
}

/** Streams a single LLM turn (text + tool calls) over LlmTransport. */
export async function streamModelTurn(args: {
  transport: LlmTransport;
  config: ModelConfig;
  system: string;
  messages: LlmMessage[];
  tools: ToolJsonSchema[];
  /** The model must answer with this tool, not with words. */
  requiredTool?: string;
  onEvent?: (event: StreamEvent) => void;
  signal?: AbortSignal;
}): Promise<LlmTurnResult> {
  const { transport, config, system, messages, tools, requiredTool, onEvent, signal } = args;
  /*
   * The newer Claude models think before they answer, and the thinking counts toward this
   * limit. With 4096 a hard question used the whole limit on thinking and the answer came
   * back empty. A local server keeps the small default: its models have small limits.
   */
  const defaultMaxTokens = config.provider === "anthropic" ? 16000 : 4096;
  const maxTokens = config.maxOutputTokens ?? defaultMaxTokens;

  if (config.provider === "anthropic") {
    return streamAnthropic({
      transport,
      config,
      system,
      messages,
      tools,
      requiredTool,
      maxTokens,
      onEvent,
      signal,
    });
  }
  if (isOpenAiCompatible(config.provider)) {
    return streamOpenAiCompatible({
      transport,
      config,
      system,
      messages,
      tools,
      requiredTool,
      maxTokens,
      onEvent,
      signal,
    });
  }
  throw new Error(`Streaming not yet implemented for provider "${config.provider}" in spike.`);
}

/* Claude counts the tokens it read from its cache, and wrote to it, apart from the others. */
function claudeInputTokens(usage: Record<string, unknown> | undefined): number {
  const counts = [
    usage?.input_tokens,
    usage?.cache_read_input_tokens,
    usage?.cache_creation_input_tokens,
  ];
  return counts.reduce<number>((sum, count) => sum + (typeof count === "number" ? count : 0), 0);
}

async function streamAnthropic(args: {
  transport: LlmTransport;
  config: ModelConfig;
  system: string;
  messages: LlmMessage[];
  tools: ToolJsonSchema[];
  requiredTool?: string;
  maxTokens: number;
  onEvent?: (event: StreamEvent) => void;
  signal?: AbortSignal;
}): Promise<LlmTurnResult> {
  const payload = {
    model: args.config.model,
    max_tokens: args.maxTokens,
    stream: true,
    system: args.system,
    messages: toAnthropicMessages(args.messages),
    ...(args.tools.length > 0
      ? {
          tools: args.tools.map((tool) => ({
            name: tool.name,
            description: tool.description,
            input_schema: tool.parameters,
          })),
        }
      : {}),
    ...(args.requiredTool ? { tool_choice: { type: "tool", name: args.requiredTool } } : {}),
  };

  let text = "";
  const toolCalls: LlmToolCall[] = [];
  const activeTools = new Map<number, { id: string; name: string; json: string }>();
  let lineBuffer = "";
  let streamError: string | null = null;
  let stopReason: string | undefined;
  let usage: TokenUsage | undefined;

  await args.transport.streamRequest(
    {
      provider: "anthropic",
      url: defaultEndpoint(args.config),
      headers: {
        "content-type": "application/json",
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify(payload),
      keychainProvider: "anthropic",
    },
    (event) => {
      if (event.type === "error") {
        streamError = event.message;
        return;
      }
      if (event.type !== "data") return;
      lineBuffer += event.chunk;
      const lines = lineBuffer.split("\n");
      lineBuffer = lines.pop() ?? "";
      for (const raw of lines) {
        const line = raw.trim();
        if (!line.startsWith("data:")) continue;
        const data = line.slice(5).trim();
        if (!data || data === "[DONE]") continue;
        try {
          const parsed = JSON.parse(data) as Record<string, unknown>;
          const type = parsed.type;
          if (type === "message_start") {
            const message = parsed.message as { usage?: Record<string, unknown> } | undefined;
            usage = { input: claudeInputTokens(message?.usage), output: 0 };
          } else if (type === "content_block_start") {
            const block = parsed.content_block as Record<string, unknown>;
            if (block?.type === "tool_use") {
              activeTools.set(Number(parsed.index), {
                id: String(block.id),
                name: String(block.name),
                json: "",
              });
            }
          } else if (type === "content_block_delta") {
            const delta = parsed.delta as Record<string, unknown>;
            if (delta?.type === "text_delta" && typeof delta.text === "string") {
              text += delta.text;
              args.onEvent?.({ type: "text-delta", delta: delta.text });
            } else if (
              delta?.type === "input_json_delta" &&
              typeof delta.partial_json === "string"
            ) {
              const entry = activeTools.get(Number(parsed.index));
              if (entry) entry.json += delta.partial_json;
            }
          } else if (type === "content_block_stop") {
            const entry = activeTools.get(Number(parsed.index));
            if (entry) {
              const parsedArgs = entry.json
                ? (JSON.parse(entry.json) as Record<string, unknown>)
                : {};
              const toolCall: LlmToolCall = {
                id: entry.id,
                name: entry.name,
                arguments: parsedArgs,
              };
              toolCalls.push(toolCall);
              args.onEvent?.({ type: "tool-call", toolCall });
              activeTools.delete(Number(parsed.index));
            }
          } else if (type === "message_delta") {
            const delta = parsed.delta as Record<string, unknown> | undefined;
            if (typeof delta?.stop_reason === "string") stopReason = delta.stop_reason;
            const written = (parsed.usage as Record<string, unknown> | undefined)?.output_tokens;
            if (typeof written === "number") usage = { input: usage?.input ?? 0, output: written };
          } else if (type === "error") {
            streamError = stoppedAnswer(parsed.error);
          }
        } catch {
          /* Ignore keep-alive or malformed partial SSE comments */
        }
      }
    },
    args.signal,
  );

  if (streamError) throw new Error(streamError);
  return { text, toolCalls, stopReason, usage };
}

async function streamOpenAiCompatible(args: {
  transport: LlmTransport;
  config: ModelConfig;
  system: string;
  messages: LlmMessage[];
  tools: ToolJsonSchema[];
  requiredTool?: string;
  maxTokens: number;
  onEvent?: (event: StreamEvent) => void;
  signal?: AbortSignal;
}): Promise<LlmTurnResult> {
  const payload = {
    model: args.config.model,
    max_tokens: args.maxTokens,
    stream: true,
    /* A custom server may refuse a field it does not know, so only these two get it. */
    ...(args.config.provider === "custom" ? {} : { stream_options: { include_usage: true } }),
    ...reasoningField(args.config),
    messages: toOpenAiMessages(args.system, args.messages),
    ...(args.tools.length > 0
      ? {
          tools: args.tools.map((tool) => ({
            type: "function",
            function: {
              name: tool.name,
              description: tool.description,
              parameters: tool.parameters,
            },
          })),
        }
      : {}),
    /* Ollama's chat API does not take tool_choice; the prompt alone asks for the tool there. */
    ...(args.requiredTool && args.config.provider !== "ollama"
      ? { tool_choice: { type: "function", function: { name: args.requiredTool } } }
      : {}),
  };

  let text = "";
  const activeTools = new Map<number, { id: string; name: string; json: string }>();
  let lineBuffer = "";
  let streamError: string | null = null;
  let usage: TokenUsage | undefined;

  await args.transport.streamRequest(
    {
      provider: args.config.provider,
      url: defaultEndpoint(args.config),
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
      keychainProvider: keychainProviderFor(args.config.provider),
    },
    (event) => {
      if (event.type === "error") {
        streamError = event.message;
        return;
      }
      /* The last line may come without its line break. */
      lineBuffer += event.type === "data" ? event.chunk : "\n";
      const lines = lineBuffer.split("\n");
      lineBuffer = lines.pop() ?? "";
      for (const raw of lines) {
        /* Some servers send an error as bare JSON, or in a list. */
        const data = raw.trim().replace(/^data:/, "");
        try {
          const [parsed] = [JSON.parse(data)].flat() as {
            error?: unknown;
            usage?: { prompt_tokens?: number; completion_tokens?: number } | null;
            choices?: Array<{
              delta?: {
                content?: string;
                tool_calls?: Array<{
                  index: number;
                  id?: string;
                  function?: { name?: string; arguments?: string };
                }>;
              };
            }>;
          }[];
          if (parsed.error) streamError = stoppedAnswer(parsed.error);
          if (parsed.usage)
            usage = {
              input: parsed.usage.prompt_tokens ?? 0,
              output: parsed.usage.completion_tokens ?? 0,
            };
          const delta = parsed.choices?.[0]?.delta;
          if (!delta) continue;
          if (typeof delta.content === "string" && delta.content.length > 0) {
            text += delta.content;
            args.onEvent?.({ type: "text-delta", delta: delta.content });
          }
          for (const tc of delta.tool_calls ?? []) {
            const existing = activeTools.get(tc.index) ?? {
              id: tc.id ?? `call-${tc.index}`,
              name: "",
              json: "",
            };
            if (tc.id) existing.id = tc.id;
            if (tc.function?.name) existing.name += tc.function.name;
            if (tc.function?.arguments) existing.json += tc.function.arguments;
            activeTools.set(tc.index, existing);
          }
        } catch {
          /* Ignore keep-alives and "[DONE]" */
        }
      }
    },
    args.signal,
  );

  if (streamError) throw new Error(streamError);

  const toolCalls: LlmToolCall[] = [];
  for (const [, entry] of Array.from(activeTools.entries()).sort(
    (left, right) => left[0] - right[0],
  )) {
    const parsedArgs = entry.json ? (JSON.parse(entry.json) as Record<string, unknown>) : {};
    const toolCall: LlmToolCall = { id: entry.id, name: entry.name, arguments: parsedArgs };
    toolCalls.push(toolCall);
    args.onEvent?.({ type: "tool-call", toolCall });
  }
  return { text, toolCalls, usage };
}

const STRUCTURED_TOOL = "structured_output";

/**
 * Replaces Canon's judge.ts (`agent.generate(..., { structuredOutput })`):
 * One no-tool structured JSON call validated strictly by Zod.
 */
export async function generateStructured<S extends z.ZodType>(args: {
  transport: LlmTransport;
  config: ModelConfig;
  system: string;
  prompt: string;
  schema: S;
  signal?: AbortSignal;
}): Promise<z.infer<S>> {
  const schemaJson = zodToParameters(args.schema);

  if (args.config.provider === "anthropic") {
    const model = args.config.model;
    const send = (forced: boolean) =>
      args.transport.jsonRequest(
        {
          provider: "anthropic",
          url: defaultEndpoint(args.config),
          headers: {
            "content-type": "application/json",
            "anthropic-version": "2023-06-01",
          },
          body: JSON.stringify({
            model,
            max_tokens: args.config.maxOutputTokens ?? 2048,
            system: args.system,
            messages: [
              {
                role: "user",
                content: forced ? args.prompt : `${args.prompt}\n\n${askForTool(STRUCTURED_TOOL)}`,
              },
            ],
            tools: [
              {
                name: STRUCTURED_TOOL,
                description: "Return the structured JSON response matching the schema.",
                input_schema: schemaJson,
              },
            ],
            ...(forced ? { tool_choice: { type: "tool", name: STRUCTURED_TOOL } } : {}),
          }),
          keychainProvider: "anthropic",
        },
        args.signal,
      );
    /* Forced where the model allows it; a model that refuses is asked in words. */
    const firstTry = await send(!refusesForcedToolUse(model));
    const refused = firstTry.status === 400 && isForcedToolRefusal(firstTry.body);
    if (refused) rememberForcedToolRefusal(model);
    const res = refused ? await send(false) : firstTry;
    if (res.status < 200 || res.status >= 300) {
      throw new Error(`Anthropic judge failed (${res.status}): ${res.body.slice(0, 300)}`);
    }
    const parsed = JSON.parse(res.body) as {
      content?: Array<{ type: string; input?: unknown; text?: string }>;
    };
    const toolBlock = parsed.content?.find((block) => block.type === "tool_use");
    if (toolBlock?.input !== undefined) return args.schema.parse(toolBlock.input);
    const textBlock = parsed.content?.find((block) => block.type === "text");
    if (textBlock?.text) return args.schema.parse(JSON.parse(textBlock.text));
    throw new Error("Anthropic judge returned no structured output");
  }

  /* OpenAI / Ollama structured JSON response */
  const res = await args.transport.jsonRequest(
    {
      provider: args.config.provider,
      url: defaultEndpoint(args.config),
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        model: args.config.model,
        max_tokens: args.config.maxOutputTokens ?? 2048,
        ...reasoningField(args.config),
        messages: [
          {
            role: "system",
            content: `${args.system}\n\nRespond ONLY with valid JSON matching this schema:\n${JSON.stringify(schemaJson)}`,
          },
          { role: "user", content: args.prompt },
        ],
        response_format: { type: "json_object" },
      }),
      keychainProvider: keychainProviderFor(args.config.provider),
    },
    args.signal,
  );
  if (res.status < 200 || res.status >= 300) {
    throw new Error(`Judge failed (${res.status}): ${res.body.slice(0, 300)}`);
  }
  const parsed = JSON.parse(res.body) as { choices?: Array<{ message?: { content?: string } }> };
  const raw = parsed.choices?.[0]?.message?.content;
  if (!raw) throw new Error("Judge returned empty response");
  return args.schema.parse(JSON.parse(raw));
}
