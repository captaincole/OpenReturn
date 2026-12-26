/* The earlier questions, the turns of the open one, and the question Canon works on now. */
import { useCallback, useEffect, useState } from "react";
import type { Jurisdiction } from "../../../../cade/src/mastra/canon/jurisdictions";
import { askQuestion, readAskThread, type AskTurn } from "../../core/askTurn";
import type { AskThreadRecord, FilingStore } from "../../core/filingStore";
import { modelErrorText } from "../format";
import { useElapsedSeconds } from "./useElapsedSeconds";

export function useAskThread(
  store: FilingStore,
  threadId: string | null,
  onThread: (threadId: string | null) => void,
) {
  const [threads, setThreads] = useState<AskThreadRecord[]>([]);
  const [turns, setTurns] = useState<AskTurn[]>([]);
  const [busy, setBusy] = useState(false);
  const [asked, setAsked] = useState("");
  const [steps, setSteps] = useState<string[]>([]);
  const elapsed = useElapsedSeconds(busy);
  const [error, setError] = useState<string | null>(null);

  const refreshThreads = useCallback(async () => setThreads(await store.listAskThreads()), [store]);

  useEffect(() => {
    void refreshThreads();
  }, [refreshThreads]);

  useEffect(() => {
    if (!threadId) {
      setTurns([]);
      return;
    }
    void readAskThread(threadId).then((thread) => setTurns(thread?.turns ?? []));
  }, [threadId]);

  async function ask(question: string, jurisdictions: Jurisdiction[]) {
    setBusy(true);
    setAsked(question);
    setSteps([]);
    setError(null);
    try {
      const onStage = (words: string) => setSteps((earlier) => [...earlier, words]);
      const thread = await askQuestion({ threadId, question, jurisdictions, onStage });
      setTurns(thread.turns);
      onThread(thread.id);
      await refreshThreads();
    } catch (err) {
      setError(modelErrorText(err));
    } finally {
      setBusy(false);
    }
  }

  function startNew() {
    onThread(null);
    setTurns([]);
    setError(null);
  }

  return { threads, turns, busy, asked, steps, elapsed, error, ask, startNew };
}
