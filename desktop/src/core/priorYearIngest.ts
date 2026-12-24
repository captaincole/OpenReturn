/*
 * Mastra-free, WebView-native Prior-Year Return Ingest Pipeline (PR #1116).
 *
 * Reads a full multi-page 2024 Federal/CA tax return PDF right in the desktop app
 * using pdfjs-dist (zero @napi-rs/canvas C++!), extracts structured 1040 / Schedule 1 /
 * Schedule A / Schedule D / Form 540 / carryover facts via the Rust Keychain LLM proxy,
 * and writes canonical `prior_year_return.*` facts that @openreturn/engine's
 * `resolvePriorYearFacts` & `priorYearWorkpaper` consume automatically.
 */

import { PRIOR_YEAR_RETURN_CATEGORY, PRIOR_YEAR_RETURN_KEYS } from "@openreturn/engine/facts";
import { z } from "zod";
import type { DesktopKernel } from "../kernel/types";
import type { FilingStore } from "./filingStore";
import { generateStructured, type LlmAttachment, type ModelConfig } from "./llm";
import { callOneTool } from "./oneToolCall";
import { loadPdfjs, pageTextItems } from "./pdfjs";
import { zodToParameters } from "./tools";
import { tracedTransport } from "./trace";

const priorYearExtractSchema = z.object({
  returnYear: z.number().int().default(2024),
  federalForm1040: z
    .object({
      filingStatus: z
        .enum([
          "single",
          "married_filing_jointly",
          "married_filing_separately",
          "head_of_household",
          "qualifying_surviving_spouse",
        ])
        .nullable()
        .optional(),
      itemized: z.boolean().nullable().optional(),
      digitalAssets: z.boolean().nullable().optional(),
      taxpayer: z
        .object({
          firstName: z.string().optional(),
          lastName: z.string().optional(),
          occupation: z.string().optional(),
        })
        .optional(),
      spouse: z
        .object({
          firstName: z.string().optional(),
          lastName: z.string().optional(),
          occupation: z.string().optional(),
        })
        .optional(),
      address: z
        .object({
          street: z.string().optional(),
          apt: z.string().optional(),
          city: z.string().optional(),
          state: z.string().optional(),
          zip: z.string().optional(),
        })
        .optional(),
      dependents: z
        .array(
          z.object({
            firstName: z.string(),
            lastName: z.string(),
            relationship: z.string(),
            childTaxCredit: z.boolean().optional(),
          }),
        )
        .default([]),
      lines: z
        .object({
          line1z: z.number().optional(),
          line2a: z.number().optional(),
          line2b: z.number().optional(),
          line3a: z.number().optional(),
          line3b: z.number().optional(),
          line4b: z.number().optional(),
          line5b: z.number().optional(),
          line6b: z.number().optional(),
          line7: z.number().optional(),
          line8: z.number().optional(),
          line9: z.number().optional(),
          line10: z.number().optional(),
          line11: z.number().optional(),
          line12: z.number().optional(),
          line15: z.number().optional(),
          line24: z.number().optional(),
          line33: z.number().optional(),
          line34: z.number().optional(),
          line36: z.number().optional(),
          line37: z.number().optional(),
        })
        .default({}),
    })
    .nullable()
    .optional(),
  schedule1: z
    .object({
      line1: z.number().optional(),
      line2a: z.number().optional(),
      line3: z.number().optional(),
      line4: z.number().optional(),
      line5: z.number().optional(),
      line6: z.number().optional(),
      line7: z.number().optional(),
      line8z: z.number().optional(),
      line10: z.number().optional(),
    })
    .nullable()
    .optional(),
  scheduleA: z
    .object({
      line5e: z.number().optional(),
      line14: z.number().optional(),
      line17: z.number().optional(),
    })
    .nullable()
    .optional(),
  scheduleD: z
    .object({
      line7: z.number().optional(),
      line15: z.number().optional(),
      line16: z.number().optional(),
      line21: z.number().optional(),
    })
    .nullable()
    .optional(),
  caForm540: z
    .object({
      returnForm: z.enum(["540", "540NR"]).default("540"),
      lines: z
        .object({
          line17: z.number().optional(),
          line18: z.number().optional(),
          line19: z.number().optional(),
          line64: z.number().optional(),
          line78: z.number().optional(),
          line97: z.number().optional(),
          line98: z.number().optional(),
          line111: z.number().optional(),
          line115: z.number().optional(),
        })
        .default({}),
    })
    .nullable()
    .optional(),
  recurringSources: z
    .object({
      formsPresent: z.array(z.string()).default([]),
      hasForeignAccounts: z.boolean().default(false),
      hasHouseholdEmployee: z.boolean().default(false),
    })
    .nullable()
    .optional(),
  warnings: z.array(z.string()).default([]),
});

export interface PriorYearIngestResult {
  runId: string;
  pageCount: number;
  formsDetected: string[];
  factsWritten: string[];
  warnings: string[];
  durationMs: number;
}

/** Extracts text page-by-page using pdfjs-dist right inside the WebView (zero C++). */
async function extractPdfPageTexts(pdfBytes: Uint8Array): Promise<string[]> {
  const pdfjs = await loadPdfjs();
  const doc = await pdfjs.getDocument({ data: pdfBytes.slice() }).promise;
  const pages: string[] = [];
  const limit = Math.min(doc.numPages, 80);

  for (let pageNumber = 1; pageNumber <= limit; pageNumber += 1) {
    const page = await doc.getPage(pageNumber);
    const text = (await pageTextItems(page)).join(" ").replace(/\s+/g, " ").trim();
    if (text.length > 0) {
      pages.push(`--- PAGE ${pageNumber} ---\n${text.slice(0, 3500)}`);
    }
  }
  await doc.destroy();
  return pages;
}

export type PriorYearExtract = z.infer<typeof priorYearExtractSchema>;

/*
 * A model often writes null for a line the return does not show. In this reading a line
 * that is not shown is left out, so a null means the same and is dropped before the check.
 */
function withoutNulls(value: unknown): unknown {
  if (Array.isArray(value)) return value.filter((item) => item !== null).map(withoutNulls);
  if (value === null || typeof value !== "object") return value;
  const kept = Object.entries(value).filter(([, item]) => item !== null);
  return Object.fromEntries(kept.map(([key, item]) => [key, withoutNulls(item)]));
}

const EXTRACTOR_RULES = [
  "You are OpenReturn's prior-year tax return extractor.",
  "Read the prior-year Federal Form 1040, Schedule 1, Schedule A, Schedule D, and California Form 540 pages.",
  "Extract ONLY numbers clearly printed on the return. Omit blank lines instead of guessing 0.",
  "Pay special attention to: 1040 lines 1z–37 (including line 36 overpayment applied to next year), Schedule 1 Part I lines 1–8z, Schedule A lines 5e/14/17, Schedule D lines 7/15/16/21 (for capital loss carryover), and CA 540 lines 17/18/19/64/78/97/98/111/115.",
].join("\n");

const SCAN_TOOL = "record_filed_return";

/**
 * The model step for a scan: the PDF has no text in it, so the model reads the
 * pages themselves. Only a model that takes a whole PDF can do this.
 */
async function extractFromScan(args: {
  kernel: DesktopKernel;
  model: ModelConfig;
  filename: string;
  attachment: LlmAttachment;
  onStage?: (stage: string) => void;
}): Promise<PriorYearExtract> {
  args.onStage?.(`The file is a scan: ${args.model.model} reads the pages themselves`);
  const raw = await callOneTool({
    kernel: args.kernel,
    model: args.model,
    attachment: args.attachment,
    system: EXTRACTOR_RULES,
    prompt: `Call ${SCAN_TOOL} once with the lines of the filed return in the attached file "${args.filename}".`,
    tool: {
      name: SCAN_TOOL,
      description: "Records the lines read from a filed tax return.",
      parameters: zodToParameters(priorYearExtractSchema),
    },
  });
  return priorYearExtractSchema.parse(withoutNulls(raw));
}

/** The model step: the lines of last year's return, from the text of its pages. */
async function extractFromPageTexts(args: {
  kernel: DesktopKernel;
  model: ModelConfig;
  filename: string;
  pageTexts: string[];
  onStage?: (stage: string) => void;
}): Promise<PriorYearExtract> {
  /* Prioritize core federal/CA return pages and keep prompt cleanly bounded */
  const combinedText = args.pageTexts.join("\n\n").slice(0, 65_000);
  args.onStage?.(`Extracting prior-year lines & carryovers across ${args.pageTexts.length} pages…`);

  return generateStructured({
    transport: tracedTransport(args.kernel.llm, args.kernel.db, "read: prior-year return"),
    config: args.model,
    system: EXTRACTOR_RULES,
    prompt: `Filename: ${args.filename}\n\nExtracted PDF text:\n${combinedText}`,
    schema: priorYearExtractSchema,
  });
}

/**
 * Reads a filed return once, with no return to record it in: the document shelf
 * keeps the result, and a return of the next tax year records it later.
 */
export async function extractPriorYearReturn(args: {
  kernel: DesktopKernel;
  model: ModelConfig;
  filename: string;
  pdfBytes: Uint8Array;
  /** The same file as the model takes it, for a scan that has no text. */
  attachment?: LlmAttachment;
  onStage?: (stage: string) => void;
}): Promise<PriorYearExtract> {
  args.onStage?.("Reading the text of each page");
  const pageTexts = await extractPdfPageTexts(args.pdfBytes);
  if (pageTexts.length === 0) {
    if (args.attachment?.isPdfNative)
      return extractFromScan({ ...args, attachment: args.attachment });
    throw new Error(
      "This PDF is a scan with no text in it. Only a model that reads a whole PDF can read it: choose Anthropic for Cade, then analyze again.",
    );
  }
  return extractFromPageTexts({ ...args, pageTexts });
}

/** Records what was read of last year's return as the facts the engine carries forward. No model call. */
export async function recordPriorYearExtract(args: {
  store: FilingStore;
  filingId: string;
  filingTaxYear: number;
  filename: string;
  extracted: PriorYearExtract;
}): Promise<{ formsDetected: string[]; factsWritten: string[] }> {
  const { store, filingId, filingTaxYear, filename, extracted } = args;
  const sourceNote = `Prior-year return PDF: ${filename} (${extracted.returnYear})`;
  const factsWritten: string[] = [];
  const formsDetected: string[] = [];

  if (extracted.federalForm1040) {
    formsDetected.push("Form 1040");
    await store.recordFact(filingId, filingTaxYear, {
      category: PRIOR_YEAR_RETURN_CATEGORY,
      key: PRIOR_YEAR_RETURN_KEYS.form1040,
      value: {
        returnYear: extracted.returnYear,
        ...extracted.federalForm1040,
      },
      sourceNote,
    });
    factsWritten.push(PRIOR_YEAR_RETURN_KEYS.form1040);
  }

  if (
    extracted.schedule1 &&
    Object.values(extracted.schedule1).some((value) => value !== undefined)
  ) {
    formsDetected.push("Schedule 1");
    await store.recordFact(filingId, filingTaxYear, {
      category: PRIOR_YEAR_RETURN_CATEGORY,
      key: PRIOR_YEAR_RETURN_KEYS.schedule1,
      value: { returnYear: extracted.returnYear, ...extracted.schedule1 },
      sourceNote,
    });
    factsWritten.push(PRIOR_YEAR_RETURN_KEYS.schedule1);
  }

  if (
    extracted.scheduleA &&
    Object.values(extracted.scheduleA).some((value) => value !== undefined)
  ) {
    formsDetected.push("Schedule A");
    await store.recordFact(filingId, filingTaxYear, {
      category: PRIOR_YEAR_RETURN_CATEGORY,
      key: PRIOR_YEAR_RETURN_KEYS.scheduleA,
      value: { returnYear: extracted.returnYear, ...extracted.scheduleA },
      sourceNote,
    });
    factsWritten.push(PRIOR_YEAR_RETURN_KEYS.scheduleA);
  }

  if (
    extracted.scheduleD &&
    Object.values(extracted.scheduleD).some((value) => value !== undefined)
  ) {
    formsDetected.push("Schedule D");
    await store.recordFact(filingId, filingTaxYear, {
      category: PRIOR_YEAR_RETURN_CATEGORY,
      key: PRIOR_YEAR_RETURN_KEYS.scheduleD,
      value: { returnYear: extracted.returnYear, ...extracted.scheduleD },
      sourceNote,
    });
    factsWritten.push(PRIOR_YEAR_RETURN_KEYS.scheduleD);
  }

  if (
    extracted.caForm540 &&
    Object.values(extracted.caForm540.lines).some((value) => value !== undefined)
  ) {
    formsDetected.push(`CA Form ${extracted.caForm540.returnForm}`);
    await store.recordFact(filingId, filingTaxYear, {
      category: PRIOR_YEAR_RETURN_CATEGORY,
      key: PRIOR_YEAR_RETURN_KEYS.form540,
      value: {
        returnYear: extracted.returnYear,
        returnForm: extracted.caForm540.returnForm,
        lines: extracted.caForm540.lines,
      },
      sourceNote,
    });
    factsWritten.push(PRIOR_YEAR_RETURN_KEYS.form540);
  }

  if (extracted.recurringSources) {
    await store.recordFact(filingId, filingTaxYear, {
      category: PRIOR_YEAR_RETURN_CATEGORY,
      key: PRIOR_YEAR_RETURN_KEYS.recurringSources,
      value: {
        returnYear: extracted.returnYear,
        ...extracted.recurringSources,
      },
      sourceNote,
    });
    factsWritten.push(PRIOR_YEAR_RETURN_KEYS.recurringSources);
  }

  return { formsDetected, factsWritten };
}

export async function ingestPriorYearReturnPdf(args: {
  kernel: DesktopKernel;
  store: FilingStore;
  model: ModelConfig;
  filingId: string;
  filingTaxYear: number;
  filename: string;
  pdfBytes: Uint8Array;
  onStage?: (stage: string) => void;
}): Promise<PriorYearIngestResult> {
  const started = performance.now();
  const { kernel, store, model, filingId, filingTaxYear, filename, pdfBytes, onStage } = args;

  onStage?.("Saving PDF to local document vault…");
  const savedDoc = await store.saveUserDocument({
    filingId,
    category: "uploads",
    filename,
    mimeType: "application/pdf",
    bytes: pdfBytes,
  });

  onStage?.("Reading PDF pages with pdfjs-dist…");
  const pageTexts = await extractPdfPageTexts(pdfBytes);
  const runId = await store.createPriorYearRun({
    filingId,
    documentId: savedDoc.id,
    filename,
    pageCount: pageTexts.length,
    stage: "extracting",
  });

  try {
    if (pageTexts.length === 0) {
      throw new Error(
        "No selectable text found in PDF (scanned image PDF). For scanned prior-year returns, attach individual pages in Cade Chat so Cade can read them visually.",
      );
    }

    const extracted = await extractFromPageTexts({ kernel, model, filename, pageTexts, onStage });
    const { formsDetected, factsWritten } = await recordPriorYearExtract({
      store,
      filingId,
      filingTaxYear,
      filename,
      extracted,
    });

    const durationMs = Math.round(performance.now() - started);
    await store.finishPriorYearRun({
      runId,
      status: "completed",
      stage: "done",
      formsDetected,
      factsWritten,
      warnings: extracted.warnings,
      error: null,
      durationMs,
    });

    return {
      runId,
      pageCount: pageTexts.length,
      formsDetected,
      factsWritten,
      warnings: extracted.warnings,
      durationMs,
    };
  } catch (err) {
    const durationMs = Math.round(performance.now() - started);
    const message = err instanceof Error ? err.message : String(err);
    await store.finishPriorYearRun({
      runId,
      status: "failed",
      stage: "failed",
      formsDetected: [],
      factsWritten: [],
      warnings: [],
      error: message,
      durationMs,
    });
    throw err;
  }
}
