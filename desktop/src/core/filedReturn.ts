/*
 * The one reader of a filed return, for both places that take one: Documents (the person's own
 * last return) and Analyze a Return (anybody's). The reader is Cade's
 * (cade/src/workflows/ingestPriorReturn); here it gets the app's model and pictures.
 */
import {
  readFiledReturn,
  type FiledReturnReading,
  type ReadingStage,
} from "../../../cade/src/workflows/ingestPriorReturn/readFiledReturn";
import type { ReaderTools } from "../../../cade/src/workflows/ingestPriorReturn/readerTools";
import type { DesktopKernel } from "../kernel/types";
import { askStructured } from "./askStructured";
import type { FilingRecord, FilingStore } from "./filingStore";
import type { ModelConfig } from "./llm";
import { renderPdfPages } from "./pdfRasterizer";
import { tracedTransport } from "./trace";

export type { FiledReturnReading };

function toolsOf(kernel: Pick<DesktopKernel, "llm" | "db">, model: ModelConfig): ReaderTools {
  return {
    readsPdf: model.provider === "anthropic" || model.provider === "google",
    async ask({ name, instructions, parts, schema }) {
      const { output, usage } = await askStructured({
        transport: tracedTransport(kernel.llm, kernel.db, `read: ${name}`),
        config: model,
        name,
        system: instructions,
        parts,
        schema,
      });
      return { output, inputTokens: usage?.input ?? 0, outputTokens: usage?.output ?? 0 };
    },
    async renderPages(bytes, pages, scale) {
      const drawn = await renderPdfPages(bytes, pages, scale);
      return drawn.map(({ pageNumber, pngBase64 }) => ({ page: pageNumber, base64Png: pngBase64 }));
    },
  };
}

function inWords({ stage, done, total }: ReadingStage): string {
  return stage === "pages"
    ? `Looking at each page: ${done} of ${total}`
    : `Reading the forms: part ${Math.min(done + 1, total)} of ${total}`;
}

export function readReturnPdf(args: {
  kernel: Pick<DesktopKernel, "llm" | "db">;
  model: ModelConfig;
  bytes: Uint8Array;
  filename: string;
  onStage?: (words: string) => void;
}): Promise<FiledReturnReading> {
  const { kernel, model, bytes, filename, onStage } = args;
  return readFiledReturn({
    tools: toolsOf(kernel, model),
    bytes,
    filename,
    onStage: (stage) => onStage?.(inWords(stage)),
  });
}

/** Null for a reading that an earlier version of the app stored: the file must be read again. */
export function filedReturnIn(input: Record<string, unknown> | null): FiledReturnReading | null {
  return Array.isArray(input?.facts) ? (input as unknown as FiledReturnReading) : null;
}

/** Records what was read in the return of the next year. No model call. */
export async function recordFiledReturn(
  store: FilingStore,
  filing: FilingRecord,
  reading: FiledReturnReading,
): Promise<void> {
  for (const { category, key, value, sourceNote } of reading.facts)
    await store.recordFact(filing.id, filing.taxYear, { category, key, value, sourceNote });
}

const isDigits = (text: string, count: number) =>
  text.length === count && [...text].every((digit) => digit >= "0" && digit <= "9");

/* "400-00-1234". An employer's number has other groups: "12-3456789". */
function isSsn(word: string): boolean {
  const [area, group, serial, ...rest] = word.split("-");
  return (
    rest.length === 0 && isDigits(area, 3) && isDigits(group ?? "", 2) && isDigits(serial ?? "", 4)
  );
}

const withoutSsnWords = (text: string) =>
  text
    .split(" ")
    .map((word) => (isSsn(word) ? "[number removed]" : word))
    .join(" ");

/* "ssn", "insuredSsn", and the number of a student on a Form 1098-T. */
const namesSsn = (key: string) => key.toLowerCase().endsWith("ssn") || key === "studentTin";

/** A value of a fact with no Social Security number in it, at any depth. */
export function valueWithoutSsns(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(valueWithoutSsns);
  if (typeof value === "string") return withoutSsnWords(value);
  if (typeof value !== "object" || value === null) return value;
  const kept = Object.entries(value).filter(([key]) => !namesSsn(key));
  return Object.fromEntries(kept.map(([key, item]) => [key, valueWithoutSsns(item)]));
}

/**
 * The same reading with no Social Security number: the person studies somebody's return. The
 * file itself stays on this computer as it was added.
 */
export function withoutSsns(reading: FiledReturnReading): FiledReturnReading {
  return {
    ...reading,
    facts: reading.facts.map((fact) => ({
      ...fact,
      value: valueWithoutSsns(fact.value),
      sourceNote: withoutSsnWords(fact.sourceNote),
    })),
  };
}
