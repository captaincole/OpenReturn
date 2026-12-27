/* The shelf of the user in view, and what the open return has not taken from it. */
import { useMemo } from "react";
import { readingsToUse, type ShelfProfile } from "../../core/documentShelf";
import type { FilingRecord } from "../../core/filingStore";
import { pictureOfShelf } from "../../core/lastYearPicture";
import type { AppModel } from "../../core/state/appModel";
import { useReadable } from "../useViewModel";

export type ShelfSummary = ReturnType<typeof useShelfSummary>;

export function useShelfSummary(
  { shelves }: AppModel,
  profile: ShelfProfile,
  activeFiling: FilingRecord | null,
) {
  const { documents, readings, usesByFiling } = useReadable(shelves.of(profile));
  /* A filed return on the shelf shows on Home at once, before any return takes it. */
  const picture = useMemo(() => pictureOfShelf(readings), [readings]);
  const documentsToUse = activeFiling
    ? readingsToUse(readings, usesByFiling[activeFiling.id] ?? [], activeFiling.taxYear).length
    : 0;
  return { documentCount: documents.length, documentsToUse, picture, readings };
}
