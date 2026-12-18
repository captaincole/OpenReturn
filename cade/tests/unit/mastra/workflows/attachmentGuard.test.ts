import { PDFDocument } from "@cantoo/pdf-lib";
import { Agent } from "@mastra/core/agent";
import { MASTRA_RESOURCE_ID_KEY, RequestContext } from "@mastra/core/request-context";
import { Hono } from "hono";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { startPriorYearIngestRoute } from "../../../../src/mastra/server/routes/priorYear";
import {
  runPriorReturnIngestFromBytes,
  startPriorReturnIngest,
} from "../../../../src/mastra/workflows/ingestPriorReturn";
import { extractFormGroup } from "../../../../src/mastra/workflows/ingestPriorReturn/extractors";
import { triageBatchSchema } from "../../../../src/mastra/workflows/ingestPriorReturn/schemas";
import {
  triagePriorReturnPdf,
  type ExtractionGroup,
} from "../../../../src/mastra/workflows/ingestPriorReturn/triage";
import { runVisionJudge } from "../../../../src/mastra/workflows/ingestPriorReturn/visionJudge";

const group: ExtractionGroup = {
  id: "one",
  kind: "federal_schedule_1",
  pages: [1],
  formCodes: ["schedule_1"],
};
const notice = /ID redaction.*type.*chat/i;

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

describe("prior-year PDF guard", () => {
  it("refuses an authenticated import before looking up a document or starting a run", async () => {
    const app = new Hono();
    const route = startPriorYearIngestRoute as unknown as {
      path: string;
      handler: (ctx: never) => Response;
    };
    app.post(route.path, (ctx) => {
      const requestContext = new RequestContext([[MASTRA_RESOURCE_ID_KEY, "owner"]]);
      ctx.set("requestContext" as never, requestContext as never);
      return route.handler(ctx as never);
    });
    const response = await app.request(route.path, {
      method: "POST",
      body: JSON.stringify({ documentId: "synthetic" }),
    });
    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: expect.stringMatching(notice) });
  });

  it("stops the byte runner, triage, extraction and judge before rendering or generation", async () => {
    /* These unreadable bytes would fail to parse if the guard ran too late. */
    const bytes = new Uint8Array([37, 80, 68, 70]);
    await expect(
      startPriorReturnIngest(
        { userId: "owner", filingId: "test" },
        { filingTaxYear: 2025, documentId: "synthetic", filename: "test.pdf" },
      ),
    ).rejects.toThrow(notice);
    await expect(
      runPriorReturnIngestFromBytes({
        scope: { userId: "owner", filingId: "test" },
        runId: "test",
        filingTaxYear: 2025,
        filename: "test.pdf",
        bytes,
      }),
    ).rejects.toThrow(notice);
    await expect(triagePriorReturnPdf(bytes, 1)).rejects.toThrow(notice);
    await expect(extractFormGroup(group, bytes, 2024)).rejects.toThrow(notice);
    await expect(
      runVisionJudge("test", "test", [{ role: "user", content: [] }], triageBatchSchema),
    ).rejects.toThrow(notice);
    expect(Agent.prototype.generate).not.toHaveBeenCalled();
  });

  it("still builds PNG triage and native PDF extraction requests with redaction off", async () => {
    vi.stubEnv("REDACT_IDS", "0");
    const pdf = await PDFDocument.create();
    pdf.addPage([50, 50]);
    const bytes = await pdf.save();
    await triagePriorReturnPdf(bytes, 1);
    await extractFormGroup(group, bytes, 2024);
    const calls = vi.mocked(Agent.prototype.generate).mock.calls;
    expect(calls).toHaveLength(2);
    expect(JSON.stringify(calls[0][0])).toContain("image/png");
    expect(JSON.stringify(calls[1][0])).toContain("application/pdf");
  });
});
