import { useCallback, useEffect, useState } from "react";
import type { Jurisdiction } from "../../../cade/src/mastra/canon/jurisdictions";
import { askQuestion, readAskThread, type AskTurn } from "../core/askTurn";
import type { AskThreadRecord, FilingStore } from "../core/filingStore";
import { AskAnswer } from "./AskAnswer";
import { modelErrorText } from "./format";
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
  const { store, canonReady, onOpenLaw } = props;
  const { threadId: activeThreadId, onThread: setActiveThreadId } = props;
  const [threads, setThreads] = useState<AskThreadRecord[]>([]);
  const [turns, setTurns] = useState<AskTurn[]>([]);
  const [question, setQuestion] = useState("");
  const [federalOn, setFederalOn] = useState(true);
  const [caOn, setCaOn] = useState(true);
  const [busy, setBusy] = useState(false);
  const [asked, setAsked] = useState("");
  const [steps, setSteps] = useState<string[]>([]);
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (!busy) return;
    const startedAt = Date.now();
    setElapsed(0);
    const timer = setInterval(() => setElapsed(Math.round((Date.now() - startedAt) / 1000)), 1000);
    return () => clearInterval(timer);
  }, [busy]);
  const [error, setError] = useState<string | null>(null);

  const refreshThreads = useCallback(async () => {
    const list = await store.listAskThreads();
    setThreads(list);
  }, [store]);

  useEffect(() => {
    void refreshThreads();
  }, [refreshThreads]);

  useEffect(() => {
    if (!activeThreadId) {
      setTurns([]);
      return;
    }
    void readAskThread(activeThreadId).then((thread) => setTurns(thread?.turns ?? []));
  }, [activeThreadId]);

  const activeJurisdictions = (): Jurisdiction[] => {
    const out: Jurisdiction[] = [];
    if (federalOn) out.push("federal");
    if (caOn) out.push("CA");
    return out.length > 0 ? out : ["federal", "CA"];
  };

  async function submitQuestion(event: React.FormEvent) {
    event.preventDefault();
    const trimmed = question.trim();
    if (!trimmed || busy || !canonReady) return;
    setBusy(true);
    setAsked(trimmed);
    setSteps([]);
    setError(null);
    setQuestion("");

    try {
      const thread = await askQuestion({
        threadId: activeThreadId,
        question: trimmed,
        jurisdictions: activeJurisdictions(),
        onStage: (words) => setSteps((earlier) => [...earlier, words]),
      });
      setTurns(thread.turns);
      setActiveThreadId(thread.id);
      await refreshThreads();
    } catch (err) {
      setError(modelErrorText(err));
    } finally {
      setBusy(false);
    }
  }

  function startNewQuestion() {
    setActiveThreadId(null);
    setTurns([]);
    setError(null);
  }

  const activeThread = threads.find((thread) => thread.id === activeThreadId);
  const showStart = !activeThreadId && !busy;

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <div className="flex-1 overflow-y-auto px-8 py-6">
        <div className="mx-auto max-w-[740px] space-y-7">
          {activeThreadId && (
            <div className="flex items-center justify-between gap-3">
              <button
                onClick={startNewQuestion}
                className="text-[13.5px] hover:underline"
                style={{ color: "var(--text-secondary)" }}
              >
                ← All questions
              </button>
              <button onClick={startNewQuestion} className="desktop-btn h-8 px-2.5 text-[12.5px]">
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

          {showStart && (
            <div>
              <div className="text-[20px] font-semibold">Ask a tax question</div>
              <p
                className="mt-1.5 text-[14.5px] leading-relaxed"
                style={{ color: "var(--text-secondary)" }}
              >
                Canon answers from the IRS and California texts on this computer, and reads the law
                itself when those texts conflict. Each quote is checked before you see it.
                {!canonReady && " Connect a model for Canon in Settings first."}
              </p>
              <div className="mt-4 flex flex-col items-start gap-2">
                {[
                  "What is the 2025 single standard deduction for Federal vs California?",
                  "Does California conform to the federal $10,000 SALT cap?",
                  "When do I owe California's 2.5% early retirement distribution tax?",
                ].map((sample) => (
                  <button key={sample} onClick={() => setQuestion(sample)} className="desktop-btn">
                    {sample}
                  </button>
                ))}
              </div>
            </div>
          )}

          {showStart && threads.length > 0 && (
            <div>
              <div
                className="mb-2 text-[12px] font-semibold tracking-wider uppercase"
                style={{ color: "var(--text-tertiary)" }}
              >
                Earlier questions
              </div>
              <div className="overflow-hidden rounded-xl border">
                {threads.map((thread) => (
                  <button
                    key={thread.id}
                    onClick={() => setActiveThreadId(thread.id)}
                    className="block w-full truncate border-b px-4 py-2.5 text-left text-[14px] last:border-b-0 hover:bg-[var(--bg-hover)]"
                  >
                    {thread.title}
                  </button>
                ))}
              </div>
            </div>
          )}

          {activeThread && turns.length === 0 && !busy && (
            <div className="text-[17px] font-semibold">{activeThread.title}</div>
          )}

          {turns.map((turn) => (
            <AskAnswer key={turn.id} turn={turn} onOpenLaw={onOpenLaw} />
          ))}

          {busy && (
            <article className="space-y-3">
              <div className="text-[17px] font-semibold">{asked}</div>
              <div
                className="rounded-xl border px-4 py-3.5"
                style={{ background: "var(--bg-panel)", borderColor: "var(--border-hairline)" }}
              >
                <div className="flex items-center justify-between text-[14px]">
                  <span style={{ color: "var(--text-secondary)" }}>Canon is working on it</span>
                  <span
                    className="text-[13px] tabular-nums"
                    style={{ color: "var(--text-tertiary)" }}
                  >
                    {elapsed} s
                  </span>
                </div>
                <ol className="mt-2.5 space-y-1.5 text-[13.5px]">
                  {steps.map((step, index) => {
                    const current = index === steps.length - 1;
                    return (
                      <li
                        key={`${index}-${step}`}
                        className="flex gap-2"
                        style={{ color: current ? "var(--text-primary)" : "var(--text-tertiary)" }}
                      >
                        <span className="w-3.5 shrink-0">{current ? "→" : "✓"}</span>
                        <span>{step}</span>
                      </li>
                    );
                  })}
                </ol>
              </div>
            </article>
          )}
        </div>
      </div>

      <form onSubmit={(event) => void submitQuestion(event)} className="px-8 pt-2 pb-5">
        <div className="mx-auto max-w-[740px]">
          <div
            className="flex items-center gap-2.5 rounded-xl border p-2 shadow-sm"
            style={{ background: "var(--bg-canvas)", borderColor: "var(--border-strong)" }}
          >
            <input
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              placeholder="Ask a federal or California tax question…"
              className="h-9 flex-1 bg-transparent px-2 text-[15px] outline-none"
              style={{ color: "var(--text-primary)" }}
            />
            <button
              type="submit"
              disabled={busy || !canonReady || !question.trim()}
              className="desktop-btn desktop-btn-primary h-9 px-4"
            >
              {busy ? "Researching…" : "Ask Canon"}
            </button>
          </div>
          <div
            className="mt-2.5 flex flex-wrap items-center gap-5 px-2 text-[13px]"
            style={{ color: "var(--text-secondary)" }}
          >
            <span>Search in:</span>
            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={federalOn}
                onChange={(event) => setFederalOn(event.target.checked)}
              />
              <span>Federal (IRS)</span>
            </label>
            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={caOn}
                onChange={(event) => setCaOn(event.target.checked)}
              />
              <span>California (FTB)</span>
            </label>
          </div>
        </div>
      </form>
    </div>
  );
}
