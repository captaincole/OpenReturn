/* What a person does with a whole return: make, open, rename or delete it, or switch user. */
import { newReturnTitle, type FilingRecord } from "../../core/filingStore";
import type { AppModel } from "../../core/state/appModel";
import { RETURN_SECTIONS, type NavSection } from "./sections";
import type { Returns } from "./useReturns";

export type ReturnActions = ReturnType<typeof returnActions>;

export function returnActions(args: {
  model: AppModel;
  returns: Returns;
  section: NavSection;
  setSection: (section: NavSection) => void;
}) {
  const { model, returns, section, setSection } = args;
  const { store } = model;
  const { filings, setFilings, profileFilings, activeFiling, setActiveFilingId, setDemoMode } =
    returns;

  function selectFiling(filingId: string) {
    setActiveFilingId(filingId);
    if (!RETURN_SECTIONS.includes(section)) setSection("overview");
  }

  async function createBlank() {
    const own = filings.filter((filing) => !filing.demo);
    const created = await store.createFiling(2025, newReturnTitle(2025, own));
    setFilings((prev) => [created, ...prev]);
    setDemoMode(false);
    setActiveFilingId(created.id);
    setSection("chat");
  }

  async function renameFiling(filing: FilingRecord, title: string) {
    await store.renameFiling(filing.id, title);
    setFilings((prev) => prev.map((one) => (one.id === filing.id ? { ...one, title } : one)));
  }

  /* When the open return goes, the next one opens and Home shows what is left. */
  async function deleteFiling(filing: FilingRecord) {
    const isOpen = filing.id === activeFiling?.id;
    try {
      await model.deleteReturn(filing);
      if (isOpen) setActiveFilingId(profileFilings.find((one) => one.id !== filing.id)?.id ?? null);
    } finally {
      /* A delete that stops halfway leaves the return, empty: no screen keeps its old answers. */
      if (isOpen && RETURN_SECTIONS.includes(section)) setSection("home");
      setFilings(await store.listFilings());
    }
  }

  /* Switches between you and the demo user. The demo user's return is made on first use. */
  async function switchUser(toDemo: boolean) {
    let first = filings.find((filing) => filing.demo === toDemo) ?? null;
    if (toDemo && !first) {
      first = await store.seedAlexDemoFiling();
      const seeded = first;
      setFilings((prev) => [seeded, ...prev]);
    }
    setDemoMode(toDemo);
    setActiveFilingId(first?.id ?? null);
    setSection("home");
  }

  return { selectFiling, createBlank, renameFiling, deleteFiling, switchUser };
}
