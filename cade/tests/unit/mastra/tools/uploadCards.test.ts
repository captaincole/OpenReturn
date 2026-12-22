import { RequestContext } from "@mastra/core/request-context";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { CadeRequestContext } from "../../../../src/mastra/server/requestContext";

/*
 * Upload cards for two documents of one type: two W-2s from two employers.
 * Each gets its own card, a repeat of one request is still one card, and an
 * upload through one card closes that card only. app.db is a throwaway file.
 */

const dir = mkdtempSync(path.join(tmpdir(), "openreturn-upload-cards-test-"));
/* With it on, request-document-upload makes no card for these documents. */
delete process.env.REDACT_IDS;
process.env.APP_DB_PATH = path.join(dir, "app.db");

const filings = await import("../../../../src/mastra/db/filings");
const { getAppDb } = await import("../../../../src/mastra/db/appDb");
const { requestDocumentUploadFor } =
  await import("../../../../src/mastra/tools/core/requestDocument");
const { dismissRequestedAction } =
  await import("../../../../src/mastra/tools/core/dismissRequestedAction");

const YEAR = 2025;
const userId = "owner-cards";

const context = {
  requestContext: new RequestContext<CadeRequestContext>([
    ["userId", userId],
    ["userEmail", "cards@example.com"],
  ]),
};

const call = <T>(tool: unknown, input: unknown) =>
  (tool as { execute: (input: unknown, context: unknown) => Promise<T> }).execute(input, context);

type Requested = { id: string; requested: boolean };

const ask = (conversation: "return" | "deductions", documentType: string, title: string) =>
  call<Requested>(requestDocumentUploadFor(conversation), {
    year: YEAR,
    documentType,
    title,
    detail: "The return needs its amounts.",
  });

const dismiss = (documentType: string) =>
  call<{ dismissed: boolean; closed: number }>(dismissRequestedAction, { documentType });

/* What the web app does when the taxpayer uploads through a card. */
const uploadThrough = (cardId: string) =>
  getAppDb().execute({
    sql: `UPDATE requested_actions SET status = 'processing', resolved_document_id = ? WHERE id = ?`,
    args: ["doc-from-browser", cardId],
  });

/* Each card as "conversation title status", sorted. */
const cards = async () => {
  const res = await getAppDb().execute({
    sql: "SELECT conversation, title, status FROM requested_actions WHERE filing_id = ?",
    args: [filingId],
  });
  return res.rows.map((row) => `${row.conversation} ${row.title} ${row.status}`).sort();
};

const filingId = crypto.randomUUID();

beforeAll(async () => {
  await filings.createOwnerFiling({ userId, filingId, taxYear: YEAR });
});

/* Each test starts with no cards. */
beforeEach(async () => {
  await getAppDb().execute({
    sql: "DELETE FROM requested_actions WHERE filing_id = ?",
    args: [filingId],
  });
});

describe("upload cards for two documents of one type", () => {
  it("two W-2s from two employers are two cards", async () => {
    const acme = await ask("return", "W-2", "Upload your 2025 W-2 from Acme");
    const globex = await ask("return", "W-2", "Upload your 2025 W-2 from Globex");
    expect(acme.requested).toBe(true);
    expect(globex.requested).toBe(true);
    expect(globex.id).not.toBe(acme.id);
    expect(await cards()).toEqual([
      "return Upload your 2025 W-2 from Acme open",
      "return Upload your 2025 W-2 from Globex open",
    ]);
  });

  it("the same request twice is one card, whatever its case and spaces", async () => {
    const first = await ask("return", "W-2", "Upload your 2025 W-2 from Acme");
    const repeat = await ask("return", "w-2", "  upload your 2025  W-2 from ACME ");
    expect(repeat).toEqual({ id: first.id, requested: false });
    expect(await cards()).toEqual(["return Upload your 2025 W-2 from Acme open"]);
  });

  it("an upload through one card closes that card and leaves the other open", async () => {
    const acme = await ask("return", "W-2", "Upload your 2025 W-2 from Acme");
    await ask("return", "W-2", "Upload your 2025 W-2 from Globex");
    await uploadThrough(acme.id);
    expect(await dismiss("W-2")).toEqual({ dismissed: true, closed: 1 });
    expect(await cards()).toEqual([
      "return Upload your 2025 W-2 from Acme resolved",
      "return Upload your 2025 W-2 from Globex open",
    ]);
  });

  it("a document uploaded without a card closes every card of its type, as before", async () => {
    await ask("return", "1099-INT", "Upload your 2025 1099-INT from Chase");
    await ask("return", "1099-INT", "Upload your 2025 1099-INT from Ally");
    expect(await dismiss("1099-INT")).toEqual({ dismissed: true, closed: 2 });
  });

  it("a card in the other conversation for the same document closes too, as before", async () => {
    const asked = await ask("deductions", "1098", "Upload your 2025 Form 1098");
    await ask("return", "1098", "Upload your 2025 Form 1098 from your lender");
    await uploadThrough(asked.id);
    expect(await dismiss("1098")).toEqual({ dismissed: true, closed: 2 });
    expect(await cards()).toEqual([
      "deductions Upload your 2025 Form 1098 resolved",
      "return Upload your 2025 Form 1098 from your lender resolved",
    ]);
  });

  it("a required attachment keeps one card per key, whatever the title", async () => {
    const key = "attachment.form-8283.qualified-appraisal.painting";
    const first = await ask("return", key, "Upload the signed appraisal of the painting");
    const repeat = await ask("return", key, "Upload your qualified appraisal");
    expect(repeat).toEqual({ id: first.id, requested: false });
  });
});
