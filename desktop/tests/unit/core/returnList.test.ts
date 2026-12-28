/*
 * The list of returns over a real SQLite database: a rename is kept, a deleted return takes
 * its rows and files with it, and nothing of another return changes.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { workSignal } from "../../../../cade/src/returnWork";
import { connectCade } from "../../../src/core/cade";
import { DocumentShelf } from "../../../src/core/documentShelf";
import { FilingStore, newReturnTitle, type FilingRecord } from "../../../src/core/filingStore";
import { ThreadMemoryStore } from "../../../src/core/memory";
import type { DesktopKernel } from "../../../src/kernel/types";
import { createSqliteKernel } from "../support/sqliteKernel";

let kernel: DesktopKernel;
let store: FilingStore;
let kept: FilingRecord;
let gone: FilingRecord;

const threadOf = (filing: FilingRecord) => `${filing.id}::return`;

async function fillReturn(filing: FilingRecord): Promise<string> {
  await store.recordFact(filing.id, 2025, {
    category: "wages",
    key: "wages.test",
    value: 1,
    sourceNote: "verbal, test",
  });
  await store.recordDecision(filing.id, 2025, {
    decisionKey: "decisions.ca_residency",
    decision: "full_year",
    rationale: "Test",
    supportingFactKeys: [],
    confidence: "high",
    sourceNote: "test",
  });
  const memory = new ThreadMemoryStore(kernel.db);
  await memory.ensureThread(threadOf(filing), filing.id, "return");
  await say(filing);
  const file = await store.saveUserDocument({
    filingId: filing.id,
    category: "uploads",
    filename: "w2.pdf",
    mimeType: "application/pdf",
    bytes: new Uint8Array([1]),
  });
  return file.storagePath;
}

const say = (filing: FilingRecord) =>
  new ThreadMemoryStore(kernel.db).appendMessage({
    id: crypto.randomUUID(),
    threadId: threadOf(filing),
    role: "user",
    content: "Hello",
    toolCallsJson: null,
    toolCallId: null,
    toolName: null,
  });

/** Every row of the database that names the return or its user, by table. */
async function tablesThatName(filing: FilingRecord): Promise<string[]> {
  const tables = await kernel.db.query(
    `SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'`,
  );
  const found: string[] = [];
  for (const { name } of tables) {
    const rows = await kernel.db.query(`SELECT * FROM ${String(name)}`);
    if (JSON.stringify(rows).includes(filing.id)) found.push(String(name));
  }
  return found;
}

beforeEach(async () => {
  kernel = await createSqliteKernel();
  await connectCade(kernel);
  store = new FilingStore(kernel);
  kept = await store.createFiling(2025, "2025 Return");
  gone = await store.createFiling(2025, "2025 Return (2)");
});

describe("deleting a return", () => {
  it("removes every row and file of it, and nothing of another return", async () => {
    const shelf = new DocumentShelf(kernel);
    const { document } = await shelf.addFile({
      profile: "you",
      filename: "w2.pdf",
      bytes: new Uint8Array([2]),
    });
    await shelf.replaceReadings(document.id, []);
    await kernel.db.execute(
      `INSERT INTO shelf_uses (reading_id, document_id, filing_id) VALUES ('r', ?, ?), ('r', ?, ?)`,
      [document.id, gone.id, document.id, kept.id],
    );
    const goneFile = await fillReturn(gone);
    const keptFile = await fillReturn(kept);
    const keptBefore = await tablesThatName(kept);
    expect(await tablesThatName(gone)).toEqual(keptBefore);

    await store.deleteFiling(gone.id);

    expect(await tablesThatName(gone)).toEqual([]);
    await expect(kernel.blobs.readBlob(goneFile)).rejects.toThrow();
    expect(await tablesThatName(kept)).toEqual(keptBefore);
    expect(await kernel.blobs.readBlob(keptFile)).toHaveLength(1);
    expect((await store.listFilings()).map((filing) => filing.id)).toEqual([kept.id]);
    expect(await shelf.listDocuments("you")).toHaveLength(1);
  });

  it("stops a turn of Cade that still runs: it can write nothing back", async () => {
    await fillReturn(gone);
    await store.deleteFiling(gone.id);
    await expect(say(gone)).rejects.toThrow();
    expect(await tablesThatName(gone)).toEqual([]);
    expect(workSignal(gone.id).aborted).toBe(true);
    expect(workSignal(kept.id).aborted).toBe(false);
  });

  it("deletes nothing when a row cannot be deleted, and can be tried again", async () => {
    const file = await fillReturn(gone);
    const before = await tablesThatName(gone);
    await kernel.db.execute(`ALTER TABLE shelf_uses RENAME TO away`);
    await expect(store.deleteFiling(gone.id)).rejects.toThrow("shelf_uses");
    expect(await tablesThatName(gone)).toEqual(before);
    expect(await kernel.blobs.readBlob(file)).toHaveLength(1);
    expect(workSignal(gone.id).aborted).toBe(false);

    await kernel.db.execute(`ALTER TABLE away RENAME TO shelf_uses`);
    await store.deleteFiling(gone.id);
    expect(await tablesThatName(gone)).toEqual([]);
  });

  it("keeps the return in the list, empty, until its files are gone too", async () => {
    const file = await fillReturn(gone);
    const listed = await store.listFilings();
    const { deleteBlob } = kernel.blobs;
    kernel.blobs.deleteBlob = () => Promise.reject(new Error("the folder is in use"));
    await expect(store.deleteFiling(gone.id)).rejects.toThrow("the folder is in use");
    expect(await store.listFilings()).toEqual(listed);
    /* Only the return itself: no answer, no conversation. */
    expect((await tablesThatName(gone)).sort()).toEqual(["filing_members", "filings", "users"]);

    kernel.blobs.deleteBlob = deleteBlob;
    await store.deleteFiling(gone.id);
    expect(await tablesThatName(gone)).toEqual([]);
    await expect(kernel.blobs.readBlob(file)).rejects.toThrow();
  });
});

describe("the name of a return", () => {
  it("is kept, and changes neither the other return nor whose it is", async () => {
    await store.renameFiling(gone.id, "Practice (Sample)");
    const byId = new Map((await store.listFilings()).map((filing) => [filing.id, filing]));
    expect(byId.get(gone.id)).toMatchObject({ title: "Practice (Sample)", demo: false });
    expect(byId.get(kept.id)?.title).toBe("2025 Return");
  });

  it("is never the name of a return that is there, also after one is deleted", () => {
    const named = (...titles: string[]) => titles.map((title) => ({ ...kept, title }));
    expect(newReturnTitle(2025, [])).toBe("2025 Return");
    expect(newReturnTitle(2025, named("2025 Return"))).toBe("2025 Return (2)");
    expect(newReturnTitle(2025, named("2025 Return", "2025 Return (3)"))).toBe("2025 Return (4)");
    expect(newReturnTitle(2025, named("Mine"))).toBe("2025 Return (2)");
  });
});
