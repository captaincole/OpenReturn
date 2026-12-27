/* The shelf of the user in view, and what the open return has not taken from it. */
import { useEffect, useState } from "react";
import { readingsToUse, type DocumentShelf, type ShelfProfile } from "../../core/documentShelf";
import type { FilingRecord } from "../../core/filingStore";
import { pictureOfShelf, type TaxPictureData } from "../../core/lastYearPicture";

export type ShelfSummary = ReturnType<typeof useShelfSummary>;

export function useShelfSummary(
  shelf: DocumentShelf,
  profile: ShelfProfile,
  activeFiling: FilingRecord | null,
  /** Goes up when a document is added, read or removed. */
  shelfVersion: number,
) {
  const [documentCount, setDocumentCount] = useState(0);
  const [documentsToUse, setDocumentsToUse] = useState(0);
  /* A filed return on the shelf shows on Home at once, before any return takes it. */
  const [picture, setPicture] = useState<TaxPictureData | null>(null);

  useEffect(() => {
    let active = true;
    void (async () => {
      const [docs, readings] = await Promise.all([
        shelf.listDocuments(profile),
        shelf.listReadings(profile),
      ]);
      const uses = activeFiling ? await shelf.listUses(activeFiling.id) : [];
      if (!active) return;
      setDocumentCount(docs.length);
      setPicture(pictureOfShelf(readings));
      setDocumentsToUse(
        activeFiling ? readingsToUse(readings, uses, activeFiling.taxYear).length : 0,
      );
    })().catch(() => undefined);
    return () => {
      active = false;
    };
  }, [shelf, profile, activeFiling, shelfVersion]);

  return { documentCount, documentsToUse, picture };
}
