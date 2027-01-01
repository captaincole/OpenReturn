/* The model client: what it sends, and how it reads an answer that arrives in odd pieces. */
import { describe, expect, it } from "vitest";
import { z } from "zod";
import { askStructured } from "../../../src/core/askStructured";
import { streamModelTurn, type LlmMessage, type ModelConfig } from "../../../src/core/llm";
import type { LlmTransport } from "../../../src/kernel/types";

const CLAUDE: ModelConfig = { provider: "anthropic", model: "test" };
const GOOGLE: ModelConfig = { provider: "google", model: "gemini-helium" };
const OLLAMA: ModelConfig = { provider: "ollama", model: "test" };
const line = (event: unknown) => `data: ${JSON.stringify(event)}\n\n`;

async function ask(config: ModelConfig, chunks: string[], messages: LlmMessage[] = []) {
  let sent: { messages: { role: string; content: unknown }[] } = { messages: [] };
  const transport: LlmTransport = {
    async streamRequest(request, onChunk) {
      sent = JSON.parse(request.body);
      chunks.forEach((chunk) => onChunk({ type: "data", chunk }));
    },
    jsonRequest: () => Promise.reject(new Error("not used")),
  };
  const result = await streamModelTurn({ transport, config, system: "", messages, tools: [] });
  return { result, sent };
}

const claudeCalls = (name: string, json: string) => [
  line({
    type: "content_block_start",
    index: 0,
    content_block: { type: "tool_use", id: "t", name },
  }),
  line({
    type: "content_block_delta",
    index: 0,
    delta: { type: "input_json_delta", partial_json: json },
  }),
  line({ type: "content_block_stop", index: 0 }),
];

describe("the tools of one turn", () => {
  const call = (id: string) => ({ id, name: "add", arguments: {} });
  const result = (toolCallId: string): LlmMessage => ({ role: "tool", content: "3", toolCallId });

  it("go back to Claude in one message, as he called them", async () => {
    const { sent } = await ask(
      CLAUDE,
      [],
      [
        { role: "user", content: "Add" },
        { role: "assistant", content: "", toolCalls: [call("a"), call("b")] },
        result("a"),
        result("b"),
        { role: "assistant", content: "", toolCalls: [call("c")] },
        result("c"),
      ],
    );
    expect(sent.messages.map((message) => message.role)).toEqual([
      "user",
      "assistant",
      "user",
      "assistant",
      "user",
    ]);
    expect(sent.messages[2].content).toMatchObject([{ tool_use_id: "a" }, { tool_use_id: "b" }]);
    expect(sent.messages[4].content).toMatchObject([{ tool_use_id: "c" }]);
  });

  it("keep a call whose arguments were cut off, with the reason", async () => {
    const claude = await ask(CLAUDE, claudeCalls("add", '{"left": 1, "ri'));
    const ollama = await ask(OLLAMA, [
      line({
        choices: [
          {
            delta: {
              tool_calls: [{ index: 0, id: "t", function: { name: "add", arguments: '{"l' } }],
            },
            finish_reason: "length",
          },
        ],
      }),
    ]);
    for (const { result } of [claude, ollama])
      expect(result.toolCalls).toMatchObject([
        { name: "add", arguments: {}, problem: expect.stringContaining("not complete") },
      ]);
    expect(ollama.result.stopReason).toBe("max_tokens");
  });
});

describe("an answer in pieces", () => {
  const says = (text: string) =>
    line({ type: "content_block_delta", index: 0, delta: { type: "text_delta", text } });

  it("is whole, also when the last line has no end", async () => {
    const all = (says("Your refund ") + says("is $585.")).trimEnd();
    const pieces = all.match(/.{1,7}/gs)!;
    expect((await ask(CLAUDE, pieces)).result.text).toBe("Your refund is $585.");
  });

  it("is whole when a server sends several pieces in one list", async () => {
    const pieces = ["One ", "two ", "three"].map((content) => ({
      choices: [{ delta: { content } }],
    }));
    const { result } = await ask(OLLAMA, [line(pieces)]);
    expect(result.text).toBe("One two three");
  });

  it("is an error when a piece cannot be read, not a shorter answer", async () => {
    await expect(ask(CLAUDE, [says("Your refund "), 'data: {"type": "content_bl'])).rejects.toThrow(
      "could not be read",
    );
  });
});

describe("Google Gemini streaming and structured output", () => {
  it("streams text without thoughts, preserves thoughtSignature, and groups tool results", async () => {
    let sentUrl = "";
    let sentBody: Record<string, unknown> = {};
    const transport: LlmTransport = {
      async streamRequest(request, onChunk) {
        sentUrl = request.url;
        sentBody = JSON.parse(request.body) as Record<string, unknown>;
        const chunks = [
          line({
            candidates: [
              {
                content: {
                  role: "model",
                  parts: [
                    { text: "internal thinking", thought: true },
                    { text: "Checking now." },
                    {
                      functionCall: { id: "fc-1", name: "add", args: { left: 2, right: 3 } },
                      thoughtSignature: "sig-xyz",
                    },
                  ],
                },
                finishReason: "STOP",
              },
            ],
            usageMetadata: {
              promptTokenCount: 100,
              candidatesTokenCount: 20,
              thoughtsTokenCount: 30,
            },
          }),
        ];
        chunks.forEach((chunk) => onChunk({ type: "data", chunk }));
      },
      jsonRequest: () => Promise.reject(new Error("not used")),
    };

    const messages: LlmMessage[] = [
      { role: "user", content: "Add 2 and 3" },
      {
        role: "assistant",
        content: "",
        toolCalls: [
          { id: "prev", name: "lookup", arguments: { id: 1 }, thoughtSignature: "sig-0" },
        ],
      },
      { role: "tool", content: '{"ok":true}', toolCallId: "prev", toolName: "lookup" },
      { role: "tool", content: "plain text", toolCallId: "prev2", toolName: "other" },
    ];
    const result = await streamModelTurn({
      transport,
      config: GOOGLE,
      system: "You are Cade.",
      messages,
      tools: [{ name: "add", description: "Add", parameters: { type: "object" } }],
      requiredTool: "add",
    });

    expect(sentUrl).toBe(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-helium:streamGenerateContent?alt=sse",
    );
    expect(sentBody).toMatchObject({
      systemInstruction: { parts: [{ text: "You are Cade." }] },
      toolConfig: { functionCallingConfig: { mode: "ANY", allowedFunctionNames: ["add"] } },
    });
    expect(sentBody.generationConfig).toBeUndefined();
    const contents = sentBody.contents as Array<{ role: string; parts: unknown[] }>;
    expect(contents.map((entry) => entry.role)).toEqual(["user", "model", "user"]);
    expect(contents[1].parts).toEqual([
      { functionCall: { name: "lookup", args: { id: 1 } }, thoughtSignature: "sig-0" },
    ]);
    expect(contents[2].parts).toEqual([
      { functionResponse: { name: "lookup", response: { ok: true } } },
      { functionResponse: { name: "other", response: { result: "plain text" } } },
    ]);
    expect(result.text).toBe("Checking now.");
    expect(result.toolCalls).toEqual([
      { id: "fc-1", name: "add", arguments: { left: 2, right: 3 }, thoughtSignature: "sig-xyz" },
    ]);
    expect(result.usage).toEqual({ input: 100, output: 50 });
    expect(result.stopReason).toBe("end_turn");
  });

  it("reads native JSON schema structured answers and PDF parts on Gemini", async () => {
    let sentBody: Record<string, unknown> = {};
    const transport: LlmTransport = {
      streamRequest: () => Promise.reject(new Error("not used")),
      async jsonRequest(request) {
        sentBody = JSON.parse(request.body) as Record<string, unknown>;
        return {
          status: 200,
          body: JSON.stringify({
            candidates: [
              {
                content: {
                  parts: [{ text: "thinking...", thought: true }, { text: '{"wages":120000}' }],
                },
                finishReason: "STOP",
              },
            ],
            usageMetadata: {
              promptTokenCount: 50,
              candidatesTokenCount: 10,
              thoughtsTokenCount: 5,
            },
          }),
        };
      },
    };
    const answer = await askStructured({
      transport,
      config: GOOGLE,
      name: "w2",
      system: "Extract wages",
      parts: [
        { type: "file", data: "JVBERi0=", mediaType: "application/pdf" },
        { type: "text", text: "Read this W-2" },
      ],
      schema: z.object({ wages: z.number() }),
    });
    expect(answer).toEqual({ output: { wages: 120000 }, usage: { input: 50, output: 15 } });
    expect(sentBody).toMatchObject({
      generationConfig: { responseMimeType: "application/json" },
      contents: [
        {
          role: "user",
          parts: [
            { inlineData: { mimeType: "application/pdf", data: "JVBERi0=" } },
            { text: "Read this W-2" },
          ],
        },
      ],
    });
    expect((sentBody.generationConfig as Record<string, unknown>).maxOutputTokens).toBeUndefined();
  });
});
