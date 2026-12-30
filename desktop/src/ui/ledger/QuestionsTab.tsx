import type { OpenQuestionRecord, RequestedActionRecord } from "../../core/filingStore";
import type { LedgerScreenActions, LedgerScreenState } from "../../viewModels/ledgerScreen";

function OpenQuestions(props: {
  openQuestions: OpenQuestionRecord[];
  onResolve: (questionId: string) => void;
}) {
  const { openQuestions, onResolve } = props;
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
                <button onClick={() => onResolve(oq.id)} className="desktop-btn shrink-0">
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
  requestedActions: RequestedActionRecord[];
  onDismiss: (actionId: string) => void;
}) {
  const { requestedActions, onDismiss } = props;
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
                <button onClick={() => onDismiss(act.id)} className="desktop-btn">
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

export function QuestionsTab({
  state,
  actions,
}: {
  state: LedgerScreenState;
  actions: LedgerScreenActions;
}) {
  return (
    <div className="space-y-6 p-6">
      <OpenQuestions openQuestions={state.openQuestions} onResolve={actions.resolveQuestion} />
      <RequestedActions
        requestedActions={state.requestedActions}
        onDismiss={actions.dismissAction}
      />
    </div>
  );
}
