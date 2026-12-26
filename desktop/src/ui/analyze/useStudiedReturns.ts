/* The returns added to "Analyze a Return", with the reading of each. */
import { useCallback, useEffect, useState } from "react";
import type { DocumentShelf, ShelfDocument, ShelfReading } from "../../core/documentShelf";
import { studyStateOf } from "../../core/returnStudy";

export function useStudiedReturns(shelf: DocumentShelf) {
  const [documents, setDocuments] = useState<ShelfDocument[]>([]);
  const [readings, setReadings] = useState<ShelfReading[]>([]);

  const refresh = useCallback(async () => {
    const [docs, reads] = await Promise.all([
      shelf.listDocuments("study"),
      shelf.listReadings("study"),
    ]);
    setDocuments(docs);
    setReadings(reads);
  }, [shelf]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const stateOf = (document: ShelfDocument) =>
    studyStateOf(
      document,
      readings.filter((reading) => reading.documentId === document.id),
    );

  return { documents, stateOf, refresh };
}
