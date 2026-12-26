import type {
  FilingStore,
  OpenQuestionRecord,
  RequestedActionRecord,
} from "../../core/filingStore";

function OpenQuestions(props: {
  store: FilingStore;
  openQuestions: OpenQuestionRecord[];
  onMutated: () => Promise<void>;
}) {
  const { store, openQuestions, onMutated } = props;
  return (
    <div>
      <h3
        className="mb-2.5 text-[12.5px] font-semibold tracking-wider uppercase"
        style={{ color: "var(--text-tertiary)" }}
      >
        Open Questions
      </h3>
      <div className="divide-y rounded-xl border text-[14px]">
        {openQuestions.length === 0 ? (
          <div className="p-5" style={{ color: "var(--text-tertiary)" }}>
            No open questions.
          </div>
        ) : (
          openQuestions.map((oq) => (
            <div key={oq.id} className="flex items-start justify-between gap-4 p-4">
              <div>
                <div className="font-medium">{oq.question}</div>
                {oq.context && (
                  <div className="mt-1 text-[13px]" style={{ color: "var(--text-secondary)" }}>
                    {oq.context}
                  </div>
                )}
              </div>
              {oq.status === "open" ? (
                <button
                  onClick={() => void store.resolveOpenQuestion(oq.id).then(onMutated)}
                  className="desktop-btn shrink-0"
                >
                  Mark Resolved
                </button>
              ) : (
                <span className="text-[13px] font-medium" style={{ color: "var(--positive-fg)" }}>
                  Resolved
                </span>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

function RequestedActions(props: {
  store: FilingStore;
  requestedActions: RequestedActionRecord[];
  onMutated: () => Promise<void>;
}) {
  const { store, requestedActions, onMutated } = props;
  return (
    <div>
      <h3
        className="mb-2.5 text-[12.5px] font-semibold tracking-wider uppercase"
        style={{ color: "var(--text-tertiary)" }}
      >
        Requested Documents &amp; Actions
      </h3>
      <div className="divide-y rounded-xl border text-[14px]">
        {requestedActions.length === 0 ? (
          <div className="p-5" style={{ color: "var(--text-tertiary)" }}>
            No requested actions.
          </div>
        ) : (
          requestedActions.map((act) => (
            <div key={act.id} className="flex items-center justify-between gap-4 p-4">
              <div>
                <div className="font-medium">{act.title}</div>
                {act.detail && (
                  <div className="text-[13px]" style={{ color: "var(--text-secondary)" }}>
                    {act.detail}
                  </div>
                )}
              </div>
              {act.status === "open" ? (
                <button
                  onClick={() =>
                    void store.setRequestedActionStatus(act.id, "dismissed").then(onMutated)
                  }
                  className="desktop-btn"
                >
                  Dismiss
                </button>
              ) : (
                <span className="text-[13px] capitalize" style={{ color: "var(--text-tertiary)" }}>
                  {act.status}
                </span>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export function QuestionsTab(props: {
  store: FilingStore;
  openQuestions: OpenQuestionRecord[];
  requestedActions: RequestedActionRecord[];
  onMutated: () => Promise<void>;
}) {
  const { store, openQuestions, requestedActions, onMutated } = props;
  return (
    <div className="space-y-6 p-6">
      <OpenQuestions store={store} openQuestions={openQuestions} onMutated={onMutated} />

      <RequestedActions store={store} requestedActions={requestedActions} onMutated={onMutated} />
    </div>
  );
}
