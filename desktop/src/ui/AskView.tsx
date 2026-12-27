import { useState } from "react";
import type { FilingStore } from "../core/filingStore";
import { AskIntro, EarlierQuestions } from "./ask/AskStart";
import { QuestionForm } from "./ask/QuestionForm";
import { QuestionProgress } from "./ask/QuestionProgress";
import { useAskThread } from "./ask/useAskThread";
import { AskAnswer } from "./AskAnswer";
import { IconPlus } from "./Icons";

export function AskView(props: {
  store: FilingStore;
  /** Canon has a judge model and the reference library. */
  canonReady: boolean;
  /** The open question. The app keeps it, so it is still open after a look at the law. */
  threadId: string | null;
  onThread: (threadId: string | null) => void;
  onOpenLaw: (blockId: string) => void;
}) {
  const { store, canonReady, threadId, onThread, onOpenLaw } = props;
  const thread = useAskThread(store, threadId, onThread);
  const { threads, turns, busy, busyHere, error, startNew } = thread;
  const [question, setQuestion] = useState("");

  const activeThread = threads.find((candidate) => candidate.id === threadId);
  const showStart = !threadId && !busyHere;

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <div className="flex-1 overflow-y-auto px-8 py-6">
        <div className="mx-auto max-w-[740px] space-y-7">
          {threadId && (
            <div className="flex items-center justify-between gap-3">
              <button
                onClick={startNew}
                className="text-[13.5px] hover:underline"
                style={{ color: "var(--text-secondary)" }}
              >
                ← All questions
              </button>
              <button onClick={startNew} className="desktop-btn h-8 px-2.5 text-[12.5px]">
                <IconPlus className="h-3.5 w-3.5" />
                <span>New question</span>
              </button>
            </div>
          )}

          {error && (
            <div
              className="rounded-xl border px-4 py-3 text-[14px]"
              style={{ background: "var(--danger-bg)", color: "var(--danger-fg)" }}
            >
              {error}
            </div>
          )}

          {showStart && <AskIntro canonReady={canonReady} onSample={setQuestion} />}
          {showStart && threads.length > 0 && (
            <EarlierQuestions threads={threads} onOpen={onThread} />
          )}

          {activeThread && turns.length === 0 && !busyHere && (
            <div className="text-[17px] font-semibold">{activeThread.title}</div>
          )}

          {turns.map((turn) => (
            <AskAnswer key={turn.id} turn={turn} onOpenLaw={onOpenLaw} />
          ))}

          {busyHere && (
            <QuestionProgress asked={thread.asked} steps={thread.steps} elapsed={thread.elapsed} />
          )}
        </div>
      </div>

      <QuestionForm
        question={question}
        onQuestion={setQuestion}
        busy={busy}
        canonReady={canonReady}
        onAsk={(text, jurisdictions) => void thread.ask(text, jurisdictions)}
      />
    </div>
  );
}
