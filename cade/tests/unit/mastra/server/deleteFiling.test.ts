import { Mastra } from "@mastra/core";
import { MASTRA_RESOURCE_ID_KEY, RequestContext } from "@mastra/core/request-context";
import { Hono } from "hono";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/*
 * Deleting a filing, over real databases and files: a delete that fails leaves the filing,
 * and the same request then works. app.db, mastra.db and the documents are throwaway files.
 */

const dir = mkdtempSync(path.join(tmpdir(), "openreturn-delete-filing-test-"));
process.env.APP_DB_PATH = path.join(dir, "app.db");
process.env.MASTRA_DB_PATH = path.join(dir, "mastra.db");
process.env.DOCUMENTS_PATH = path.join(dir, "documents");
/* The agent does not load without a model name; no model is called. */
process.env.CADE_MODEL = "anthropic/claude-sonnet-4-6";

const { cade } = await import("../../../../src/mastra/agents/cade");
const { getAppDb } = await import("../../../../src/mastra/db/appDb");
const blobs = await import("../../../../src/mastra/db/blobStore");
const filings = await import("../../../../src/mastra/db/filings");
const { recordFacts } = await import("../../../../src/mastra/db/taxFacts");
const { deleteFilingRoute } = await import("../../../../src/mastra/server/routes/deleteFiling");
const { createStorage } = await import("../../../../src/mastra/server/storage");
const { deductionsThreadId, mainThreadId } = await import("../../../../src/mastra/threads");

new Mastra({ agents: { cade }, storage: await createStorage(), logger: false });
const memory = (await cade.getMemory())!;

const taxYear = 2025;
let userId: string;
let filingId: string;

type Route = { path: string; handler: (ctx: never) => unknown };

async function remove(): Promise<number> {
  const { path: route, handler } = deleteFilingRoute as unknown as Route;
  const hono = new Hono();
  hono.onError((_, ctx) => ctx.text("failed", 500));
  hono.delete(route, (ctx) => {
    const requestContext = new RequestContext([[MASTRA_RESOURCE_ID_KEY, userId]]);
    ctx.set("requestContext" as never, requestContext as never);
    return handler(ctx as never) as Response;
  });
  const url = `http://127.0.0.1:4111/app/filings/${filingId}`;
  return (await hono.request(url, { method: "DELETE" })).status;
}

/* What is left of the filing: its row, facts, uploaded file and conversations. */
async function left() {
  const count = async (sql: string) =>
    Number((await getAppDb().execute({ sql, args: [filingId] })).rows[0].total);
  const { threads } = await memory.listThreads({ filter: { resourceId: userId }, perPage: false });
  return {
    filings: await count("SELECT count(*) AS total FROM filings WHERE id = ?"),
    facts: await count("SELECT count(*) AS total FROM tax_facts WHERE filing_id = ?"),
    files: await blobs.readBlob(`${filingId}/uploads/w2.pdf`).then(
      () => 1,
      () => 0,
    ),
    threads: threads.length,
  };
}

const ALL = { filings: 1, facts: 1, files: 1, threads: 2 };
const NOTHING = { filings: 0, facts: 0, files: 0, threads: 0 };

beforeEach(async () => {
  userId = `owner-${crypto.randomUUID()}`;
  filingId = crypto.randomUUID();
  await filings.createOwnerFiling({ filingId, userId, taxYear });
  await recordFacts({ userId, filingId }, [
    {
      id: crypto.randomUUID(),
      userId,
      filingId,
      taxYear,
      category: "identity",
      key: "identity.occupation",
      value: "Engineer",
      sourceNote: "test",
    },
  ]);
  await blobs.writeBlob(`${filingId}/uploads/w2.pdf`, Buffer.from("%PDF"));
  for (const threadId of [mainThreadId(userId, taxYear), deductionsThreadId(userId, taxYear)]) {
    await memory.createThread({ threadId, resourceId: userId });
  }
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("DELETE /app/filings/:filingId", () => {
  it("deletes the rows, the files and both conversations", async () => {
    expect(await left()).toEqual(ALL);
    expect(await remove()).toBe(200);
    expect(await left()).toEqual(NOTHING);
  });

  it("deletes a filing that has no conversation yet", async () => {
    await memory.deleteThread(mainThreadId(userId, taxYear));
    await memory.deleteThread(deductionsThreadId(userId, taxYear));
    expect(await remove()).toBe(200);
    expect(await left()).toEqual(NOTHING);
  });

  it("loses nothing when the cascade fails, and works the next time", async () => {
    await getAppDb().execute(
      `CREATE TRIGGER no_delete BEFORE DELETE ON tax_facts BEGIN SELECT RAISE(ABORT, 'disk'); END`,
    );
    expect(await remove()).toBe(500);
    await getAppDb().execute(`DROP TRIGGER no_delete`);
    expect(await left()).toEqual(ALL);
    expect(await remove()).toBe(200);
    expect(await left()).toEqual(NOTHING);
  });

  it("keeps the filing when a conversation cannot be deleted, and works the next time", async () => {
    vi.spyOn(memory, "deleteThread").mockRejectedValueOnce(new Error("mastra.db is locked"));
    expect(await remove()).toBe(500);
    expect(await left()).toEqual({ ...NOTHING, filings: 1, threads: 2 });
    expect(await remove()).toBe(200);
    expect(await left()).toEqual(NOTHING);
  });

  /* A write that meets an open transaction leaves libsql's connection unable to commit. */
  it("lets another filing be written while it deletes a conversation", async () => {
    const other = { filingId: crypto.randomUUID(), userId: `other-${userId}`, taxYear };
    vi.spyOn(memory, "deleteThread").mockImplementationOnce(() => filings.createOwnerFiling(other));
    expect(await remove()).toBe(200);
    expect(await filings.getMembership(other.filingId, other.userId, "owner")).not.toBeNull();
  });
});
