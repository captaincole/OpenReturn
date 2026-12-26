/* What the shelf holds now, and what each return has used of it. */
import { useCallback, useEffect, useState } from "react";
import type {
  DocumentShelf,
  ShelfDocument,
  ShelfProfile,
  ShelfReading,
  ShelfUse,
} from "../../core/documentShelf";
import type { FilingRecord } from "../../core/filingStore";

export function useShelfContents(
  shelf: DocumentShelf,
  profile: ShelfProfile,
  filings: FilingRecord[],
) {
  const [documents, setDocuments] = useState<ShelfDocument[]>([]);
  const [readings, setReadings] = useState<ShelfReading[]>([]);
  const [usesByFiling, setUsesByFiling] = useState<Record<string, ShelfUse[]>>({});
  const [factCounts, setFactCounts] = useState<Map<string, number>>(new Map());

  const refresh = useCallback(async () => {
    const [docs, reads] = await Promise.all([
      shelf.listDocuments(profile),
      shelf.listReadings(profile),
    ]);
    const usePairs = await Promise.all(
      filings.map(async (filing) => [filing.id, await shelf.listUses(filing.id)] as const),
    );
    setDocuments(docs);
    setReadings(reads);
    setUsesByFiling(Object.fromEntries(usePairs));
    setFactCounts(await shelf.factCounts());
  }, [shelf, profile, filings]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return { documents, readings, usesByFiling, factCounts, refresh };
}
