/* What is recorded for the return on the screen, and what the engine computes from it. */
import { useCallback, useEffect, useRef, useState } from "react";
import type { TaxFactRow } from "../../../../engine/src/facts/rows";
import { attachToReturn } from "../../core/cadeActions";
import { inputsChangedAt } from "../../core/draftStatus";
import type {
  FilingRecord,
  FilingStore,
  OpenQuestionRecord,
  RequestedActionRecord,
  StoredDecisionRow,
  UserDocumentRecord,
} from "../../core/filingStore";
import type { PlanItem } from "../../core/memory";
import type { EngineEvaluationSummary } from "../../engine/engineClient";
import type { AppServices } from "./useAppServices";

interface ReturnRecords {
  facts: TaxFactRow[];
  decisions: StoredDecisionRow[];
  openQuestions: OpenQuestionRecord[];
  requestedActions: RequestedActionRecord[];
  documents: UserDocumentRecord[];
  changedAt: string | null;
}

const NO_RECORDS: ReturnRecords = {
  facts: [],
  decisions: [],
  openQuestions: [],
  requestedActions: [],
  documents: [],
  changedAt: null,
};

export type OpenReturn = ReturnType<typeof useOpenReturn>;

/** What the engine reads, and the records that the screens show. */
async function readRecords(store: FilingStore, filing: FilingRecord) {
  const filingId = filing.id;
  const [facts, assumptions, decisions, openQuestions, requestedActions, documents, changedAt] =
    await Promise.all([
      store.listFacts(filingId),
      store.listAssumptions(filingId),
      store.listDecisions(filingId),
      store.listOpenQuestions(filingId),
      store.listRequestedActions(filingId),
      store.listDocuments(filingId),
      inputsChangedAt(filingId),
    ]);
  const records: ReturnRecords = {
    facts,
    decisions,
    openQuestions,
    requestedActions,
    documents,
    changedAt,
  };
  const inputs = {
    filing: { id: filing.id, taxYear: filing.taxYear },
    facts,
    assumptions,
    decisions,
  };
  return { records, inputs };
}

function firstNameIn(facts: TaxFactRow[]): string | null {
  const fact = facts.find((one) => one.key === "identity.name.first" || one.key === "name.first");
  return typeof fact?.value === "string" ? fact.value : null;
}

const uploadOf = async (file: File) => ({
  name: file.name,
  type: file.type,
  bytes: new Uint8Array(await file.arrayBuffer()),
});

export function useOpenReturn(services: AppServices, activeFiling: FilingRecord | null) {
  const { store, engineClient } = services;
  const [records, setRecords] = useState<ReturnRecords>(NO_RECORDS);
  const [summary, setSummary] = useState<EngineEvaluationSummary | null>(null);
  const [plan, setPlan] = useState<PlanItem[]>([]);

  const clear = useCallback(() => {
    setRecords(NO_RECORDS);
    setSummary(null);
    setPlan([]);
  }, []);

  /* The return on the screen. A refresh that ends after another return opened shows nothing. */
  const shownFilingId = useRef<string | null>(null);
  const refresh = useCallback(
    async (filing: FilingRecord | null): Promise<EngineEvaluationSummary | null> => {
      if (!filing) {
        clear();
        return null;
      }
      const { records: read, inputs } = await readRecords(store, filing);
      if (shownFilingId.current !== filing.id) return null;
      setRecords(read);

      const evaluated = await engineClient.evaluate(inputs);
      if (shownFilingId.current !== filing.id) return null;
      setSummary(evaluated);
      return evaluated;
    },
    [store, engineClient, clear],
  );

  useEffect(() => {
    const filingId = activeFiling?.id ?? null;
    /* Nothing of the earlier return stays on the screen while this one loads. */
    if (shownFilingId.current !== filingId) clear();
    shownFilingId.current = filingId;
    void refresh(activeFiling);
  }, [activeFiling, refresh, clear]);

  const refreshActive = useCallback(() => refresh(activeFiling), [refresh, activeFiling]);

  async function attachRequiredDoc(attachmentKey: string, file: File) {
    if (!activeFiling) return;
    await attachToReturn(store, activeFiling, attachmentKey, await uploadOf(file));
    await refresh(activeFiling);
  }

  return {
    ...records,
    firstName: firstNameIn(records.facts),
    summary,
    /** Cade's plan: the conversation writes it, and the inspector shows it. */
    plan,
    setPlan,
    refresh,
    refreshActive,
    attachRequiredDoc,
  };
}
