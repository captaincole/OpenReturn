/* What Documents shows of each file, by tax year, and the readings that a return can take. */
import {
  readingsToUse,
  readingTitle,
  yearsOf,
  type ShelfDocument,
  type ShelfReading,
} from "../core/documentShelf";
import { filedReturnIn } from "../core/filedReturn";
import type { FilingRecord } from "../core/filingStore";
import { modelErrorText } from "../core/modelErrorText";
import type { ShelfState } from "../core/state/shelfStates";

export type DocumentResult = "new" | "reading" | "failed" | "read" | "read in part" | "not used";

export interface DocumentRowState {
  id: string;
  filename: string;
  /** The forms that were found in the file; empty before it is read. */
  forms: string;
  sizeBytes: number;
  result: DocumentResult;
  /** Why the file could not be analyzed. */
  error: string | null;
  /** What is wrong with a form in the file. */
  warnings: string[];
  /** The values that were read, form by form. */
  values: Array<{ id: string; title: string; taxYear: number | null; json: string }>;
  /** The facts, in all returns, that came from this document. */
  factCount: number;
}

export interface DocumentGroup {
  /** Null when no reading names a year. */
  year: number | null;
  rows: DocumentRowState[];
}

export interface ReturnOffer {
  filing: FilingRecord;
  toUse: ShelfReading[];
  /** The titles of the readings. */
  readings: string;
}

function resultOf(document: ShelfDocument, readings: ShelfReading[]): DocumentResult {
  if (document.status !== "read") return document.status;
  const problems = readings.filter((reading) => reading.problem !== null).length;
  if (problems === 0) return "read";
  return problems === readings.length ? "not used" : "read in part";
}

function rowOf(
  document: ShelfDocument,
  readings: ShelfReading[],
  factCount: number,
): DocumentRowState {
  const problems = readings
    .filter((reading) => reading.problem !== null)
    .map((reading) => `${readingTitle(reading)}: ${reading.problem}`);
  return {
    id: document.id,
    filename: document.filename,
    forms: readings.map(readingTitle).join(", "),
    sizeBytes: document.sizeBytes,
    result: resultOf(document, readings),
    error: document.status === "failed" && document.error ? modelErrorText(document.error) : null,
    warnings: [
      ...problems,
      ...readings.flatMap((reading) => filedReturnIn(reading.input)?.warnings ?? []),
    ],
    values: readings
      .filter((reading) => reading.input !== null)
      .map((reading) => ({
        id: reading.id,
        title: readingTitle(reading),
        taxYear: reading.taxYear,
        json: JSON.stringify(reading.input, null, 2),
      })),
    factCount,
  };
}

/* The newest year first; the documents with no known year last. */
const newestFirst = (left: DocumentGroup, right: DocumentGroup) =>
  (right.year ?? -Infinity) - (left.year ?? -Infinity);

/** Each document under the newest tax year that its readings name. */
export function documentGroups(
  { documents, readings }: ShelfState,
  factCounts: ReadonlyMap<string, number>,
): DocumentGroup[] {
  const groups = new Map<number | null, DocumentRowState[]>();
  for (const document of documents) {
    const own = readings.filter((reading) => reading.documentId === document.id);
    const year = yearsOf(own)[0] ?? null;
    const row = rowOf(document, own, factCounts.get(document.id) ?? 0);
    groups.set(year, [...(groups.get(year) ?? []), row]);
  }
  return [...groups].map(([year, rows]) => ({ year, rows })).sort(newestFirst);
}

/** The returns that have not used some reading of their tax year. */
export function returnOffers(
  filings: FilingRecord[],
  { readings, usesByFiling }: ShelfState,
): ReturnOffer[] {
  return filings
    .map((filing) => {
      const toUse = readingsToUse(readings, usesByFiling[filing.id] ?? [], filing.taxYear);
      return { filing, toUse, readings: toUse.map(readingTitle).join(", ") };
    })
    .filter((offer) => offer.toUse.length > 0);
}
