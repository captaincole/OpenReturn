/*
 * One streamed turn of a model: words and tool calls, from Claude or from any server that
 * speaks the OpenAI chat completions API (OpenAI, Ollama, a custom one).
 */
import { streamClaude } from "./llmClaude";
import { streamOpenAiCompatible } from "./llmOpenAi";
import { isOpenAiCompatible, type LlmTurnResult, type StreamRequest } from "./llmTypes";
import { isReadHere, stopIfReadHere } from "./readHere";

export * from "./llmTypes";

/*
 * The newer Claude models think before they answer, and the thinking counts toward this
 * limit. With 4096 a hard question used the whole limit on thinking and the answer came
 * back empty. The other servers get Cade's own limit: a 20-trade 1099-B is about 4,300 tokens.
 */
const CLAUDE_MAX_TOKENS = 16_000;
const OTHER_MAX_TOKENS = 8192;

export async function streamModelTurn(
  args: Omit<StreamRequest, "maxTokens" | "system"> & {
    system: string | string[];
    userId?: string;
  },
): Promise<LlmTurnResult> {
  const { userId, signal } = args;
  let system = [args.system].flat();
  let { messages } = args;
  if (isReadHere()) {
    if (!userId) stopIfReadHere("This");
    const { redacted } = await import("./redactRequest");
    ({ system, messages } = await redacted({ system, messages, userId: userId!, signal }));
  }
  signal?.throwIfAborted();
  const request = { ...args, system: system.join("\n\n"), messages };
  const { provider, maxOutputTokens } = request.config;
  if (provider === "anthropic")
    return streamClaude({ ...request, maxTokens: maxOutputTokens ?? CLAUDE_MAX_TOKENS });
  if (isOpenAiCompatible(provider))
    return streamOpenAiCompatible({ ...request, maxTokens: maxOutputTokens ?? OTHER_MAX_TOKENS });
  throw new Error(`The app cannot stream an answer from "${provider}".`);
}
