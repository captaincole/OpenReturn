/*
 * One streamed turn of a model: words and tool calls, from Claude, Google Gemini, or any server
 * that speaks the OpenAI chat completions API (OpenAI, Ollama, a custom one).
 */
import { streamClaude } from "./llmClaude";
import { streamGoogle } from "./llmGoogle";
import { streamOpenAiCompatible } from "./llmOpenAi";
import { isOpenAiCompatible, type LlmTurnResult, type StreamRequest } from "./llmTypes";

export * from "./llmTypes";

/*
 * The newer Claude models think before they answer, and the thinking counts toward this
 * limit. With 4096 a hard question used the whole limit on thinking and the answer came
 * back empty. The other servers get Cade's own limit: a 20-trade 1099-B is about 4,300 tokens.
 * Gemini's maxOutputTokens is optional, so it uses the model's native limit unless set.
 */
const CLAUDE_MAX_TOKENS = 16_000;
const OTHER_MAX_TOKENS = 8192;

export async function streamModelTurn(
  request: Omit<StreamRequest, "maxTokens">,
): Promise<LlmTurnResult> {
  const { provider, maxOutputTokens } = request.config;
  if (provider === "anthropic")
    return streamClaude({ ...request, maxTokens: maxOutputTokens ?? CLAUDE_MAX_TOKENS });
  if (provider === "google") return streamGoogle({ ...request, maxTokens: maxOutputTokens });
  if (isOpenAiCompatible(provider))
    return streamOpenAiCompatible({ ...request, maxTokens: maxOutputTokens ?? OTHER_MAX_TOKENS });
  throw new Error(`The app cannot stream an answer from "${provider}".`);
}
