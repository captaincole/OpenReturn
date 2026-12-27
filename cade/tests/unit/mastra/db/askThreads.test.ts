import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";

/* A question of a thread keeps the jurisdictions it searched. app.db is a throwaway file. */

const dir = mkdtempSync(path.join(tmpdir(), "openreturn-ask-threads-test-"));
process.env.APP_DB_PATH = path.join(dir, "app.db");

const threads = await import("../../../../src/mastra/db/askThreads");
const db = await import("../../../../src/mastra/db/appDb");

const userId = "owner";

const lastTurn = async (threadId: string) =>
  (await threads.getAskThread(userId, threadId))?.turns.at(-1);

const finishTurns = () => db.getAppDb().execute("UPDATE ask_turns SET status = 'completed'");

describe("a follow-up question", () => {
  it("searches what the last one searched, or the list it names", async () => {
    const { threadId } = await threads.createAskThread(userId, "Q?", ["CA"]);
    await finishTurns();
    await threads.addAskTurn(userId, threadId, "And?", undefined);
    expect((await lastTurn(threadId))?.jurisdictions).toEqual(["CA"]);

    await finishTurns();
    await threads.addAskTurn(userId, threadId, "Federal?", ["federal"]);
    expect((await lastTurn(threadId))?.jurisdictions).toEqual(["federal"]);
  });

  it("waits for the answer before it", async () => {
    const { threadId } = await threads.createAskThread(userId, "Q?", ["federal", "CA"]);
    expect(await threads.addAskTurn(userId, threadId, "And?", undefined)).toEqual({
      error: "busy",
    });
  });
});
