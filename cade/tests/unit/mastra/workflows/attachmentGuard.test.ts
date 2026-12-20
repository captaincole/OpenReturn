import { PDFDocument } from "@cantoo/pdf-lib";
import { Agent } from "@mastra/core/agent";
import { MASTRA_RESOURCE_ID_KEY, RequestContext } from "@mastra/core/request-context";
import { Hono } from "hono";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { ExtractionGroup } from "../../../../src/mastra/workflows/ingestPriorReturn/triage";

/*
 * Prior-year import reads a PDF with a vision model. With REDACT_IDS on no page
 * of it may reach a model, from any way in: the route, the helper that starts a
 * run, the workflow started directly, or bytes handed to a step. The user is
 * told why. Every model call of the import is Agent.generate, so the tests
 * watch that one method.
 */

const dir = mkdtempSync(path.join(tmpdir(), "openreturn-attachment-guard-test-"));
process.env.APP_DB_PATH = path.join(dir, "app.db");
process.env.MASTRA_DB_PATH = path.join(dir, "mastra.db");
process.env.DOCUMENTS_PATH = path.join(dir, "documents");

const { Mastra } = await import("@mastra/core");
const { createStorage } = await import("../../../../src/mastra/server/storage");
const filings = await import("../../../../src/mastra/db/filings");
const runs = await import("../../../../src/mastra/db/priorYearIngestRuns");
const { createDocument } = await import("../../../../src/mastra/db/userDocuments");
const { startPriorYearIngestRoute } =
  await import("../../../../src/mastra/server/routes/priorYear");
const { ingestPriorReturnWorkflow, runPriorReturnIngestFromBytes, startPriorReturnIngest } =
  await import("../../../../src/mastra/workflows/ingestPriorReturn");
const { extractFormGroup } =
  await import("../../../../src/mastra/workflows/ingestPriorReturn/extractors");
const { triageBatchSchema } =
  await import("../../../../src/mastra/workflows/ingestPriorReturn/schemas");
const { triagePriorReturnPdf } =
  await import("../../../../src/mastra/workflows/ingestPriorReturn/triage");
const { runVisionJudge } =
  await import("../../../../src/mastra/workflows/ingestPriorReturn/visionJudge");

const userId = "owner-test";
const scope = { userId, filingId: crypto.randomUUID() };
const filename = "return-2024.pdf";
const group: ExtractionGroup = {
  id: "one",
  kind: "federal_schedule_1",
  pages: [1],
  formCodes: ["schedule_1"],
};
const notice = /ID redaction.*type.*chat/i;

/* A real one-page PDF: the import can parse and render it, so only the guard stops it. */
let bytes: Uint8Array;
let documentId: string;

beforeAll(async () => {
  new Mastra({
    workflows: { ingestPriorReturn: ingestPriorReturnWorkflow },
    storage: await createStorage(),
    logger: false,
  });
  await filings.createOwnerFiling({ ...scope, taxYear: 2025 });
  const pdf = await PDFDocument.create();
  pdf.addPage([50, 50]);
  bytes = await pdf.save();
  const stored = await createDocument({
    ...scope,
    category: "uploads",
    filename,
    storageSlug: "return-2024",
    extension: "pdf",
    bytes,
    mimeType: "application/pdf",
  });
  documentId = stored.id;
});

beforeEach(() => {
  vi.stubEnv("REDACT_IDS", "1");
  vi.stubEnv("CADE_MODEL", "anthropic/scripted");
  vi.stubEnv("CADE_MODEL_URL", "");
  vi.spyOn(Agent.prototype, "generate").mockResolvedValue({
    object: { pages: [], schedule1Lines: [] },
    usage: {},
  } as never);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("prior-year import with REDACT_IDS on", () => {
  it("is refused at the route with the reason, and starts no run", async () => {
    const app = new Hono();
    const route = startPriorYearIngestRoute as unknown as {
      path: string;
      handler: (ctx: never) => Response;
    };
    app.post(route.path, (ctx) => {
      const requestContext = new RequestContext([[MASTRA_RESOURCE_ID_KEY, userId]]);
      ctx.set("requestContext" as never, requestContext as never);
      return route.handler(ctx as never);
    });
    const response = await app.request(route.path, {
      method: "POST",
      body: JSON.stringify({ documentId }),
    });
    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: expect.stringMatching(notice) });
    expect(await runs.listPriorYearRuns(scope)).toEqual([]);
    expect(Agent.prototype.generate).not.toHaveBeenCalled();
  });

  it("is refused by the helper that starts a run, before a run exists", async () => {
    await expect(
      startPriorReturnIngest(scope, { filingTaxYear: 2025, documentId, filename }),
    ).rejects.toThrow(notice);
    expect(await runs.listPriorYearRuns(scope)).toEqual([]);
    expect(Agent.prototype.generate).not.toHaveBeenCalled();
  });

  it("sends no page when the PDF's bytes are handed to any step of the import", async () => {
    const ingest = { scope, runId: "none", filingTaxYear: 2025, filename };
    await expect(runPriorReturnIngestFromBytes({ ...ingest, bytes })).rejects.toThrow(notice);
    await expect(triagePriorReturnPdf(bytes, 1)).rejects.toThrow(notice);
    await expect(extractFormGroup(group, bytes, 2024)).rejects.toThrow(notice);
    const pages = [{ role: "user" as const, content: [{ type: "file", data: "JVBERi0=" }] }];
    await expect(runVisionJudge("test", "test", pages, triageBatchSchema)).rejects.toThrow(notice);
    expect(Agent.prototype.generate).not.toHaveBeenCalled();
  });

  it("fails with the reason when the workflow is started directly on a stored PDF", async () => {
    const runId = await runs.createPriorYearRun(scope, { documentId, filename });
    const run = await ingestPriorReturnWorkflow.createRun({ resourceId: userId });
    const result = await run.start({
      inputData: { runId, ...scope, filingTaxYear: 2025, documentId },
    });
    expect(result.status).toBe("failed");
    /* The run's row is what the web app shows the user. */
    expect(await runs.listPriorYearRuns(scope)).toMatchObject([
      { id: runId, status: "failed", error: expect.stringMatching(notice) },
    ]);
    expect(Agent.prototype.generate).not.toHaveBeenCalled();
  });
});

describe("prior-year import with REDACT_IDS off", () => {
  it("still builds PNG triage and native PDF extraction requests", async () => {
    vi.stubEnv("REDACT_IDS", "0");
    await triagePriorReturnPdf(bytes, 1);
    await extractFormGroup(group, bytes, 2024);
    const calls = vi.mocked(Agent.prototype.generate).mock.calls;
    expect(calls).toHaveLength(2);
    expect(JSON.stringify(calls[0][0])).toContain("image/png");
    expect(JSON.stringify(calls[1][0])).toContain("application/pdf");
  });
});
