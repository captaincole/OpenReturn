/* Home shows each return's numbers: evaluate them when Home opens. */
import { useEffect, useState } from "react";
import type { ShelfReading } from "../../core/documentShelf";
import type { FilingRecord } from "../../core/filingStore";
import { lastYearPicture, type TaxPictureData } from "../../core/lastYearPicture";
import type { EngineEvaluationSummary } from "../../engine/engineClient";
import type { NavSection } from "./sections";
import type { AppServices } from "./useAppServices";

export type ReturnCards = ReturnType<typeof useReturnCards>;

export function useReturnCards(
  services: AppServices,
  section: NavSection,
  filings: FilingRecord[],
  /** The readings of the shelf: a new one changes the facts of the returns. */
  readings: ShelfReading[],
) {
  const { store, cardEngine } = services;
  const [cards, setCards] = useState<Record<string, EngineEvaluationSummary>>({});
  const [pictures, setPictures] = useState<Record<string, TaxPictureData | null>>({});

  useEffect(() => {
    if (section !== "home") return;
    let active = true;
    void (async () => {
      for (const filing of filings) {
        const [facts, assumptions, decisions] = await Promise.all([
          store.listFacts(filing.id),
          store.listAssumptions(filing.id),
          store.listDecisions(filing.id),
        ]);
        const card = await cardEngine
          .evaluate({
            filing: { id: filing.id, taxYear: filing.taxYear },
            facts,
            assumptions,
            decisions,
          })
          .catch(() => null);
        if (!active) return;
        if (card) setCards((prev) => ({ ...prev, [filing.id]: card }));
        const picture = lastYearPicture(facts);
        setPictures((prev) => ({ ...prev, [filing.id]: picture }));
      }
    })();
    return () => {
      active = false;
    };
  }, [section, filings, store, cardEngine, readings]);

  return { cards, pictures };
}
