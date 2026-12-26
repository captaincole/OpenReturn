/* The returns on this computer, the user in view, and which return is open. */
import { useCallback, useMemo, useState } from "react";
import type { ShelfProfile } from "../../core/documentShelf";
import type { FilingRecord } from "../../core/filingStore";

export type Returns = ReturnType<typeof useReturns>;

export function useReturns() {
  const [filings, setFilings] = useState<FilingRecord[]>([]);
  const [activeFilingId, setActiveFilingId] = useState<string | null>(null);

  /*
   * Two people use this app: you, and the demo user (a made-up taxpayer). Each sees only
   * their own returns.
   */
  const [demoMode, setDemoMode] = useState(false);
  const profileFilings = useMemo(
    () => filings.filter((filing) => filing.demo === demoMode),
    [filings, demoMode],
  );
  const activeFiling = profileFilings.find((filing) => filing.id === activeFilingId) ?? null;

  const shelfProfile: ShelfProfile = demoMode ? "demo" : "you";

  const showLoadedReturns = useCallback((loaded: FilingRecord[]) => {
    setFilings(loaded);
    setActiveFilingId(loaded.find((filing) => !filing.demo)?.id ?? null);
  }, []);

  return {
    filings,
    setFilings,
    profileFilings,
    activeFiling,
    setActiveFilingId,
    demoMode,
    setDemoMode,
    shelfProfile,
    showLoadedReturns,
  };
}
