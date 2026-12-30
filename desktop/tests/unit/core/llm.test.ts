/* The model client: what it sends, and how it reads an answer that arrives in odd pieces. */
import { describe, expect, it } from "vitest";
import { streamModelTurn, type LlmMessage, type ModelConfig } from "../../../src/core/llm";
import type { LlmTransport } from "../../../src/kernel/types";

const CLAUDE: ModelConfig = { provider: "anthropic", model: "test" };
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

  it("is an error when a piece cannot be read, not a shorter answer", async () => {
    await expect(ask(CLAUDE, [says("Your refund "), 'data: {"type": "content_bl'])).rejects.toThrow(
      "could not be read",
    );
  });
});
