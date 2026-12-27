/* The earlier questions, the turns of the open one, and the question Canon works on now. */
import { useCallback, useEffect, useState } from "react";
import type { Jurisdiction } from "../../../../cade/src/mastra/canon/jurisdictions";
import { askQuestion, readAskThread, type AskTurn } from "../../core/askTurn";
import type { AskThreadRecord, FilingStore } from "../../core/filingStore";
import { modelErrorText } from "../format";
import { useShown } from "../useShown";
import { useElapsedSeconds } from "./useElapsedSeconds";

/** The turns of the open thread. `isOpen` tells late work whether its thread is still open. */
function useOpenTurns(threadId: string | null) {
  const [turns, setTurns] = useState<AskTurn[]>([]);
  const isOpen = useShown(threadId);
  useEffect(() => {
    if (!threadId) {
      setTurns([]);
      return;
    }
    void readAskThread(threadId).then((thread) => {
      if (isOpen(threadId)) setTurns(thread?.turns ?? []);
    });
  }, [threadId, isOpen]);
  return { turns, setTurns, isOpen };
}

export function useAskThread(
  store: FilingStore,
  threadId: string | null,
  onThread: (threadId: string | null) => void,
) {
  const [threads, setThreads] = useState<AskThreadRecord[]>([]);
  const { turns, setTurns, isOpen } = useOpenTurns(threadId);
  const [busy, setBusy] = useState(false);
  const [asked, setAsked] = useState("");
  /* The thread of the running question; null for a new one. */
  const [askedIn, setAskedIn] = useState<string | null>(null);
  const [steps, setSteps] = useState<string[]>([]);
  const elapsed = useElapsedSeconds(busy);
  const [error, setError] = useState<string | null>(null);

  const refreshThreads = useCallback(async () => setThreads(await store.listAskThreads()), [store]);

  useEffect(() => {
    void refreshThreads();
  }, [refreshThreads]);

  async function ask(question: string, jurisdictions: Jurisdiction[]) {
    setBusy(true);
    setAsked(question);
    setAskedIn(threadId);
    setSteps([]);
    setError(null);
    try {
      const onStage = (words: string) => setSteps((earlier) => [...earlier, words]);
      const thread = await askQuestion({ threadId, question, jurisdictions, onStage });
      if (isOpen(threadId)) {
        setTurns(thread.turns);
        onThread(thread.id);
      }
      await refreshThreads();
    } catch (err) {
      if (isOpen(threadId)) setError(modelErrorText(err));
    } finally {
      setBusy(false);
    }
  }

  function startNew() {
    onThread(null);
    setTurns([]);
    setError(null);
  }

  /* The running question belongs to the thread on the screen. */
  const busyHere = busy && askedIn === threadId;
  return { threads, turns, busy, busyHere, asked, steps, elapsed, error, ask, startNew };
}
