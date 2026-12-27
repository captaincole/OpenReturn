/*
 * Reads a filed return: looks at every page to find its form, then reads the pages of each
 * group of forms with a schema of their own. The result is the facts that a return of the next
 * year takes. Nothing is stored here.
 */
import { extractAllGroups } from "./extractors";
import { countPages } from "./pdfPages";
import { stopIfReadingLocally, type ReaderTools } from "./readerTools";
import { buildPriorYearFacts, type PriorYearFact } from "./toFacts";
import { triagePriorReturnPdf } from "./triage";

export interface FiledReturnReading {
  /** The tax year of the return that was read. */
  returnYear: number;
  pageCount: number;
  formsDetected: string[];
  warnings: string[];
  facts: PriorYearFact[];
  tokens: { input: number; output: number };
}

export type ReadingStage =
  { stage: "pages"; done: number; total: number } | { stage: "forms"; done: number; total: number };

export async function readFiledReturn(args: {
  tools: ReaderTools;
  bytes: Uint8Array;
  filename: string;
  /** The year the return should be for. With none, any year is fine. */
  expectedYear?: number;
  onStage?: (stage: ReadingStage) => void;
}): Promise<FiledReturnReading> {
  stopIfReadingLocally();
  const { tools, bytes, filename, expectedYear } = args;
  const tell = args.onStage ?? (() => undefined);
  const pageCount = await countPages(bytes);
  tell({ stage: "pages", done: 0, total: pageCount });
  const plan = await triagePriorReturnPdf(tools, bytes, pageCount, {
    expectedYear,
    onBatchDone: (done) => tell({ stage: "pages", done, total: pageCount }),
  });
  if (plan.groups.length === 0)
    throw new Error("No page of a tax return was found in this file. Is it a Form 1040 or a 540?");

  const total = plan.groups.length;
  tell({ stage: "forms", done: 0, total });
  const seenYear = plan.detectedReturnYear ?? expectedYear;
  const extracted = await extractAllGroups(tools, plan.groups, bytes, seenYear, (done) =>
    tell({ stage: "forms", done, total }),
  );
  const returnYear =
    extracted.federalCore?.returnYear || extracted.californiaCore?.returnYear || seenYear;
  if (!returnYear) throw new Error("The tax year of this return could not be read.");
  return {
    returnYear,
    pageCount,
    formsDetected: plan.formsDetected,
    warnings: plan.warnings,
    facts: buildPriorYearFacts({
      returnYear,
      filename,
      bundle: extracted,
      groups: plan.groups,
      formsDetected: plan.formsDetected,
    }),
    tokens: {
      input: plan.tokens.input + extracted.tokens.input,
      output: plan.tokens.output + extracted.tokens.output,
    },
  };
}
