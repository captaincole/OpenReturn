import { RequestContext } from "@mastra/core/request-context";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeAll, describe, expect, it } from "vitest";

/* The text side of REDACT_IDS: what the model is sent has tokens, never the numbers. */

const dir = mkdtempSync(path.join(tmpdir(), "openreturn-id-redactor-test-"));
process.env.APP_DB_PATH = path.join(dir, "app.db");

const filings = await import("../../../../src/mastra/db/filings");
const vault = await import("../../../../src/mastra/db/idVault");
const { IdRedactor } = await import("../../../../src/mastra/agents/idRedactor");

const scope = { userId: "owner", filingId: crypto.randomUUID() };
const requestContext = new RequestContext([["userId", scope.userId]]);
const W2_SSN = "666123456";
const ROUTING = "011000015";

const message = (id: string, role: string, parts: unknown[]) => ({
  id,
  role,
  createdAt: new Date(),
  content: { format: 2, parts },
});

/* A thread as memory replays it: an old user turn, a tool call with its result, Cade's reply. */
const history = () => [
  message("m1", "user", [
    { type: "text", text: `My wife's SSN is 666-65-4321, routing ${ROUTING}.` },
  ]),
  message("m2", "assistant", [
    {
      type: "tool-invocation",
      toolInvocation: {
        state: "result",
        toolCallId: "c1",
        toolName: "ingest-w2-structured",
        args: { employee: { ssn: W2_SSN } },
        result: { recorded: ["identity.ssn"], note: `SSN ${W2_SSN} recorded` },
      },
    },
    { type: "text", text: `Got it: your SSN ${W2_SSN} is on file.` },
  ]),
  message("m3", "user", [
    { type: "text", text: "Here is my 1099" },
    { type: "file", mimeType: "application/pdf", data: "JVBERi0xLjQ=" },
  ]),
];

const sent = (messages: unknown) => JSON.stringify(messages);

beforeAll(async () => {
  await filings.createOwnerFiling({ ...scope, taxYear: 2025 });
});

afterEach(() => {
  delete process.env.REDACT_IDS;
});

describe("IdRedactor", () => {
  it("tokenizes replayed history at each step: user text, tool args and results, replies", async () => {
    process.env.REDACT_IDS = "1";
    const out = await new IdRedactor().processInputStep({
      messages: history(),
      requestContext,
    } as never);
    const text = sent(out);
    for (const value of ["666-65-4321", W2_SSN, ROUTING]) {
      expect(text).not.toContain(value);
    }
    expect(text).toContain("My wife's SSN is [SSN-1], routing [RTN-1].");
    expect(text).toContain(`"ssn":"[SSN-2]"`);
    expect(text).toContain("your SSN [SSN-2] is on file");
    expect(await vault.valueFor(scope, "[SSN-1]")).toBe("666-65-4321");
  });

  it("gives the same numbers the same tokens on the next step", async () => {
    process.env.REDACT_IDS = "1";
    const out = await new IdRedactor().processInput({
      messages: history().slice(0, 1),
      requestContext,
    } as never);
    expect(sent(out)).toContain("My wife's SSN is [SSN-1], routing [RTN-1].");
  });

  it("withholds a replayed file without changing the stored message", async () => {
    process.env.REDACT_IDS = "1";
    const messages = history();
    const before = structuredClone(messages);
    const out = (await new IdRedactor().processInputStep({
      messages,
      requestContext,
    } as never)) as ReturnType<typeof history>;
    expect(messages).toEqual(before);
    expect(out[2].content.parts[0]).toEqual(before[2].content.parts[0]);
    expect(out[2].content.parts[1]).toMatchObject({
      type: "text",
      text: expect.stringContaining("withheld"),
    });
    expect(sent(out)).not.toContain("JVBERi0xLjQ=");
  });

  it("takes a bare reply's labels from Cade's question before it", async () => {
    process.env.REDACT_IDS = "1";
    const messages = [
      message("q1", "assistant", [
        { type: "text", text: "Great. What are your routing and account numbers?" },
      ]),
      message("a1", "user", [{ type: "text", text: "021000021 / 4455667788" }]),
    ];
    const out = (await new IdRedactor().processInputStep({
      messages,
      requestContext,
    } as never)) as typeof messages;
    expect(out[1].content.parts[0]).toEqual({ type: "text", text: "[RTN-2] / [ACCT-1]" });
  });

  it("omits a sensitive signed block and its legacy copy, preserving safe signatures", async () => {
    process.env.REDACT_IDS = "1";
    const reasoning = "The W-2 shows 666-12-3456.";
    const signed = {
      type: "reasoning",
      reasoning,
      details: [{ type: "text", text: reasoning, signature: "original-signature" }],
    };
    const safe = {
      type: "reasoning",
      reasoning: "Confirm the filing year.",
      providerMetadata: { anthropic: { signature: "keep-exactly" } },
    };
    const reply = { type: "text", text: "Thanks." };
    const original = message("r1", "assistant", [signed, safe, reply]);
    const messages = [{ ...original, content: { ...original.content, reasoning } }];
    const out = await new IdRedactor().processInputStep({ messages, requestContext } as never);
    expect(out?.[0].content.parts).toEqual([safe, reply]);
    expect(out?.[0].content.reasoning).toBeUndefined();
    expect(signed.details[0]).toEqual({
      type: "text",
      text: reasoning,
      signature: "original-signature",
    });
  });

  it("checks historical errors and raw tool inputs and removes legacy attachments", async () => {
    process.env.REDACT_IDS = "1";
    const invocation = {
      state: "output-error",
      toolCallId: "c2",
      toolName: "record-tax-facts",
      args: { ssn: "666-33-8001" },
      errorText: "Could not record SSN 666-33-8002",
      rawInput: { taxpayer: "666-33-8003" },
      result: { message: "Check SSN 666-33-8004" },
    };
    const history = message("error", "assistant", [
      { type: "tool-invocation", toolInvocation: invocation },
      { type: "error", error: { name: "Error", message: "SSN 666-33-8005" } },
    ]);
    const file = message("file", "user", []);
    const messages = [
      history,
      {
        ...file,
        content: {
          ...file.content,
          experimental_attachments: [
            { name: "SSN 666-33-8006.pdf", url: "data:application/pdf;base64,JVBERi0xLjQ=" },
          ],
        },
      },
    ];
    const out = await new IdRedactor().processInputStep({ messages, requestContext } as never);
    expect(sent(out)).not.toContain("666-33-");
    expect(sent(out)).toContain("Could not record SSN [SSN-");
    expect(sent(out)).not.toContain("experimental_attachments");
    expect(sent(out)).not.toContain("JVBERi0xLjQ=");
    expect(sent(messages)).toContain("JVBERi0xLjQ=");
  });

  it("checks the final prompt after working memory, attachment notices and tool outputs are added", async () => {
    process.env.REDACT_IDS = "1";
    const data = new Uint8Array([37, 80, 68, 70]);
    const providerOptions = {
      mastra: { modelOutput: { type: "text", value: "SSN 666-47-2008" } },
      anthropic: { cacheControl: { type: "ephemeral" } },
    };
    const prompt = [
      { role: "system", content: "Plan: confirm spouse SSN 666-47-2001" },
      {
        role: "user",
        content: [
          { type: "text", text: "[Attachment unavailable: SSN 666-47-2002.pdf]" },
          { type: "file", filename: "SSN 666-47-2003.pdf", mediaType: "application/pdf", data },
          { type: "image", image: data, mediaType: "image/png" },
        ],
      },
      {
        role: "assistant",
        content: [
          {
            type: "reasoning",
            text: "SSN 666-47-2004",
            providerOptions: { anthropic: { signature: "omit-whole-block" } },
          },
          { type: "reasoning", text: "Check SSN 666-47-2005" },
          {
            type: "tool-call",
            toolCallId: "c3",
            toolName: "record-tax-facts",
            input: { ssn: "666-47-2006" },
            providerOptions,
          },
        ],
      },
      {
        role: "tool",
        content: [
          {
            type: "tool-result",
            toolCallId: "c3",
            toolName: "record-tax-facts",
            providerOptions,
            input: { ssn: "666-47-2009" },
            output: { type: "error-json", value: { note: "Retry SSN 666-47-2007" } },
          },
        ],
      },
    ];
    const out = await new IdRedactor().processLLMRequest({ prompt, requestContext } as never);
    expect(sent(out)).not.toContain("666-47-");
    expect(sent(out)).not.toContain("omit-whole-block");
    expect(sent(out)).not.toContain("modelOutput");
    expect(sent(out)).toContain("ephemeral");
    expect(sent(out)).toContain("Plan: confirm spouse SSN [SSN-");
    expect(sent(out)).toContain("Check SSN [SSN-");
    expect(sent(out)).toContain("Retry SSN [SSN-");
    expect(sent(out)).not.toContain(JSON.stringify(data));
    expect(sent(out)).not.toContain('"type":"image"');
    expect(sent(out)).not.toContain('"type":"file"');
    expect(sent(out)).toContain("withheld");
    expect(sent(prompt)).toContain("666-47-2001");
  });

  it("tokenizes an unsigned reasoning part", async () => {
    process.env.REDACT_IDS = "1";
    const messages = [
      message("r2", "assistant", [
        {
          type: "reasoning",
          reasoning: "spouse 666-65-4321",
          details: [{ type: "text", text: "spouse 666-65-4321" }],
        },
      ]),
    ];
    const out = await new IdRedactor().processInputStep({ messages, requestContext } as never);
    expect(sent(out)).not.toContain("666-65-4321");
  });

  it("returns nothing to change when no message holds a number", async () => {
    process.env.REDACT_IDS = "1";
    const messages = [message("m1", "user", [{ type: "text", text: "hello" }])];
    expect(
      await new IdRedactor().processInputStep({ messages, requestContext } as never),
    ).toBeUndefined();
  });

  it("does nothing with REDACT_IDS off", async () => {
    process.env.REDACT_IDS = "0";
    const messages = history();
    expect(await new IdRedactor().processInputStep({ messages } as never)).toBeUndefined();
    expect(await new IdRedactor().processInput({ messages } as never)).toBe(messages);
    expect(await new IdRedactor().processLLMRequest({ prompt: [] } as never)).toBeUndefined();
  });

  it("fails closed without a user: nothing reaches the model untokenized", async () => {
    process.env.REDACT_IDS = "1";
    await expect(
      new IdRedactor().processInputStep({ messages: history() } as never),
    ).rejects.toThrow();
    await expect(new IdRedactor().processLLMRequest({ prompt: [] } as never)).rejects.toThrow();
  });
});
