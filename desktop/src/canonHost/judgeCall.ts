/*
 * One judge call of Canon's: a prompt goes in, an object that fits the schema comes out.
 *
 * Claude gets the schema as its native output format (output_config.format), as Canon asks
 * for on the web: with a tool call instead, Claude sometimes sends a list as a string, and
 * the review fails. Other providers get the schema in the prompt (generateStructured).
 */
import { z } from "zod";
import { generateStructured, type ModelConfig } from "../core/llm";
import { tracedTransport } from "../core/trace";
import type { DesktopKernel, LlmTransport } from "../kernel/types";
import type { JudgeRequest } from "../shims/mastra/agent";

/* The newer Claude models think first, and the thinking counts toward this limit. */
const JUDGE_MAX_TOKENS = 16_000;

/* Limits on values that the API refuses. The schema's own parse checks them after the call. */
const REFUSED_KEYWORDS = new Set([
  "$schema",
  "minimum",
  "maximum",
  "exclusiveMinimum",
  "exclusiveMaximum",
  "multipleOf",
  "maxItems",
]);

/** A Zod schema in the JSON Schema that Claude's output format takes: `anyOf` for a union, no value limits. */
export function outputFormatSchema(schema: z.ZodType): unknown {
  const convert = (node: unknown): unknown => {
    if (Array.isArray(node)) return node.map(convert);
    if (typeof node !== "object" || node === null) return node;
    return Object.fromEntries(
      Object.entries(node)
        .filter(([key]) => !REFUSED_KEYWORDS.has(key))
        .map(([key, value]) => [key === "oneOf" ? "anyOf" : key, convert(value)]),
    );
  };
  return convert(z.toJSONSchema(schema));
}

interface ClaudeAnswer {
  stop_reason?: string;
  content?: { type: string; text?: string }[];
}

async function askClaude(
  transport: LlmTransport,
  model: string,
  request: JudgeRequest,
): Promise<unknown> {
  const response = await transport.jsonRequest({
    provider: "anthropic",
    url: "https://api.anthropic.com/v1/messages",
    headers: { "content-type": "application/json", "anthropic-version": "2023-06-01" },
    body: JSON.stringify({
      model,
      max_tokens: JUDGE_MAX_TOKENS,
      system: request.system,
      messages: [{ role: "user", content: request.prompt }],
      output_config: {
        format: { type: "json_schema", schema: outputFormatSchema(request.schema) },
      },
    }),
    keychainProvider: "anthropic",
  });
  if (response.status < 200 || response.status >= 300)
    throw new Error(`${request.name} (${response.status}): ${response.body.slice(0, 300)}`);
  const answer = JSON.parse(response.body) as ClaudeAnswer;
  const text = answer.content?.find((block) => block.type === "text")?.text;
  /* With any other stop reason the text may be cut off, or not fit the schema. */
  if (!text || answer.stop_reason !== "end_turn")
    throw new Error(`${request.name}: the model stopped with "${answer.stop_reason}"`);
  return JSON.parse(text);
}

export function judgeCallWith(kernel: Pick<DesktopKernel, "llm" | "db">, config: ModelConfig) {
  return (request: JudgeRequest): Promise<unknown> => {
    const transport = tracedTransport(kernel.llm, kernel.db, `judge: ${request.name}`);
    return config.provider === "anthropic"
      ? askClaude(transport, config.model, request)
      : generateStructured({
          transport,
          config: { ...config, maxOutputTokens: JUDGE_MAX_TOKENS },
          system: request.system,
          prompt: request.prompt,
          schema: request.schema,
        });
  };
}
