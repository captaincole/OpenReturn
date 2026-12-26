/* The shelf's documents by tax year, and the readings that each return can still take. */
import {
  readingsToUse,
  yearsOf,
  type ShelfDocument,
  type ShelfReading,
  type ShelfUse,
} from "../../core/documentShelf";
import type { FilingRecord } from "../../core/filingStore";

export function readingsPerDocument(readings: ShelfReading[]): Map<string, ShelfReading[]> {
  const readingsByDocument = new Map<string, ShelfReading[]>();
  for (const reading of readings) {
    readingsByDocument.set(reading.documentId, [
      ...(readingsByDocument.get(reading.documentId) ?? []),
      reading,
    ]);
  }
  return readingsByDocument;
}

/** The newest year first; the documents with no known year (null) last. */
export function documentsByYear(
  documents: ShelfDocument[],
  readingsByDocument: Map<string, ShelfReading[]>,
): Array<{ year: number | null; documents: ShelfDocument[] }> {
  /* A document sits under the newest tax year its readings name. */
  const groups = new Map<number | null, ShelfDocument[]>();
  for (const document of documents) {
    const year = yearsOf(readingsByDocument.get(document.id) ?? [])[0] ?? null;
    groups.set(year, [...(groups.get(year) ?? []), document]);
  }
  const knownYears = [...groups.keys()]
    .filter((year): year is number => year !== null)
    .sort((left, right) => right - left);
  const groupOrder: Array<number | null> = groups.has(null) ? [...knownYears, null] : knownYears;
  return groupOrder.map((year) => ({ year, documents: groups.get(year) ?? [] }));
}

/** The returns that have not used some reading of their tax year. */
export function returnOffers(
  filings: FilingRecord[],
  readings: ShelfReading[],
  usesByFiling: Record<string, ShelfUse[]>,
): Array<{ filing: FilingRecord; toUse: ShelfReading[] }> {
  return filings
    .map((filing) => ({
      filing,
      toUse: readingsToUse(readings, usesByFiling[filing.id] ?? [], filing.taxYear),
    }))
    .filter((offer) => offer.toUse.length > 0);
}
