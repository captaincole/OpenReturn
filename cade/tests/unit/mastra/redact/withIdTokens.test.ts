import { RequestContext } from "@mastra/core/request-context";
import { createTool, Tool } from "@mastra/core/tools";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { z } from "zod";

/* The tool side of REDACT_IDS: tokens in, real values to the tool; real values out, tokens back. */

const dir = mkdtempSync(path.join(tmpdir(), "openreturn-with-id-tokens-test-"));
process.env.APP_DB_PATH = path.join(dir, "app.db");

const filings = await import("../../../../src/mastra/db/filings");
const vault = await import("../../../../src/mastra/db/idVault");
const { withIdTokens, withIdTokensAll } =
  await import("../../../../src/mastra/redact/withIdTokens");

const scope = { userId: "owner", filingId: crypto.randomUUID() };
const SPOUSE_SSN = "666654321";
const W2_SSN = "666123456";
const requestContext = new RequestContext([["userId", scope.userId]]);

let seen: unknown[] = [];
const recordSsn = createTool({
  id: "record-ssn",
  description: "Records an SSN",
  /* An ID field stays a plain string: Mastra checks the schema on the token, before the wrapper. */
  inputSchema: z.object({ ssn: z.string(), note: z.string().optional() }),
  execute: async (input) => {
    seen.push(input);
    return { stored: input.ssn, note: `W-2 box a reads ${W2_SSN}`, count: 1 };
  },
});

const run = (tool: { execute?: unknown }, input: unknown) =>
  (tool.execute as (input: unknown, context: unknown) => Promise<unknown>)(input, {
    requestContext,
  });

beforeAll(async () => {
  await filings.createOwnerFiling({ ...scope, taxYear: 2025 });
  await vault.tokenFor(scope, "SSN", SPOUSE_SSN);
});

afterEach(() => {
  seen = [];
  delete process.env.REDACT_IDS;
});

describe("withIdTokens", () => {
  it("keeps the tool's identity, so load_tool and the agent see the same tool", () => {
    const wrapped = withIdTokens(recordSsn);
    expect(wrapped).toBeInstanceOf(Tool);
    expect(wrapped.id).toBe("record-ssn");
    expect(wrapped.description).toBe(recordSsn.description);
    expect(wrapped.inputSchema).toBe(recordSsn.inputSchema);
    expect(wrapped.execute).not.toBe(recordSsn.execute);
    expect(Object.keys(withIdTokensAll({ a: recordSsn }))).toEqual(["a"]);
  });

  it("hands the tool's body the real value for a token", async () => {
    process.env.REDACT_IDS = "1";
    await run(withIdTokens(recordSsn), { ssn: "[SSN-1]" });
    expect(seen).toEqual([{ ssn: SPOUSE_SSN }]);
  });

  it("gives the model tokens for every ID number in the output", async () => {
    process.env.REDACT_IDS = "1";
    const out = await run(withIdTokens(recordSsn), { ssn: "[SSN-1]" });
    expect(out).toEqual({ stored: "[SSN-1]", note: "W-2 box a reads [SSN-2]", count: 1 });
    expect(JSON.stringify(out)).not.toContain(SPOUSE_SSN);
    expect(await vault.tokenFor(scope, "SSN", W2_SSN)).toBe("[SSN-2]");
  });

  it("refuses a token the vault does not hold, in words the model can act on, and the tool never runs", async () => {
    process.env.REDACT_IDS = "1";
    await expect(run(withIdTokens(recordSsn), { ssn: "[SSN-77]" })).rejects.toThrow(
      "Unknown ID token [SSN-77]. Pass a token exactly as it appeared in the conversation. " +
        "Never make one up. If the number is new, ask the taxpayer to confirm it.",
    );
    expect(seen).toEqual([]);
  });

  it.each(["0", "1"])(
    "rejects a routing token before the SSN tool runs with flag %s",
    async (flag) => {
      process.env.REDACT_IDS = flag;
      const token = await vault.tokenFor(scope, "RTN", "011000015");
      await expect(run(withIdTokens(recordSsn), { ssn: token })).rejects.toThrow(
        "This number was given as a routing number, so it can't go in ssn. Ask the taxpayer to confirm what the number is.",
      );
      expect(seen).toEqual([]);
    },
  );

  /* A tool's error says what to change. The model gets those words, with each number as its token. */
  it("keeps the tool's words and holds the token, not the number", async () => {
    const failing = withIdTokens({
      id: "failing",
      execute: async ({ ssn }: { ssn: string }) => {
        throw new Error(`${ssn} is not on file; box a reads ${W2_SSN}. Ask the taxpayer.`, {
          cause: new Error(`bank 77880022 for ${ssn}`),
        });
      },
    });
    process.env.REDACT_IDS = "1";
    const call = () => run(failing, { ssn: "[SSN-1]" });
    const error = (await call().catch((thrown: unknown) => thrown)) as Error;
    const w2Token = await vault.tokenFor(scope, "SSN", W2_SSN);
    expect(error.message).toBe(`[SSN-1] is not on file; box a reads ${w2Token}. Ask the taxpayer.`);
    expect(error.cause).toBeUndefined();
    expect(error.stack).not.toContain(SPOUSE_SSN);
    process.env.REDACT_IDS = "0";
    await expect(call()).rejects.toThrow(`${SPOUSE_SSN} is not on file`);
  });

  /*
   * A five-digit account number reads like an amount, so nothing recognizes it
   * in free text. The call that resolved its token still knows it.
   */
  it("puts back a number this call resolved wherever the tool repeats it", async () => {
    const short = await vault.tokenFor(scope, "ACCT", "44556");
    const echo = withIdTokens({
      id: "echo",
      execute: async ({ accountNumber, fail }: { accountNumber: string; fail?: boolean }) => {
        if (fail) throw new Error(`No account ${accountNumber} at this bank.`);
        return { detail: `Used ${accountNumber}; fee 1445560; other account 99887` };
      },
    });
    process.env.REDACT_IDS = "1";
    expect(await run(echo, { accountNumber: short })).toEqual({
      detail: `Used ${short}; fee 1445560; other account 99887`,
    });
    await expect(run(echo, { accountNumber: short, fail: true })).rejects.toThrow(
      `No account ${short} at this bank.`,
    );
  });

  /* The wrapper has no rule about `year`: a tool decides what its own year field means. */
  it.each(["0", "1"])("runs a tool called with another `year`, flag %s", async (flag) => {
    process.env.REDACT_IDS = flag;
    await run(withIdTokens(recordSsn), { ssn: "[SSN-1]", year: 2024 });
    expect(seen).toEqual([{ ssn: SPOUSE_SSN }]);
  });

  it("leaves input and output as they are with REDACT_IDS off", async () => {
    process.env.REDACT_IDS = "0";
    const out = await run(withIdTokens(recordSsn), { ssn: W2_SSN });
    expect(seen).toEqual([{ ssn: W2_SSN }]);
    expect(out).toMatchObject({ stored: W2_SSN });
  });

  it("still resolves a token with REDACT_IDS off, so none is ever stored", async () => {
    process.env.REDACT_IDS = "0";
    const out = await run(withIdTokens(recordSsn), { ssn: "[SSN-1]" });
    expect(seen).toEqual([{ ssn: SPOUSE_SSN }]);
    expect(out).toMatchObject({ stored: SPOUSE_SSN });
  });

  /* On an instance that never used the flag, such text is the taxpayer's own words. */
  it("with REDACT_IDS off, leaves text that only has a token's shape as it is", async () => {
    process.env.REDACT_IDS = "0";
    const note = "the worksheet says: see [ACCT-77] and [SSN-88]";
    await run(withIdTokens(recordSsn), { ssn: W2_SSN, note });
    await run(withIdTokens(recordSsn), { ssn: "[SSN-1]", note });
    expect(seen).toEqual([
      { ssn: W2_SSN, note },
      { ssn: SPOUSE_SSN, note },
    ]);
  });
});
