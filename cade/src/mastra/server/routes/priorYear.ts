/* HTTP routes for starting and tracking background prior-year return ingestion. */

import { MASTRA_RESOURCE_ID_KEY } from "@mastra/core/request-context";
import { registerApiRoute } from "@mastra/core/server";
import { z } from "zod";
import { resolveOwnerFilingForYear } from "../../db/filings";
import { listPriorYearRuns } from "../../db/priorYearIngestRuns";
import { getDocumentById } from "../../db/userDocuments";
import { redactIds } from "../../models";
import { ATTACHMENT_NOTICE } from "../../redact/attachments";
import { startPriorReturnIngest } from "../../workflows/ingestPriorReturn";
import { DEMO_TAX_YEAR } from "../demoSession";

const ingestBodySchema = z.object({
  documentId: z.string().min(1),
});

export const startPriorYearIngestRoute = registerApiRoute("/app/prior-year/ingest", {
  method: "POST",
  handler: async (ctx) => {
    const requestContext = ctx.get("requestContext");
    const userId = requestContext?.get(MASTRA_RESOURCE_ID_KEY) as string | undefined;
    if (!userId) return ctx.json({ error: "unauthorized" }, 401);

    if (redactIds()) return ctx.json({ error: ATTACHMENT_NOTICE }, 403);

    let rawBody: unknown;
    try {
      rawBody = await ctx.req.json();
    } catch {
      return ctx.json({ error: "invalid JSON body" }, 400);
    }
    const parsed = ingestBodySchema.safeParse(rawBody);
    if (!parsed.success) return ctx.json({ error: "documentId is required" }, 400);

    const filing = await resolveOwnerFilingForYear(userId, DEMO_TAX_YEAR);
    const scope = { userId, filingId: filing.id };
    const doc = await getDocumentById(scope, parsed.data.documentId);
    if (!doc) return ctx.json({ error: "document not found" }, 404);

    const isPdf = doc.mimeType === "application/pdf" || doc.filename.toLowerCase().endsWith(".pdf");
    if (!isPdf) {
      return ctx.json({ error: "prior-year return must be a PDF file" }, 400);
    }

    const runId = await startPriorReturnIngest(scope, {
      filingTaxYear: filing.taxYear,
      documentId: doc.id,
      filename: doc.filename,
    });
    return ctx.json({ runId, status: "running" }, 202);
  },
});

export const listPriorYearRunsRoute = registerApiRoute("/app/prior-year/runs", {
  method: "GET",
  handler: async (ctx) => {
    const requestContext = ctx.get("requestContext");
    const userId = requestContext?.get(MASTRA_RESOURCE_ID_KEY) as string | undefined;
    if (!userId) return ctx.json({ error: "unauthorized" }, 401);

    const filing = await resolveOwnerFilingForYear(userId, DEMO_TAX_YEAR);
    const runs = await listPriorYearRuns({ userId, filingId: filing.id }, 10);
    return ctx.json({ runs });
  },
});
