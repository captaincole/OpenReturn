/*
 * What the chat says when a turn fails: a sentence that a person can act on, never the model
 * server's JSON, and never a blank answer.
 */
import { describe, expect, it } from "vitest";
import { runAgentTurn } from "../../../src/core/agent";
import { cadeAgent, connectCade } from "../../../src/core/cade";
import { FilingStore } from "../../../src/core/filingStore";
import { ThreadMemoryStore } from "../../../src/core/memory";
import { modelErrorText } from "../../../src/core/modelErrorText";
import type { LlmStreamChunk, ProviderId } from "../../../src/kernel/types";
import { createSqliteKernel } from "../support/sqliteKernel";

/** The words the chat shows for a turn that the model server answers with these chunks. */
async function chatErrorFor(provider: ProviderId, chunks: LlmStreamChunk[]): Promise<string> {
  const kernel = await createSqliteKernel({
    onStreamRequest: (_, emit) => chunks.forEach(emit),
  });
  await connectCade(kernel);
  const filing = await new FilingStore(kernel).createFiling(2025, "2025 Return");
  const memory = new ThreadMemoryStore(kernel.db);
  const threadId = `${filing.id}::return`;
  const { instructions, registry } = cadeAgent("return", memory, threadId);
  const turn = runAgentTurn({
    kernel,
    memory,
    registry,
    model: { provider, model: "test-model" },
    systemPrompt: instructions,
    threadId,
    conversation: "return",
    ctx: { filingId: filing.id, taxYear: 2025, userId: filing.ownerId },
    userText: "Hello",
  });
  return turn.then(() => "no error", modelErrorText);
}

/* As the kernel reports a refusal (src-tauri/src/llm_proxy.rs): it cuts the body at 400 characters. */
const refusal = (status: number, body: unknown): LlmStreamChunk => ({
  type: "error",
  message: `Provider returned HTTP ${status}: ${(typeof body === "string" ? body : JSON.stringify(body)).slice(0, 400)}`,
});
const problem = (type: string, message: string) => ({
  type: "error",
  error: { type, message },
  request_id: "req_1",
});

describe("a chat turn that the model server refuses", () => {
  it.each([
    ["a bad key", 401, "authentication_error", "invalid x-api-key", /did not accept the API key/],
    ["an unknown model", 404, "not_found_error", "model: test-model", /does not know this model/],
    ["a used-up quota", 429, "insufficient_quota", "You exceeded your quota", /no credit left/],
    ["no credit", 400, "invalid_request_error", "Your credit balance is too low", /no credit left/],
    ["a long chat", 400, "invalid_request_error", "prompt is too long: 9 > 8", /is too large for/],
    ["a request over the limit", 429, "tokens", "Request too large for gpt-5", /is too large for/],
  ])("says what to do about %s", async (_, status, type, message, words) => {
    const shown = await chatErrorFor("anthropic", [refusal(status, problem(type, message))]);
    expect(shown).toMatch(words);
    expect(shown).not.toMatch(/[{}]|HTTP|_error|x-api-key/);
  });

  /* Google sends its JSON with line breaks, and refuses a bad key with 400 or 403. */
  const google = (code: number, status: string, message: string, reason?: string) =>
    JSON.stringify(
      { error: { code, message, status, ...(reason ? { details: [{ reason }] } : {}) } },
      null,
      2,
    );
  const badKey = "API key not valid. Please pass a valid API key.";
  it.each([
    ["by its sentence", 400, google(400, "INVALID_ARGUMENT", badKey)],
    [
      "by its code",
      400,
      google(400, "INVALID_ARGUMENT", "API key expired. Please renew it.", "API_KEY_INVALID"),
    ],
    ["without permission", 403, google(403, "PERMISSION_DENIED", "The caller is not allowed.")],
  ])("says that Gemini did not accept the key: %s", async (_, status, body) => {
    expect(await chatErrorFor("google", [refusal(status, body)])).toBe(
      "The model server did not accept the API key. Check the key in Settings.",
    );
  });

  it("does not blame the key when Gemini refuses a request that talks about keys", async () => {
    const words = 'Bad text: "API_KEY_INVALID", "PERMISSION_DENIED", "API key not valid"';
    const body = google(400, "INVALID_ARGUMENT", words);
    expect(await chatErrorFor("google", [refusal(400, body)])).toBe(
      `The model server refused the request (HTTP 400). It said: ${words}`,
    );
  });

  const long = "tools.0: ".repeat(60);
  it.each([
    [
      "a rate limit",
      429,
      problem("rate_limit_error", "Try again in 7h12m."),
      "You reached the model provider's limit for now. Try again later. It said: Try again in 7h12m.",
    ],
    [
      "a server out of memory",
      500,
      { error: 'model "a" needs more memory' },
      'The model server has a problem of its own (HTTP 500). Try again in a few minutes. It said: model "a" needs more memory',
    ],
    [
      "a refusal that quotes the chat",
      400,
      problem("invalid_request_error", "Bad text: I have a credit balance"),
      "The model server refused the request (HTTP 400). It said: Bad text: I have a credit balance",
    ],
    [
      "a body that the kernel cut",
      400,
      { error: { message: long } },
      `The model server refused the request (HTTP 400). It said: ${long.slice(0, 400 - '{"error":{"message":"'.length)}`,
    ],
    [
      "a body that is not JSON",
      502,
      "<html>Bad gateway</html>",
      "The model server has a problem of its own (HTTP 502). Try again in a few minutes.",
    ],
  ])("gives the server's sentence, not its JSON, for %s", async (_, status, body, words) => {
    expect(await chatErrorFor("openai", [refusal(status, body)])).toBe(words);
  });
});

describe("a chat turn that breaks off", () => {
  it("says that the connection broke", async () => {
    const shown = await chatErrorFor("anthropic", [
      { type: "status", status: 200 },
      { type: "error", message: "error decoding response body" },
    ]);
    expect(shown).toMatch(/^The connection to the model server broke/);
  });

  const overloaded = JSON.stringify({ error: { type: "server_error", message: "Overloaded" } });
  it.each([
    [
      "Claude's",
      "anthropic",
      `data: ${JSON.stringify(problem("overloaded_error", "Overloaded"))}\n\n`,
    ],
    [
      "Claude's last line with no line break",
      "anthropic",
      `data: ${JSON.stringify(problem("overloaded_error", "Overloaded"))}`,
    ],
    ["a line", "openai", `data: ${overloaded}\n\n`],
    ["a plain sentence", "openai", 'data: {"error":"Overloaded"}\n\n'],
    ["a last line with no line break", "openai", `data: ${overloaded}`],
    ["bare JSON", "openai", `${overloaded}\n`],
    ["a list", "openai", `data: [${overloaded}]\n\n`],
    ["the second in a list", "openai", `data: [{"choices":[]},${overloaded}]\n\n`],
    ["Gemini's", "google", 'data: {"error":{"code":503,"message":"Overloaded"}}\n\n'],
    ["Gemini's plain sentence", "google", 'data: {"error":"Overloaded"}\n\n'],
    ["Gemini's, with no sentence", "google", 'data: {"error":{"status":"Overloaded"}}\n\n'],
  ] as const)("shows a reason in the stream, not a blank answer: %s", async (_, from, chunk) => {
    const shown = await chatErrorFor(from, [
      { type: "status", status: 200 },
      { type: "data", chunk },
      { type: "done" },
    ]);
    expect(shown).toBe("The provider stopped the answer: Overloaded");
  });

  it("skips an empty list, and goes on with the answer", async () => {
    const answer = JSON.stringify({
      choices: [{ delta: { content: "Hi" }, finish_reason: "stop" }],
    });
    const shown = await chatErrorFor("openai", [
      { type: "status", status: 200 },
      { type: "data", chunk: `data: []\n\ndata: ${answer}\n\n` },
      { type: "done" },
    ]);
    expect(shown).toBe("no error");
  });
});
