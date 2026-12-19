/*
 * One model call that must answer with one tool: the file goes in, the tool's
 * arguments come out. The caller checks the arguments against its own schema.
 */
import type { DesktopKernel } from "../kernel/types";
import { streamModelTurn, type LlmAttachment, type ModelConfig } from "./llm";
import type { ToolJsonSchema } from "./tools";

/* Cade's own limit for a reader call: a 20-trade 1099-B is about 4,300 tokens. */
const READ_MAX_OUTPUT_TOKENS = 8192;

export async function callOneTool(args: {
  kernel: DesktopKernel;
  model: ModelConfig;
  system: string;
  prompt: string;
  attachment: LlmAttachment;
  tool: ToolJsonSchema;
}): Promise<Record<string, unknown>> {
  const result = await streamModelTurn({
    transport: args.kernel.llm,
    config: { ...args.model, maxOutputTokens: READ_MAX_OUTPUT_TOKENS },
    system: args.system,
    messages: [{ role: "user", content: args.prompt, attachment: args.attachment }],
    tools: [args.tool],
    requiredTool: args.tool.name,
  });
  const call = result.toolCalls.find((candidate) => candidate.name === args.tool.name);
  if (!call) {
    const words = result.text.trim().slice(0, 240);
    throw new Error(
      `The model answered in words and did not return a reading.${words ? ` It said: "${words}"` : ""}`,
    );
  }
  return call.arguments;
}
