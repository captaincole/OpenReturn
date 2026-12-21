/*
 * A reset deletes the conversations before the vault. A thread replays its old
 * messages with tokens in them, so the vault that gives those tokens their
 * numbers must outlive the thread: a reset that fails halfway may leave a
 * thread, and never a thread whose [SSN-1] is free to be given to another number.
 */

import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { newTaxpayer, setScript } from "./scriptedCade";

const { cade } = await import("../../src/mastra/agents/cade");
const vault = await import("../../src/mastra/db/idVault");
const { resetCurrentUserData } = await import("../../src/mastra/db/resetUserData");

const HELD = [{ kind: "SSN", token: "[SSN-1]", value: "666-12-3456", said: ["SSN"] }];

beforeAll(() => {
  process.env.REDACT_IDS = "1";
});
afterAll(() => {
  delete process.env.REDACT_IDS;
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe("resetting a user's data with REDACT_IDS on", () => {
  it("keeps the vault when a thread could not be deleted, and empties it after the threads", async () => {
    const { userId, scope, turn } = await newTaxpayer();
    const shown: string[] = [];
    setScript(({ said, reply }) => {
      shown.push(said);
      return reply("Noted.");
    });
    await turn("My SSN is 666-12-3456.");
    expect(await vault.allValues(scope)).toEqual(HELD);

    const memory = (await cade.getMemory())!;
    const threads = () => memory.listThreads({ filter: { resourceId: userId }, perPage: false });
    vi.spyOn(memory, "deleteThread").mockRejectedValueOnce(new Error("storage is down"));
    await expect(resetCurrentUserData(userId)).rejects.toThrow("storage is down");
    expect((await threads()).threads).toHaveLength(1);
    expect(await vault.allValues(scope)).toEqual(HELD);
    /* The thread that survived still means the same person by [SSN-1]. */
    await turn("My wife's SSN is 666-65-4321. Mine again: 666-12-3456.");
    expect(shown.at(-1)).toBe("My wife's SSN is [SSN-2]. Mine again: [SSN-1].");

    expect(await resetCurrentUserData(userId)).toMatchObject({ mastraThreadsDeleted: 1 });
    expect((await threads()).threads).toHaveLength(0);
    expect(await vault.allValues(scope)).toEqual([]);
  });
});
