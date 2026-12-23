import { RequestContext } from "@mastra/core/request-context";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import type { CadeRequestContext } from "../../../../src/mastra/server/requestContext";

/*
 * An upload card asks the taxpayer for a file. With REDACT_IDS on Cade cannot
 * read one, so the tool makes no card for a document he would read. A document
 * the return must include is only stored and attached: its card still works.
 */

const dir = mkdtempSync(path.join(tmpdir(), "openreturn-request-document-test-"));
process.env.APP_DB_PATH = path.join(dir, "app.db");

const filings = await import("../../../../src/mastra/db/filings");
const { getAppDb } = await import("../../../../src/mastra/db/appDb");
const { UPLOAD_REFUSAL } = await import("../../../../src/mastra/redact/attachments");
const { requestDocumentUploadFor } =
  await import("../../../../src/mastra/tools/core/requestDocument");
const { deductionsTools } = await import("../../../../src/mastra/tools/deductions/deductionsTools");

const userId = "owner-test";
const context = {
  requestContext: new RequestContext<CadeRequestContext>([
    ["userId", userId],
    ["userEmail", "alex@example.com"],
  ]),
};
const ATTACHMENT = "attachment.schedule-c.inventory-change-explanation.consulting";

type Result = { id?: string; requested: boolean; reason?: string };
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
  vi.unstubAllEnvs();
  await getAppDb().execute("DELETE FROM requested_actions");
});

describe("request-document-upload", () => {
  it.each(["return", "deductions"] as const)(
    "makes a card in the %s conversation with REDACT_IDS off",
    async (conversation) => {
      vi.stubEnv("REDACT_IDS", "0");
      const made = await request(requestDocumentUploadFor(conversation), "W-2");
      expect(made).toEqual({ id: expect.any(String), requested: true });
      expect(await cards()).toEqual([`${conversation} W-2`]);
    },
  );

  it.each(["return", "deductions"] as const)(
    "makes no card in the %s conversation with REDACT_IDS on, and says what to do instead",
    async (conversation) => {
      vi.stubEnv("REDACT_IDS", "1");
      /* A result, not an error: the model reads the reason on its next step. */
      expect(await request(requestDocumentUploadFor(conversation), "W-2")).toEqual({
        requested: false,
        reason: UPLOAD_REFUSAL,
      });
      expect(UPLOAD_REFUSAL).toMatch(/no upload card was created.*typed in chat/i);
      expect(await cards()).toEqual([]);
    },
  );

  it("makes no card through the tool the agent holds either", async () => {
    vi.stubEnv("REDACT_IDS", "1");
    const refused = await request(deductionsTools.requestDocumentUpload, "1098");
    expect(refused).toEqual({ requested: false, reason: UPLOAD_REFUSAL });
    expect(await cards()).toEqual([]);
  });

  it("still makes the card for a document the return must include", async () => {
    vi.stubEnv("REDACT_IDS", "1");
    const made = await request(requestDocumentUploadFor("return"), ATTACHMENT);
    expect(made.requested).toBe(true);
    expect(await cards()).toEqual([`return ${ATTACHMENT}`]);
  });
});
