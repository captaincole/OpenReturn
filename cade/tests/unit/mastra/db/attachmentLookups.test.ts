import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { beforeAll, describe, expect, it } from "vitest";

/*
 * The lookups attach-document uses to find an upload: by the card's document
 * and by the file name. Each one stays inside one user's filing. app.db and
 * the documents folder are throwaway files.
 */

const dir = mkdtempSync(path.join(tmpdir(), "openreturn-attachment-lookups-test-"));
process.env.APP_DB_PATH = path.join(dir, "app.db");
process.env.DOCUMENTS_PATH = path.join(dir, "documents");

const filings = await import("../../../../src/mastra/db/filings");
const { createDocument, newestUploadNamed, uploadsById } =
  await import("../../../../src/mastra/db/userDocuments");
const { requestUpload, uploadedForCard } =
  await import("../../../../src/mastra/db/requestedActions");
const { getAppDb } = await import("../../../../src/mastra/db/appDb");

const YEAR = 2025;
const mine = { userId: "owner", filingId: crypto.randomUUID() };
const theirs = { userId: "other", filingId: crypto.randomUUID() };
const DOC_TYPE = "attachment.form-8283.qualified-appraisal.painting";

const store = (owner: typeof mine, filename: string, category: "uploads" | "drafts" = "uploads") =>
  createDocument({
    ...owner,
    category,
    filename,
    storageSlug: "doc",
    extension: "pdf",
    bytes: Buffer.from("%PDF-1.4 test"),
    mimeType: "application/pdf",
  });

beforeAll(async () => {
  await filings.createOwnerFiling({ ...mine, taxYear: YEAR });
  await filings.createOwnerFiling({ ...theirs, taxYear: YEAR });
});

describe("uploadsById", () => {
  it("returns only this filing's uploads, never a draft or another filing's file", async () => {
    const own = await store(mine, "appraisal.pdf");
    const draft = await store(mine, "Form 1040 — 2025", "drafts");
    const foreign = await store(theirs, "appraisal.pdf");
    const found = await uploadsById(mine, [own.id, draft.id, foreign.id]);
    expect([...found.keys()]).toEqual([own.id]);
    expect(found.get(own.id)?.filename).toBe("appraisal.pdf");
  });

  it("returns an empty map for no ids", async () => {
    expect((await uploadsById(mine, [])).size).toBe(0);
  });
});

describe("newestUploadNamed", () => {
  it("returns the newest upload with the name, in this filing only", async () => {
    await store(mine, "note.pdf");
    const newest = await store(mine, "note.pdf");
    await store(theirs, "note.pdf");
    expect((await newestUploadNamed(mine, "note.pdf"))?.id).toBe(newest.id);
    expect(await newestUploadNamed(mine, "missing.pdf")).toBeNull();
  });
});

describe("uploadedForCard", () => {
  it("returns the document of a processing card for the document type, of this user only", async () => {
    expect(await uploadedForCard(mine, DOC_TYPE)).toBeNull();
    const card = await requestUpload(mine, {
      conversation: "return",
      taxYear: YEAR,
      documentType: DOC_TYPE,
      title: "Upload the signed appraisal",
      detail: "Form 8283 needs it.",
    });
    /* Open, with no document yet: nothing to attach. */
    expect(await uploadedForCard(mine, DOC_TYPE)).toBeNull();
    await getAppDb().execute({
      sql: `UPDATE requested_actions SET status = 'processing', resolved_document_id = ? WHERE id = ?`,
      args: ["doc-from-browser", card.id],
    });
    expect(await uploadedForCard(mine, DOC_TYPE)).toBe("doc-from-browser");
    expect(await uploadedForCard(theirs, DOC_TYPE)).toBeNull();
  });
});
