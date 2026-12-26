/* Records readings in a return, and says in words what was added and what was not. */
import { recordReadingsInFiling } from "../../core/documentAnalysis";
import {
  readingTitle,
  type DocumentShelf,
  type ShelfDocument,
  type ShelfReading,
} from "../../core/documentShelf";
import type { FilingRecord, FilingStore } from "../../core/filingStore";

export async function addToReturn(args: {
  shelf: DocumentShelf;
  store: FilingStore;
  filing: FilingRecord;
  readings: ShelfReading[];
  documents: ShelfDocument[];
}): Promise<string> {
  const { shelf, store, filing, readings, documents } = args;
  const result = await recordReadingsInFiling({
    shelf,
    store,
    filing,
    readings,
    filenameOf: (documentId) =>
      documents.find((document) => document.id === documentId)?.filename ?? "a stored file",
  });
  const failures = result.failed.map(
    (failure) => `${readingTitle(failure.reading)}: ${failure.problem}`,
  );
  return [`${result.recorded.length} readings added to ${filing.title}.`, ...failures].join(" ");
}
