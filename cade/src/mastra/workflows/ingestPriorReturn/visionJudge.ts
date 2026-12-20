/*
 * Stateless vision judge helper (same pattern as canon/src/mastra/judge.ts):
 * one request with strict structured output, no memory, no tools, and no
 * second structuring pass — reliable on both Anthropic/Google and local Gemma 4.
 */

import { Agent } from "@mastra/core/agent";
import type { z } from "zod";
import { modelFor, reasoningOptions } from "../../models";
import { requireVisionAllowed } from "../../redact/attachments";

/* High ceiling so thinking/reasoning models reading multi-page scans never truncate JSON output. */
const MAX_OUTPUT_TOKENS = 16_384;

export interface VisionJudgeResult<Output> {
  output: Output;
  inputTokens: number;
  outputTokens: number;
}

export async function runVisionJudge<Schema extends z.ZodType>(
  id: string,
  instructions: string,
  messages: Array<{ role: "user"; content: unknown }>,
  schema: Schema,
): Promise<VisionJudgeResult<z.infer<Schema>>> {
  /* The import's only model call: with ID redaction on, no page or PDF reaches it. */
  requireVisionAllowed();
  const agent = new Agent({
    id,
    name: id,
    instructions,
    model: modelFor("cade"),
  });

  const result = await agent.generate(messages as never, {
    structuredOutput: { schema, errorStrategy: "strict" },
    providerOptions: {
      anthropic: { structuredOutputMode: "outputFormat" },
      ...reasoningOptions("cade"),
    },
    modelSettings: { maxOutputTokens: MAX_OUTPUT_TOKENS },
  });

  const obj = (result as { object?: unknown }).object;
  if (!obj) throw new Error(`${id}: model returned no structured output`);
  const usage = result.totalUsage ?? result.usage;
  return {
    output: schema.parse(obj) as z.infer<Schema>,
    inputTokens: usage?.inputTokens ?? 0,
    outputTokens: usage?.outputTokens ?? 0,
  };
}
