/*
 * attach-document and the case state over one filing that needs an
 * attachment: the tcb-us-008 consultant whose business sells goods and
 * changed how it counts inventory, so Schedule C line 34 asks for an
 * explanation. The tool reads and writes a real app.db, a temp file.
 */

import { RequestContext } from "@mastra/core/request-context";
import { makeBusinessFactKey, type BusinessFactValue } from "@openreturn/engine/facts";
import { loadScenario } from "@openreturn/engine/scenarios";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import type { CadeRequestContext } from "../../src/mastra/server/requestContext";

/* Set before the db modules load: they read the paths when they first open. */
const dir = mkdtempSync(path.join(tmpdir(), "openreturn-attach-test-"));
process.env.APP_DB_PATH = path.join(dir, "app.db");
process.env.MASTRA_DB_PATH = path.join(dir, "mastra.db");
process.env.DOCUMENTS_PATH = path.join(dir, "documents");

const filings = await import("../../src/mastra/db/filings");
const taxFacts = await import("../../src/mastra/db/taxFacts");
const decisions = await import("../../src/mastra/db/aiDecisions");
const { createDocument } = await import("../../src/mastra/db/userDocuments");
const { requestUpload } = await import("../../src/mastra/db/requestedActions");
const { getAppDb } = await import("../../src/mastra/db/appDb");
const { attachDocument } = await import("../../src/mastra/tools/core/attachDocument");
const { getCaseState } = await import("../../src/mastra/tools/core/caseState");

const base = await loadScenario("tcb-us-008");
const YEAR = base.taxYear;
const BUSINESS_KEY = makeBusinessFactKey("consulting");
const CHANGE_KEY = "attachment.schedule-c.inventory-change-explanation.consulting";

const userId = "owner-test";
const scope = { userId, filingId: crypto.randomUUID() };
/* A second taxpayer, with an upload of their own. */
const other = { userId: "other-test", filingId: crypto.randomUUID() };

const context = {
  requestContext: new RequestContext<CadeRequestContext>([
    ["userId", userId],
    ["userEmail", "owner@example.test"],
  ]),
};

type Output = Record<string, unknown>;
const call = (tool: unknown, input: unknown) =>
  (tool as { execute: (input: unknown, context: unknown) => Promise<Output> }).execute(
    input,
    context,
  );

/* Goods sold from a shop, with a change in how closing inventory was counted. */
const sellsGoods = (value: BusinessFactValue): BusinessFactValue => ({
  ...value,
  sellsGoods: true,
  grossReceipts: 12000,
  costOfGoodsSold: {
    inventoryMethods: ["cost"],
    inventoryChange: true,
    beginningInventory: 1500,
    purchases: 6200,
    personalWithdrawals: 200,
    costOfLabor: 800,
    materialsAndSupplies: 300,
    otherCosts: 100,
    endingInventory: 1700,
  },
});

const seedFacts = () =>
  taxFacts.recordFacts(
    scope,
    base.facts.map((fact) => ({
      id: crypto.randomUUID(),
      userId,
      filingId: scope.filingId,
      taxYear: YEAR,
      category: fact.category,
      key: fact.key,
      value: fact.key === BUSINESS_KEY ? sellsGoods(fact.value as BusinessFactValue) : fact.value,
      sourceNote: fact.sourceNote ?? undefined,
    })),
  );

const seedDecisions = async () => {
  for (const row of base.decisions) {
    await decisions.recordDecision(scope, {
      userId,
      filingId: scope.filingId,
      taxYear: YEAR,
      id: crypto.randomUUID(),
      decisionKey: row.decisionKey,
      decision: row.decision,
      rationale: row.rationale,
      supportingFactKeys: row.supportingFactKeys,
      confidence: row.confidence,
    });
  }
};

const upload = (owner: typeof scope, filename: string) =>
  createDocument({
    ...owner,
    category: "uploads",
    filename,
    storageSlug: "upload",
    extension: "pdf",
    bytes: Buffer.from("%PDF-1.4 test"),
    mimeType: "application/pdf",
  });

/* A card for the attachment, and the browser's upload with it: the web app marks it processing. */
async function cardWithUpload(documentId: string): Promise<string> {
  const card = await requestUpload(scope, {
    conversation: "return",
    taxYear: YEAR,
    documentType: CHANGE_KEY,
    title: "Upload the explanation of your inventory change",
    detail: "Schedule C line 34 asks for it.",
  });
  await getAppDb().execute({
    sql: `UPDATE requested_actions SET status = 'processing', resolved_document_id = ? WHERE id = ?`,
    args: [documentId, card.id],
  });
  return card.id;
}

const cardStatus = async (id: string) =>
  (
    await getAppDb().execute({
      sql: "SELECT status FROM requested_actions WHERE id = ?",
      args: [id],
    })
  ).rows[0].status;

const attachments = async () =>
  (await call(getCaseState, { year: YEAR })).attachments as Array<Record<string, unknown>>;

beforeAll(async () => {
  await filings.createOwnerFiling({ ...scope, taxYear: YEAR });
  await filings.createOwnerFiling({ ...other, taxYear: YEAR });
  await seedFacts();
  await seedDecisions();
});

/* One conversation, in order: each test continues from the rows the one before it wrote. */
describe("attach-document, over one filing", () => {
  it("get-case-state lists the explanation, not supplied, and its key waits", async () => {
    const state = await call(getCaseState, { year: YEAR });
    expect(state.attachments).toEqual([
      {
        key: CHANGE_KEY,
        formId: "schedule-c",
        title: expect.stringContaining("Schedule C line 34"),
        about: expect.any(String),
        kind: "taxpayer_statement",
        supplied: false,
      },
    ]);
    expect(state.pendingFacts).toContain(CHANGE_KEY);
    expect(state.readyToFile).toBe(false);
  });

  it("refuses a key that is not a required attachment of this return", async () => {
    const result = await call(attachDocument, {
      attachmentKey: "attachment.form-8283.qualified-appraisal.painting",
      filename: "appraisal.pdf",
    });
    expect(result.recorded).toBe(false);
    expect(result.reason).toContain(CHANGE_KEY);
  });

  it("asks for the upload when no document is found", async () => {
    const result = await call(attachDocument, {
      attachmentKey: CHANGE_KEY,
      filename: "never-uploaded.pdf",
    });
    expect(result.recorded).toBe(false);
    expect(result.reason).toContain("request-document-upload");
  });

  it("refuses a card that names a document of another filing", async () => {
    const foreign = await upload(other, "inventory-change.pdf");
    const cardId = await cardWithUpload(foreign.id);
    const result = await call(attachDocument, { attachmentKey: CHANGE_KEY });
    expect(result.recorded).toBe(false);
    expect(await cardStatus(cardId)).toBe("processing");
    /* The other filing's file has the same name; the name never reaches across filings. */
    const byName = await call(attachDocument, {
      attachmentKey: CHANGE_KEY,
      filename: "inventory-change.pdf",
    });
    expect(byName.recorded).toBe(false);
  });

  it("finds the document the card names, records it and closes the card", async () => {
    const own = await upload(scope, "card-upload.pdf");
    const cardId = await cardWithUpload(own.id);
    const result = await call(attachDocument, { attachmentKey: CHANGE_KEY });
    expect(result).toEqual({
      recorded: true,
      attachmentKey: CHANGE_KEY,
      documentId: own.id,
      filename: "card-upload.pdf",
    });
    expect(await cardStatus(cardId)).toBe("resolved");
    const [attachment] = await attachments();
    expect(attachment.supplied).toBe(true);
    const facts = await taxFacts.listFacts(scope, { filingId: scope.filingId, limit: 500 });
    const recorded = facts.find((fact) => fact.key === CHANGE_KEY);
    expect(recorded).toMatchObject({
      category: "other",
      value: { documentId: own.id },
      sourceNote: "Uploaded: card-upload.pdf",
    });
  });

  it("finds a chat upload by its file name, the newest one first", async () => {
    await upload(scope, "inventory-note.pdf");
    const newest = await upload(scope, "inventory-note.pdf");
    const result = await call(attachDocument, {
      attachmentKey: CHANGE_KEY,
      filename: "inventory-note.pdf",
    });
    expect(result).toMatchObject({ recorded: true, documentId: newest.id });
    const state = await call(getCaseState, { year: YEAR });
    expect(state.pendingFacts).not.toContain(CHANGE_KEY);
  });
});
