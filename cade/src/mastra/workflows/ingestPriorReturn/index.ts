/*
 * Background Mastra workflow for ingesting a full prior-year (2024) tax return
 * PDF without overloading Cade's chat context:
 *   inspect (page count / encryption check) → chunked vision triage →
 *   per-form-group stateless vision extraction → atomic tax_facts write.
 * With REDACT_IDS on the same steps get the pages' text in place of pictures,
 * read on this computer and with tokens in it (pageTexts.ts).
 */

import { createStep, createWorkflow } from "@mastra/core/workflows";
import { z } from "zod";
import type { Scope } from "../../db/appDb";
import { readBlob } from "../../db/blobStore";
import {
  completePriorYearRun,
  createPriorYearRun,
  failPriorYearRun,
  updatePriorYearProgress,
} from "../../db/priorYearIngestRuns";
import { recordFacts } from "../../db/taxFacts";
import { getDocumentById } from "../../db/userDocuments";
import { redactIds } from "../../models";
import { ImportError, withoutDetails } from "./errors";
import { extractAllGroups } from "./extractors";
import { returnTexts } from "./pageTexts";
import { returnPictures } from "./pdfPages";
import type { ReturnPages } from "./returnPages";
import { buildPriorYearTaxFacts } from "./toFacts";
import { triagePriorReturnPdf } from "./triage";

export const ingestPriorReturnInputSchema = z.object({
  runId: z.string(),
  userId: z.string(),
  filingId: z.string(),
  filingTaxYear: z.number().int(),
  documentId: z.string(),
});
export type IngestPriorReturnInput = z.infer<typeof ingestPriorReturnInputSchema>;

export const ingestPriorReturnOutputSchema = z.object({
  runId: z.string(),
  status: z.enum(["completed", "failed"]),
  pageCount: z.number().int(),
  formsDetected: z.array(z.string()),
  factsWritten: z.array(z.string()),
  warnings: z.array(z.string()),
  tokens: z.object({ input: z.number().int(), output: z.number().int() }),
  durationMs: z.number().int(),
});
export type IngestPriorReturnOutput = z.infer<typeof ingestPriorReturnOutputSchema>;

async function saveRunResult(params: {
  scope: Scope;
  runId: string;
  started: number;
  pages: ReturnPages;
  plan: Awaited<ReturnType<typeof triagePriorReturnPdf>>;
  extracted: Awaited<ReturnType<typeof extractAllGroups>>;
  filingTaxYear: number;
  filename: string;
}): Promise<IngestPriorReturnOutput> {
  const { scope, runId, started, pages, plan, extracted, filingTaxYear, filename } = params;
  await updatePriorYearProgress(scope, runId, { stage: "saving" });
  const facts = buildPriorYearTaxFacts(
    scope,
    filingTaxYear,
    filename,
    extracted,
    plan.groups,
    plan.formsDetected,
  );
  const warnings = [...plan.warnings, ...pages.warnings];
  /* The card shows a run's warnings with the return it read. With no return to show, they are why. */
  if (facts.length === 0 && pages.warnings.length > 0) throw new ImportError(warnings.join(" "));
  if (facts.length > 0) await recordFacts(scope, facts);
  const factsWritten = facts.map((fact) => fact.key);
  const durationMs = Date.now() - started;
  await completePriorYearRun(scope, runId, {
    formsDetected: plan.formsDetected,
    factsWritten,
    warnings,
    durationMs,
  });
  return {
    runId,
    status: "completed",
    pageCount: pages.count,
    formsDetected: plan.formsDetected,
    factsWritten,
    warnings,
    tokens: {
      input: plan.tokens.input + extracted.tokens.input,
      output: plan.tokens.output + extracted.tokens.output,
    },
    durationMs,
  };
}

export interface IngestFromBytesParams {
  scope: Scope;
  runId: string;
  filingTaxYear: number;
  filename: string;
  bytes: Uint8Array;
}

async function ingest(params: IngestFromBytesParams): Promise<IngestPriorReturnOutput> {
  const started = Date.now();
  const { scope, runId, filingTaxYear, filename, bytes } = params;
  const expectedPriorYear = filingTaxYear - 1;
  const pages = redactIds() ? await returnTexts(scope, bytes) : await returnPictures(bytes);
  const pageCount = pages.count;
  await updatePriorYearProgress(scope, runId, { stage: "triaging", pageCount, pagesTriaged: 0 });

  const plan = await triagePriorReturnPdf(pages, {
    expectedPriorYear,
    onBatchDone: async (pagesTriaged) => {
      await updatePriorYearProgress(scope, runId, { pagesTriaged });
    },
  });
  await updatePriorYearProgress(scope, runId, {
    stage: "extracting",
    pagesTriaged: pageCount,
    groupsTotal: plan.groups.length,
    groupsCompleted: 0,
    formsDetected: plan.formsDetected,
  });

  const targetYear = plan.detectedReturnYear ?? expectedPriorYear;
  const extracted = await extractAllGroups(plan.groups, pages, targetYear, async (completed) => {
    await updatePriorYearProgress(scope, runId, { groupsCompleted: completed });
  });
  return saveRunResult({
    scope,
    runId,
    started,
    pages,
    plan,
    extracted,
    filingTaxYear,
    filename,
  });
}

/* Core runner shared by the Mastra workflow and the prior-year eval harness. */
export async function runPriorReturnIngestFromBytes(
  params: IngestFromBytesParams,
): Promise<IngestPriorReturnOutput> {
  try {
    return await ingest(params);
  } catch (error) {
    throw withoutDetails(error);
  }
}

const runStep = createStep({
  id: "run",
  inputSchema: ingestPriorReturnInputSchema,
  outputSchema: ingestPriorReturnOutputSchema,
  execute: async ({ inputData }) => {
    const scope: Scope = { userId: inputData.userId, filingId: inputData.filingId };
    const doc = await getDocumentById(scope, inputData.documentId);
    if (!doc) throw new Error(`Uploaded document ${inputData.documentId} not found.`);
    const bytes = new Uint8Array(await readBlob(doc.storagePath));
    return runPriorReturnIngestFromBytes({
      scope,
      runId: inputData.runId,
      filingTaxYear: inputData.filingTaxYear,
      filename: doc.filename,
      bytes,
    });
  },
});

export const ingestPriorReturnWorkflow = createWorkflow({
  id: "ingest-prior-return",
  description: "Vision-first multi-part ingestion of a prior-year tax return PDF into tax_facts.",
  inputSchema: ingestPriorReturnInputSchema,
  outputSchema: ingestPriorReturnOutputSchema,
  options: {
    onError: async ({ error, getInitData }) => {
      const input = ingestPriorReturnInputSchema.parse(getInitData());
      const scope: Scope = { userId: input.userId, filingId: input.filingId };
      await failPriorYearRun(scope, input.runId, error?.message ?? "unknown error", 0);
    },
  },
})
  .then(runStep)
  .commit();

/* Convenience helper for routes/evals: opens the run row and starts the workflow asynchronously. */
export async function startPriorReturnIngest(
  scope: Scope,
  input: { filingTaxYear: number; documentId: string; filename: string },
): Promise<string> {
  const runId = await createPriorYearRun(scope, {
    documentId: input.documentId,
    filename: input.filename,
  });
  const run = await ingestPriorReturnWorkflow.createRun({ resourceId: scope.userId });
  void run.startAsync({
    inputData: {
      runId,
      userId: scope.userId,
      filingId: scope.filingId,
      filingTaxYear: input.filingTaxYear,
      documentId: input.documentId,
    },
  });
  return runId;
}
