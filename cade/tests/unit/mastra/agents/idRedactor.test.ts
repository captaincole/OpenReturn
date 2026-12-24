import { RequestContext } from "@mastra/core/request-context";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

/* REDACT_IDS at the processor: what the model is sent has tokens and no file, never the numbers. */

const dir = mkdtempSync(path.join(tmpdir(), "openreturn-id-redactor-test-"));
process.env.APP_DB_PATH = path.join(dir, "app.db");

const filings = await import("../../../../src/mastra/db/filings");
const vault = await import("../../../../src/mastra/db/idVault");
const { IdRedactor } = await import("../../../../src/mastra/agents/idRedactor");
const { withRedactionRules } = await import("../../../../src/mastra/agents/redaction.instructions");
const { ATTACHMENT_WITHHELD } = await import("../../../../src/mastra/redact/attachments");
const { REFUSALS } = await import("../../../../src/mastra/documents/page");

/* A new taxpayer for each test, so its tokens count from 1 whatever ran before. */
let scope: { userId: string; filingId: string };
let requestContext: RequestContext;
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

beforeEach(async () => {
  scope = { userId: crypto.randomUUID(), filingId: crypto.randomUUID() };
  requestContext = new RequestContext([["userId", scope.userId]]);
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
    expect(await vault.allValues(scope)).toContainEqual(
      expect.objectContaining({ token: "[SSN-1]", value: "666-65-4321" }),
    );
  });

  it("gives the same numbers the same tokens on the next step", async () => {
    process.env.REDACT_IDS = "1";
    await new IdRedactor().processInputStep({ messages: history(), requestContext } as never);
    /* The W-2's SSN comes first this time; numbering afresh would call it [SSN-1]. */
    const out = await new IdRedactor().processInput({
      messages: history().slice(0, 2).reverse(),
      requestContext,
    } as never);
    expect(sent(out)).toContain("My wife's SSN is [SSN-1], routing [RTN-1].");
    expect(sent(out)).toContain(`"ssn":"[SSN-2]"`);
  });

  it.each(["processInput", "processInputStep"] as const)(
    "%s puts a line where a file that can't be read was, and keeps the text typed with it",
    async (hook) => {
      process.env.REDACT_IDS = "1";
      const messages = history();
      const before = structuredClone(messages);
      /* A tripwire would end the turn: a file is no reason for one. */
      const abort = () => {
        throw new Error("the turn was aborted");
      };
      const out = (await new IdRedactor()[hook]({
        messages,
        requestContext,
        abort,
      } as never)) as ReturnType<typeof history>;
      /* The messages it was given are not edited in place: Mastra compares by identity. */
      expect(messages).toEqual(before);
      expect(out[2].content.parts).toEqual([
        before[2].content.parts[0],
        { type: "text", text: `[Document "file" was not read. ${REFUSALS.damaged}]` },
      ]);
      expect(sent(out)).not.toContain("JVBERi0xLjQ=");
    },
  );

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
    expect(out[1].content.parts[0]).toEqual({ type: "text", text: "[RTN-1] / [ACCT-1]" });
  });

  it("reads an answer against its question in the finished prompt too", async () => {
    process.env.REDACT_IDS = "1";
    const text = (role: string, said: string) => ({
      role,
      content: [{ type: "text", text: said }],
    });
    const prompt = [text("assistant", "Which county do you live in?"), text("user", "Harris")];
    const out = await new IdRedactor().processLLMRequest({ prompt, requestContext } as never);
    expect(out!.prompt[1].content).toEqual([{ type: "text", text: "Harris" }]);
  });

  it("omits a signed block that holds an ID and its legacy copy, preserving safe signatures", async () => {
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
    /* A reasoning block is never edited: signed or not, one with an ID is left out. */
    expect(sent(out)).not.toMatch(/Check SSN|"type":"reasoning"/);
    expect(sent(out)).toContain("Retry SSN [SSN-");
    expect(sent(out)).not.toContain(JSON.stringify(data));
    expect(sent(out)).not.toContain('"type":"image"');
    expect(sent(out)).not.toContain('"type":"file"');
    expect(sent(out)).toContain("was not read");
    expect(sent(prompt)).toContain("666-47-2001");
  });

  it("leaves an agent's own instructions as written, and covers any other system message", async () => {
    process.env.REDACT_IDS = "1";
    const own = withRedactionRules("Example: SSN 666-47-3001 goes on line 1.", "return")();
    const prompt = [
      { role: "system", content: own },
      { role: "system", content: "Plan: confirm SSN 666-47-3001" },
      { role: "user", content: [{ type: "text", text: "My SSN is 666-47-3001" }] },
    ];
    const out = await new IdRedactor().processLLMRequest({ prompt, requestContext } as never);
    expect(sent(out)).toContain("Example: SSN 666-47-3001 goes on line 1.");
    expect(sent(out)).toContain("Plan: confirm SSN [SSN-1]");
    expect(sent(out)).toContain("My SSN is [SSN-1]");
  });

  it("leaves out an unsigned reasoning block that holds an ID, with its legacy copy", async () => {
    process.env.REDACT_IDS = "1";
    const reasoning = "spouse 666-65-4321";
    const block = { type: "reasoning", reasoning, details: [{ type: "text", text: reasoning }] };
    const original = message("r2", "assistant", [block, { type: "text", text: "Noted." }]);
    const messages = [{ ...original, content: { ...original.content, reasoning } }];
    const out = await new IdRedactor().processInputStep({ messages, requestContext } as never);
    expect(out?.[0].content.parts).toEqual([{ type: "text", text: "Noted." }]);
    expect(out?.[0].content.reasoning).toBeUndefined();
    expect(sent(out)).not.toMatch(/spouse|SSN-/);
  });

  /*
   * Each provider marks a signed block in its own way, and the next one will use
   * a name nobody listed. So nothing reads the marks: a block is left out or untouched.
   */
  it.each([
    { where: "the part", extra: { proofOfThought: "opaque" } },
    { where: "its provider metadata", extra: { providerMetadata: { newco: { seal: "opaque" } } } },
    { where: "nowhere: the block is unsigned", extra: {} },
  ])("never edits a reasoning block, whatever marks it as signed: $where", async ({ extra }) => {
    process.env.REDACT_IDS = "1";
    const withId = { type: "reasoning", reasoning: "The EIN is 12-3456789.", ...extra };
    const without = { type: "reasoning", reasoning: "Confirm the filing year.", ...extra };
    const messages = [message("r3", "assistant", [withId, without, { type: "text", text: "Ok." }])];
    const out = await new IdRedactor().processInputStep({ messages, requestContext } as never);
    expect(out?.[0].content.parts).toHaveLength(2);
    /* The same object, not a copy: byte for byte what the provider signed. */
    expect(out?.[0].content.parts[0]).toBe(without);
    expect(sent(out)).not.toMatch(/12-3456789|EIN-/);
  });

  it("passes a message with reasoning and no ID through untouched", async () => {
    process.env.REDACT_IDS = "1";
    const signed = {
      type: "reasoning",
      reasoning: "Confirm the filing year.",
      details: [{ type: "text", text: "Confirm the filing year.", signature: "keep" }],
    };
    const original = message("r4", "assistant", [signed]);
    const messages = [
      { ...original, content: { ...original.content, reasoning: signed.reasoning } },
    ];
    expect(
      await new IdRedactor().processInputStep({ messages, requestContext } as never),
    ).toBeUndefined();
  });

  /* A tool result's content list holds text and media: what is not text is withheld by default. */
  it.each([
    "media",
    "image-data",
    "image-url",
    "file-data",
    "file-url",
    "file-id",
    "image-file-id",
    "file-reference",
    "image-file-reference",
    "custom",
    "a-type-added-later",
  ])("withholds a %s part inside a tool result's content", async (type) => {
    process.env.REDACT_IDS = "1";
    const value = [
      { type: "text", text: "See the page." },
      { type, data: "aVZCT1J3MEtHZ28=", url: "https://files.example.com/w2.png", fileId: "file-1" },
    ];
    const result = { type: "tool-result", toolCallId: "c4", toolName: "get-case-state" };
    const prompt = [{ role: "tool", content: [{ ...result, output: { type: "content", value } }] }];
    const out = await new IdRedactor().processLLMRequest({ prompt, requestContext } as never);
    expect(out?.prompt[0].content).toEqual([
      {
        ...result,
        output: { type: "content", value: [value[0], { type: "text", text: ATTACHMENT_WITHHELD }] },
      },
    ]);
  });

  it("withholds a part of a type that no list names, whatever it holds", async () => {
    process.env.REDACT_IDS = "1";
    const approval = { type: "tool-approval-response", approvalId: "a1", approved: true };
    const content = [
      { type: "text", text: "see" },
      { type: "input_image", image_url: "data:image/png;base64,iVBORw0KGgo=" },
      { type: "reasoning-file", mediaType: "image/png", data: "iVBORw0KGgo=" },
      approval,
    ];
    const prompt = [{ role: "user", content }];
    const out = await new IdRedactor().processLLMRequest({ prompt, requestContext } as never);
    const withheld = { type: "text", text: ATTACHMENT_WITHHELD };
    expect(out?.prompt[0].content).toEqual([content[0], withheld, withheld, approval]);
  });

  it("withholds a file that arrives as text: a data URL, or an image inside a tool's JSON", async () => {
    process.env.REDACT_IDS = "1";
    const bytes = "JVBERi0xLjQgU1NOIDY2Ni0xMi0zNDU2";
    const messages = [
      message("d1", "user", [
        { type: "text", text: `Here it is: data:application/pdf;base64,${bytes} thanks` },
      ]),
      message("d2", "assistant", [
        {
          type: "tool-invocation",
          toolInvocation: {
            state: "result",
            toolCallId: "c5",
            toolName: "get-case-state",
            args: {},
            result: [
              { type: "text", text: "see" },
              { type: "image", data: bytes, mimeType: "image/png" },
            ],
          },
        },
      ]),
    ];
    const out = await new IdRedactor().processInputStep({ messages, requestContext } as never);
    expect(sent(out)).not.toContain(bytes);
    expect(out?.[0].content.parts).toEqual([
      { type: "text", text: `Here it is: ${ATTACHMENT_WITHHELD} thanks` },
    ]);
    expect(sent(out?.[1])).toContain(
      JSON.stringify([
        { type: "text", text: "see" },
        { type: "text", text: ATTACHMENT_WITHHELD },
      ]),
    );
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
