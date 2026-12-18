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

  it("leaves a file part as it is (pages are not masked)", async () => {
    process.env.REDACT_IDS = "1";
    const out = (await new IdRedactor().processInputStep({
      messages: history(),
      requestContext,
    } as never)) as ReturnType<typeof history>;
    expect(out[2].content.parts[1]).toEqual(history()[2].content.parts[1]);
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

  it("leaves a signed reasoning part exactly as it is", async () => {
    process.env.REDACT_IDS = "1";
    const signed = {
      type: "reasoning",
      reasoning: "The W-2 shows 666-12-3456.",
      details: [{ type: "text", text: "The W-2 shows 666-12-3456.", signature: "sig/666123456" }],
    };
    const messages = [message("r1", "assistant", [signed])];
    const out = await new IdRedactor().processInputStep({ messages, requestContext } as never);
    expect(out).toBeUndefined();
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
  });

  it("fails closed without a user: nothing reaches the model untokenized", async () => {
    process.env.REDACT_IDS = "1";
    await expect(
      new IdRedactor().processInputStep({ messages: history() } as never),
    ).rejects.toThrow();
  });
});
