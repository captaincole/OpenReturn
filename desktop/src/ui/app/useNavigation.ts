/* Where the person is: the screen, and what is open or selected on each screen. */
import { useCallback, useState } from "react";
import { StateCell } from "../../core/state/readable";
import type { LedgerTab } from "../LedgerView";
import { useLawTrail } from "../useLawTrail";
import { useReadable } from "../useViewModel";
import type { NavSection } from "./sections";

export type Navigation = ReturnType<typeof useNavigation>;

export function useNavigation() {
  const [section, setSection] = useState<NavSection>("home");
  const law = useLawTrail(setSection);
  const [ledgerTab, setLedgerTab] = useState<LedgerTab>("facts");
  const [askThreadId, setAskThreadId] = useState<string | null>(null);
  const [openEval, setOpenEval] = useState<string | null>(null);
  const [selectedForm] = useState(() => new StateCell("form-1040"));
  const selectedFormId = useReadable(selectedForm);
  const [selectedDecisionId, setSelectedDecisionId] = useState<string | null>(null);

  /*
   * A tab of the sidebar, a shortcut or Quick Jump leads to the start of its screen: to the
   * list of the evals, and to the documents and not a law section opened from an answer.
   */
  const { clear: closeLaw } = law;
  const goTo = useCallback(
    (next: NavSection) => {
      setOpenEval(null);
      closeLaw();
      setSection(next);
    },
    [closeLaw],
  );

  return {
    section,
    setSection,
    goTo,
    law,
    ledgerTab,
    setLedgerTab,
    askThreadId,
    setAskThreadId,
    openEval,
    setOpenEval,
    selectedForm,
    selectedFormId,
    setSelectedFormId: selectedForm.set,
    selectedDecisionId,
    setSelectedDecisionId,
  };
}
