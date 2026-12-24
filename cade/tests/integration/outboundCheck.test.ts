/*
 * The check on a request before it leaves, at Cade's real agent. The tokenizer is
 * made to miss one message, the way a fault in the matcher would. The number is
 * one the vault already holds, so the check must stop the request: the scripted
 * model, which stands for the provider, is never called with it.
 */

import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";

/* A message with this word passes the tokenizer untouched. */
const MISSED = "passthrough";
vi.mock("../../src/mastra/db/idVault", async (importOriginal) => {
  const real = await importOriginal<typeof import("../../src/mastra/db/idVault")>();
  return {
    ...real,
    createTokenizer: async (...args: Parameters<typeof real.createTokenizer>) => {
      const tokenizer = await real.createTokenizer(...args);
      return {
        ...tokenizer,
        text: async (text: string, context?: string) =>
          text.includes(MISSED) ? text : tokenizer.text(text, context),
      };
    },
  };
});

const { newTaxpayer, setScript } = await import("./scriptedCade");

const SSN = "666-12-3456";

beforeAll(() => {
  process.env.REDACT_IDS = "1";
});
afterAll(() => {
  delete process.env.REDACT_IDS;
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe("a request that still holds a number the vault knows", () => {
  it("is stopped before the model, and the log line holds a count and no number", async () => {
    const { turn } = await newTaxpayer();
    const shown: string[] = [];
    setScript(({ said, reply }) => {
      shown.push(said);
      return reply("Noted.");
    });
    expect(await turn(`My SSN is ${SSN}.`)).toBe("Noted.");
    expect(shown).toEqual(["My SSN is [SSN-1]."]);

    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const stopped = turn(`${MISSED}: is ${SSN} right? Or 666123456?`);
    await expect(stopped).rejects.toMatchObject({ name: "OutboundIdError", count: 2 });
    await expect(stopped).rejects.toThrow(/nothing was sent.*\(2 found\)/);
    await expect(stopped).rejects.not.toThrow(/666/);
    expect(shown).toHaveLength(1);
    expect(log.mock.calls).toEqual([[expect.stringMatching(/stopped before the model: 2 value/)]]);
    expect(String(log.mock.calls)).not.toMatch(/666|3456/);
  });

  it("does not look when REDACT_IDS is off: a number the vault holds goes as upstream sends it", async () => {
    const { turn } = await newTaxpayer();
    const shown: string[] = [];
    setScript(({ said, reply }) => {
      shown.push(said);
      return reply("Noted.");
    });
    await turn(`My SSN is ${SSN}.`);
    delete process.env.REDACT_IDS;
    try {
      const log = vi.spyOn(console, "error").mockImplementation(() => {});
      expect(await turn(`${MISSED}: is ${SSN} right?`)).toBe("Noted.");
      expect(shown.at(-1)).toBe(`${MISSED}: is ${SSN} right?`);
      expect(log).not.toHaveBeenCalled();
    } finally {
      process.env.REDACT_IDS = "1";
    }
  });
});
