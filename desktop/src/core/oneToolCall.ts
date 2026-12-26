/*
 * One model call that must answer with one tool: the file goes in, the tool's
 * arguments come out. The caller checks the arguments against its own schema.
 */
import type { DesktopKernel } from "../kernel/types";
import {
  askForTool,
  isForcedToolRefusal,
  refusesForcedToolUse,
  rememberForcedToolRefusal,
} from "./forcedToolUse";
import { streamModelTurn, type LlmAttachment, type LlmTurnResult, type ModelConfig } from "./llm";
import type { ToolJsonSchema } from "./tools";
import { traceLoneCall } from "./trace";

/* Cade's own limit for a reader call: a 20-trade 1099-B is about 4,300 tokens. */
const READ_MAX_OUTPUT_TOKENS = 8192;

type OneToolArgs = {
  kernel: DesktopKernel;
  model: ModelConfig;
  system: string;
  prompt: string;
  attachment: LlmAttachment;
  tool: ToolJsonSchema;
};

function askOnce(args: OneToolArgs, forced: boolean, prompt: string): Promise<LlmTurnResult> {
  const read = () =>
    streamModelTurn({
      transport: args.kernel.llm,
      config: { ...args.model, maxOutputTokens: READ_MAX_OUTPUT_TOKENS },
      system: args.system,
      messages: [{ role: "user", content: prompt, attachment: args.attachment }],
      tools: [args.tool],
      requiredTool: forced ? args.tool.name : undefined,
    });
  return traceLoneCall(args.kernel.db, `read: ${args.tool.name}`, read, (turn) => turn.usage);
}

/** Forces the tool where the model allows it, and asks for it in words where it does not. */
async function askForcedIfAllowed(args: OneToolArgs): Promise<LlmTurnResult> {
  const inWords = `${args.prompt}\n\n${askForTool(args.tool.name)}`;
  if (refusesForcedToolUse(args.model.model)) return askOnce(args, false, inWords);
  try {
    return await askOnce(args, true, args.prompt);
  } catch (err) {
    if (!isForcedToolRefusal(err instanceof Error ? err.message : String(err))) throw err;
    rememberForcedToolRefusal(args.model.model);
    return askOnce(args, false, inWords);
  }
}

export async function callOneTool(args: OneToolArgs): Promise<Record<string, unknown>> {
  const toolCallOf = (result: LlmTurnResult) =>
    result.toolCalls.find((call) => call.name === args.tool.name && !call.problem);

  const first = await askForcedIfAllowed(args);
  const firstCall = toolCallOf(first);
  if (firstCall) return firstCall.arguments;

  /* A model that is not forced can answer in words. It gets one more request. */
  const second = await askOnce(args, false, `${args.prompt}\n\n${askForTool(args.tool.name)}`);
  const secondCall = toolCallOf(second);
  if (secondCall) return secondCall.arguments;

  if (second.stopReason === "max_tokens") {
    throw new Error("The reading was longer than the model's answer limit, so it was cut off.");
  }
  const words = second.text.trim().slice(0, 240);
  const why = second.stopReason ? ` The model stopped with "${second.stopReason}".` : "";
  throw new Error(
    `The model did not return a reading.${why}${words ? ` It said: "${words}"` : ""}`,
  );
}
