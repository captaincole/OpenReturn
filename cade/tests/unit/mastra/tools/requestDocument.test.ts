import { RequestContext } from "@mastra/core/request-context";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { followReadHere } from "../../../../src/mastra/redact/setting";
import type { CadeRequestContext } from "../../../../src/mastra/server/requestContext";

/*
 * An upload card asks the taxpayer for a file, in the conversation that wants it.
 * With local reading on it does the same: the upload is read on this computer.
 */

const dir = mkdtempSync(path.join(tmpdir(), "openreturn-request-document-test-"));
process.env.APP_DB_PATH = path.join(dir, "app.db");

const filings = await import("../../../../src/mastra/db/filings");
const { getAppDb } = await import("../../../../src/mastra/db/appDb");
const { requestDocumentUploadFor } =
  await import("../../../../src/mastra/tools/core/requestDocument");

const userId = "owner-test";
const context = {
  requestContext: new RequestContext<CadeRequestContext>([
    ["userId", userId],
    ["userEmail", "alex@example.com"],
  ]),
};
const ATTACHMENT = "attachment.schedule-c.inventory-change-explanation.consulting";

type Result = { id: string; requested: boolean };
const request = (tool: unknown, documentType: string) =>
  (tool as { execute: (input: unknown, context: unknown) => Promise<Result> }).execute(
    { year: 2025, documentType, title: `Upload your ${documentType}`, detail: "For the return." },
    context,
  );

const cards = async () => {
  const rows = await getAppDb().execute(
    "SELECT conversation, document_type FROM requested_actions ORDER BY created_at, document_type",
  );
  return rows.rows.map((row) => `${String(row.conversation)} ${String(row.document_type)}`);
};

beforeAll(async () => {
  await filings.createOwnerFiling({ userId, filingId: crypto.randomUUID(), taxYear: 2025 });
});

afterEach(async () => {
  followReadHere(false);
  await getAppDb().execute("DELETE FROM requested_actions");
});

describe.each(["0", "1"])("request-document-upload with local reading=%s", (flag) => {
  it.each(["return", "deductions"] as const)(
    "makes a card in the %s conversation",
    async (each) => {
      followReadHere(flag === "1");
      const made = await request(requestDocumentUploadFor(each), "W-2");
      expect(made).toEqual({ id: expect.any(String), requested: true });
      expect(await cards()).toEqual([`${each} W-2`]);
    },
  );

  it("makes one for a document the return must include", async () => {
    followReadHere(flag === "1");
    const made = await request(requestDocumentUploadFor("return"), ATTACHMENT);
    expect(made.requested).toBe(true);
    expect(await cards()).toEqual([`return ${ATTACHMENT}`]);
  });
});
