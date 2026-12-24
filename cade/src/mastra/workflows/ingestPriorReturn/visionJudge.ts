/*
 * Stateless vision judge helper (same pattern as canon/src/mastra/judge.ts):
 * one request with strict structured output, no memory, no tools, and no
 * second structuring pass — reliable on both Anthropic/Google and local Gemma 4.
 * It is the import's only model call. With REDACT_IDS on it carries text only.
 */

import { Agent } from "@mastra/core/agent";
import type { z } from "zod";
import { modelFor, reasoningOptions, redactIds } from "../../models";
import { stopIfFilesRemain } from "../../redact/attachments";
import { ConsoleLogger } from "../../server/consoleLogger";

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
  stopIfFilesRemain(messages);
  const agent = new Agent({
    id,
    name: id,
    instructions,
    model: modelFor("cade"),
  });
  /* An agent of its own logs with Mastra's logger, which prints a failed request in full. */
  if (redactIds()) agent.__setLogger(new ConsoleLogger({ name: "openreturn", level: "info" }));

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
