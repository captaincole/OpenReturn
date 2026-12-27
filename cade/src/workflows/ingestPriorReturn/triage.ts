/*
 * Stage 1 — Vision Triage: classifies every page of a prior-year tax return PDF
 * in small batches (8 pages at a time at 0.9x scale), drops boilerplate pages,
 * and groups relevant pages into focused <=6-page form-group extraction jobs.
 */

import { stopIfFilesRemain } from "../../redact/attachments";
import { pageParts, TRIAGE_RENDER_SCALE } from "./pdfPages";
import type { ReaderTools } from "./readerTools";
import { triageBatchSchema, type FormCode, type TriagedPage } from "./schemas";

export const TRIAGE_BATCH_SIZE = 8;
export const MAX_GROUP_PAGES = 6;
const TRIAGE_CONCURRENCY = 3;

export type ExtractionGroupKind =
  | "federal_core"
  | "federal_schedule_1"
  | "federal_itemized"
  | "federal_capital_gains"
  | "federal_amt_carryovers"
  | "federal_entities"
  | "california_core";

export interface ExtractionGroup {
  id: string;
  kind: ExtractionGroupKind;
  pages: number[];
  formCodes: FormCode[];
}

export interface TriagePlan {
  pages: TriagedPage[];
  groups: ExtractionGroup[];
  detectedReturnYear: number | null;
  formsDetected: string[];
  boilerplatePages: number[];
  warnings: string[];
  tokens: { input: number; output: number };
}

const TRIAGE_INSTRUCTIONS = `You classify pages of a tax return PDF.
For every page image provided, identify:
- page: the exact Original Page number written above the image
- formCode: the closest IRS/FTB form code from the allowed enum
- taxYear: the 4-digit tax year printed on the form (null if none)
- jurisdiction: "federal" for IRS forms, "CA" for California FTB forms, "other" for another state, or null
- title: brief form heading printed at the top (e.g. "Form 1040 (2024)", "Schedule E Part I", "Cover Letter")

Use "boilerplate" for cover letters, filing instructions, client summaries with no carryovers, e-file Form 8879 / FTB 8453, payment vouchers (1040-V / 540-ES), privacy notices, and blank pages.
Use "carryover_worksheet" for Capital Loss Carryover Worksheets, QBI Loss Tracking, or Carryforward Summary pages.
Use "basis_worksheet" for Partner Basis Worksheets or Shareholder Basis Worksheets.
Use "supporting_statement" for numbered CPA supporting statements (e.g. "Statement 1", "Federal Statements").`;

const GROUP_MAP: Partial<Record<FormCode, ExtractionGroupKind>> = {
  form_1040: "federal_core",
  schedule_1: "federal_schedule_1",
  schedule_2: "federal_core",
  schedule_3: "federal_core",
  schedule_a: "federal_itemized",
  form_4952: "federal_itemized",
  schedule_d: "federal_capital_gains",
  carryover_worksheet: "federal_capital_gains",
  form_6251: "federal_amt_carryovers",
  form_8801: "federal_amt_carryovers",
  form_8606: "federal_amt_carryovers",
  form_8995: "federal_amt_carryovers",
  form_1116: "federal_amt_carryovers",
  form_172: "federal_amt_carryovers",
  schedule_b: "federal_entities",
  schedule_c: "federal_entities",
  schedule_e: "federal_entities",
  form_4562: "federal_entities",
  form_7203: "federal_entities",
  form_8582: "federal_entities",
  form_8829: "federal_entities",
  form_2441: "federal_entities",
  schedule_h: "federal_entities",
  basis_worksheet: "federal_entities",
  form_540: "california_core",
  schedule_ca: "california_core",
  schedule_d_ca: "california_core",
  schedule_p_ca: "california_core",
  ftb_3510: "california_core",
  ftb_3526: "california_core",
  ftb_3801: "california_core",
  ftb_3805v: "california_core",
  ftb_3885a: "california_core",
};

function chunkArray<Item>(items: readonly Item[], size: number): Item[][] {
  const chunks: Item[][] = [];
  for (let i = 0; i < items.length; i += size) chunks.push(items.slice(i, i + size));
  return chunks;
}

async function runWithConcurrency<Input, Output>(
  items: readonly Input[],
  limit: number,
  worker: (item: Input) => Promise<Output>,
): Promise<Output[]> {
  const results = new Array<Output>(items.length);
  let cursor = 0;
  async function next(): Promise<void> {
    while (cursor < items.length) {
      const index = cursor++;
      results[index] = await worker(items[index]);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, () => next()));
  return results;
}

function detectReturnYear(pages: readonly TriagedPage[]): number | null {
  const counts = new Map<number, number>();
  for (const page of pages) {
    if (page.formCode === "boilerplate" || !page.taxYear) continue;
    const weight = page.formCode === "form_1040" || page.formCode === "form_540" ? 5 : 1;
    counts.set(page.taxYear, (counts.get(page.taxYear) ?? 0) + weight);
  }
  let bestYear: number | null = null;
  let bestWeight = 0;
  for (const [year, weight] of counts) {
    if (weight > bestWeight) {
      bestYear = year;
      bestWeight = weight;
    }
  }
  return bestYear;
}

function buildGroupsAndForms(sorted: readonly TriagedPage[]): {
  groups: ExtractionGroup[];
  formsDetected: string[];
} {
  const byKind = new Map<ExtractionGroupKind, TriagedPage[]>();
  const formsSet = new Set<string>();
  for (const page of sorted) {
    if (page.formCode !== "boilerplate" && page.formCode !== "other") formsSet.add(page.formCode);
    const kind = GROUP_MAP[page.formCode];
    if (!kind) continue;
    const list = byKind.get(kind) ?? [];
    list.push(page);
    byKind.set(kind, list);
  }
  const groups: ExtractionGroup[] = [];
  for (const [kind, kindPages] of byKind) {
    const chunks = chunkArray(kindPages, MAX_GROUP_PAGES);
    chunks.forEach((chunk, index) => {
      groups.push({
        id: chunks.length > 1 ? `${kind}_${index + 1}` : kind,
        kind,
        pages: chunk.map((item) => item.page),
        formCodes: Array.from(new Set(chunk.map((item) => item.formCode))),
      });
    });
  }
  return { groups, formsDetected: Array.from(formsSet) };
}

/* Pure planner: filters boilerplate, checks year/1040-X warnings, chunks groups to <= 6 pages. */
export function planExtractionGroups(
  pages: readonly TriagedPage[],
  expectedYear?: number,
): Omit<TriagePlan, "tokens"> {
  const sorted = [...pages].sort((left, right) => left.page - right.page);
  const boilerplatePages = sorted
    .filter((page) => page.formCode === "boilerplate")
    .map((page) => page.page);
  const warnings: string[] = [];
  if (sorted.some((page) => page.formCode === "form_1040x")) {
    warnings.push("Amended return (Form 1040-X) detected; verify final adjusted figures.");
  }
  const detectedReturnYear = detectReturnYear(sorted);
  if (expectedYear && detectedReturnYear !== null && detectedReturnYear !== expectedYear) {
    warnings.push(
      `Detected tax year ${detectedReturnYear} (expected ${expectedYear}); verify you uploaded the right year's return.`,
    );
  }
  const { groups, formsDetected } = buildGroupsAndForms(sorted);
  return { pages: sorted, groups, detectedReturnYear, formsDetected, boilerplatePages, warnings };
}

export async function triagePriorReturnPdf(
  tools: ReaderTools,
  bytes: Uint8Array,
  pageCount: number,
  opts: { expectedYear?: number; onBatchDone?: (pagesTriaged: number) => void } = {},
): Promise<TriagePlan> {
  const allPages = Array.from({ length: pageCount }, (_, index) => index + 1);
  const batches = chunkArray(allPages, TRIAGE_BATCH_SIZE);
  let triagedCount = 0;
  let inputTokens = 0;
  let outputTokens = 0;

  const batchOutputs = await runWithConcurrency(batches, TRIAGE_CONCURRENCY, async (batch) => {
    const prompt = `Classify these ${batch.length} tax return pages (Original Pages ${batch.join(", ")}). Return one entry per page.`;
    /* Always a picture of each page, with its number above it, so the numbers never drift. */
    const pages = await pageParts(tools, bytes, batch, {
      scale: TRIAGE_RENDER_SCALE,
      asPdf: false,
    });
    stopIfFilesRemain([{ content: pages }]);
    const judged = await tools.ask({
      name: "prior-year-triage",
      instructions: TRIAGE_INSTRUCTIONS,
      parts: [{ type: "text", text: prompt }, ...pages],
      schema: triageBatchSchema,
    });
    inputTokens += judged.inputTokens;
    outputTokens += judged.outputTokens;
    triagedCount += batch.length;
    opts.onBatchDone?.(triagedCount);
    return judged.output.pages;
  });

  const plan = planExtractionGroups(batchOutputs.flat(), opts.expectedYear);
  return { ...plan, tokens: { input: inputTokens, output: outputTokens } };
}
