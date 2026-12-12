import { useEffect, useState } from "react";
import { runAskTaxCode } from "../core/canon";
import type { AskThreadRecord, AskTurnRecord, FilingStore } from "../core/filingStore";
import type { ModelConfig } from "../core/llm";
import type { DesktopKernel, Jurisdiction } from "../kernel/types";
import { IconPlus } from "./Icons";

export function AskView(props: {
  kernel: DesktopKernel;
  store: FilingStore;
  judgeModel: ModelConfig;
}) {
  const { kernel, store, judgeModel } = props;
  const [threads, setThreads] = useState<AskThreadRecord[]>([]);
  const [activeThreadId, setActiveThreadId] = useState<string | null>(null);
  const [turns, setTurns] = useState<AskTurnRecord[]>([]);
  const [question, setQuestion] = useState("");
  const [federalOn, setFederalOn] = useState(true);
  const [caOn, setCaOn] = useState(true);
  const [includeLaw, setIncludeLaw] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function refreshThreads() {
    const list = await store.listAskThreads();
    setThreads(list);
    if (!activeThreadId && list.length > 0) setActiveThreadId(list[0].id);
  }

  useEffect(() => {
    void refreshThreads();
  }, []);

  useEffect(() => {
    if (!activeThreadId) {
      setTurns([]);
      return;
    }
    void store.listAskTurns(activeThreadId).then(setTurns);
  }, [activeThreadId, store]);

  const activeJurisdictions = (): Jurisdiction[] => {
    const out: Jurisdiction[] = [];
    if (federalOn) out.push("federal");
    if (caOn) out.push("CA");
    return out.length > 0 ? out : ["federal", "CA"];
  };

  async function submitQuestion(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = question.trim();
    if (!trimmed || busy) return;
    setBusy(true);
    setError(null);
    setQuestion("");

    try {
      const jurisdictions = activeJurisdictions();
      let threadId = activeThreadId;
      if (!threadId) {
        const created = await store.createAskThread(trimmed, jurisdictions);
        threadId = created.id;
        setActiveThreadId(threadId);
        setThreads((prev) => [created, ...prev]);
      }

      const priorTurns = turns
        .filter((t) => t.answer)
        .map((t) => ({ question: t.question, answer: t.answer! }));

      const result = await runAskTaxCode({
        kernel,
        judgeModel,
        question: trimmed,
        jurisdictions,
        priorTurns,
        includeLaw,
      });

      await store.saveAskTurn({
        threadId,
        turnIndex: turns.length,
        question: trimmed,
        status: "completed",
        answer: result.answer,
        coverage: result.coverage,
        citations: result.citations,
        jurisdictions,
        log: {
          queriesUsed: result.queriesUsed,
          retrievedBlockCount: result.retrievedBlockCount,
          searchElapsedMs: result.searchElapsedMs,
          droppedCitationCount: result.droppedCitationCount,
        },
        durationMs: result.durationMs,
      });

      const updated = await store.listAskTurns(threadId);
      setTurns(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex h-full overflow-hidden">
      {/* Left Ask Threads list */}
      <div
        className="flex w-68 shrink-0 flex-col border-r"
        style={{ background: "var(--bg-inspector)" }}
      >
        <div className="flex items-center justify-between border-b px-4 py-3">
          <span className="text-[12px] font-semibold uppercase tracking-wider" style={{ color: "var(--text-tertiary)" }}>
            Threads ({threads.length})
          </span>
          <button
            onClick={() => {
              setActiveThreadId(null);
              setTurns([]);
            }}
            className="desktop-btn h-8 px-2.5 text-[12.5px]"
          >
            <IconPlus className="h-3.5 w-3.5" />
            <span>New</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-2">
          {threads.length === 0 ? (
            <div className="px-3 py-4 text-[13.5px]" style={{ color: "var(--text-tertiary)" }}>
              No tax-code research threads yet.
            </div>
          ) : (
            threads.map((t) => {
              const selected = activeThreadId === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => setActiveThreadId(t.id)}
                  className="mb-1 block w-full truncate rounded-lg px-3 py-2 text-left text-[14px] hover:bg-[var(--bg-hover)]"
                  style={{
                    background: selected ? "var(--bg-active)" : undefined,
                    color: selected ? "var(--accent-fg)" : "var(--text-primary)",
                  }}
                >
                  {t.title}
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Main Q&A Thread */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <div
          className="flex flex-wrap items-center justify-between gap-3 border-b px-6 py-3"
          style={{ background: "var(--bg-toolbar)" }}
        >
          <div className="flex flex-wrap items-center gap-5 text-[13.5px]">
            <span className="font-medium" style={{ color: "var(--text-secondary)" }}>
              Jurisdictions:
            </span>
            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={federalOn}
                onChange={(e) => setFederalOn(e.target.checked)}
              />
              <span>Federal (IRS)</span>
            </label>
            <label className="flex cursor-pointer items-center gap-2">
              <input type="checkbox" checked={caOn} onChange={(e) => setCaOn(e.target.checked)} />
              <span>California (FTB)</span>
            </label>
            <label className="flex cursor-pointer items-center gap-2 border-l pl-5">
              <input
                type="checkbox"
                checked={includeLaw}
                onChange={(e) => setIncludeLaw(e.target.checked)}
              />
              <span>Include Statutes (IRC / CA Code)</span>
            </label>
          </div>
          <span className="font-mono text-[12.5px]" style={{ color: "var(--text-tertiary)" }}>
            Judge: {judgeModel.provider}/{judgeModel.model}
          </span>
        </div>

        <div className="flex-1 overflow-y-auto px-8 py-6">
          <div className="mx-auto max-w-[740px] space-y-7">
            {error && (
              <div
                className="rounded-xl border px-4 py-3 text-[14px]"
                style={{ background: "var(--danger-bg)", color: "var(--danger-fg)" }}
              >
                {error}
              </div>
            )}

            {turns.length === 0 && !busy && (
              <div className="rounded-2xl border p-6" style={{ background: "var(--bg-panel)" }}>
                <div className="text-[17px] font-semibold">Ask The Tax Code (Canon)</div>
                <p className="mt-1.5 text-[14.5px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                  Every answer runs Canon&apos;s grounded pipeline: query formulation → native Rust
                  search over your local IRS/FTB corpus → structured answer → deterministic citation
                  verification (ungrounded citations are automatically stripped).
                </p>
                <div className="mt-4 flex flex-wrap gap-2.5">
                  {[
                    "What is the 2025 single standard deduction for Federal vs California?",
                    "Does California conform to the federal $10,000 SALT cap?",
                    "When do I owe California's 2.5% early retirement distribution tax?",
                  ].map((sample) => (
                    <button
                      key={sample}
                      onClick={() => setQuestion(sample)}
                      className="desktop-btn"
                    >
                      {sample}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {turns.map((turn) => (
              <article key={turn.id} className="space-y-3 border-b pb-6 last:border-b-0">
                <div className="text-[17px] font-semibold">{turn.question}</div>
                <div className="flex items-center gap-2.5 text-[12.5px]">
                  <span
                    className="rounded-md px-2 py-0.5 font-semibold uppercase"
                    style={{ background: "var(--bg-active)", color: "var(--accent-fg)" }}
                  >
                    {turn.coverage ?? "answered"}
                  </span>
                  <span style={{ color: "var(--text-tertiary)" }}>
                    {turn.jurisdictions.join(" + ")} · {turn.citations.length} verified citations ·{" "}
                    {turn.durationMs} ms
                  </span>
                </div>
                <div className="whitespace-pre-wrap text-[15px] leading-[1.68]">{turn.answer}</div>
                {turn.citations.length > 0 && (
                  <div className="space-y-2 pt-2">
                    {turn.citations.map((c) => (
                      <div
                        key={`${turn.id}-${c.blockId}`}
                        className="rounded-xl border px-4 py-3 text-[13.5px]"
                        style={{ background: "var(--bg-panel)" }}
                      >
                        <div className="font-semibold" style={{ color: "var(--accent-fg)" }}>
                          {c.citation}
                        </div>
                        <div className="mt-1 leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                          &ldquo;{c.quote}&rdquo;
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </article>
            ))}

            {busy && (
              <div className="text-[14.5px]" style={{ color: "var(--text-secondary)" }}>
                Canon is searching the local corpus and verifying citations…
              </div>
            )}
          </div>
        </div>

        <form
          onSubmit={(e) => void submitQuestion(e)}
          className="border-t px-8 py-4"
          style={{ background: "var(--bg-toolbar)" }}
        >
          <div
            className="mx-auto flex max-w-[740px] items-center gap-2.5 rounded-xl border p-2 shadow-sm"
            style={{ background: "var(--bg-canvas)", borderColor: "var(--border-strong)" }}
          >
            <input
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ask a federal or California tax-code question…"
              className="h-9 flex-1 bg-transparent px-2 text-[15px] outline-none"
              style={{ color: "var(--text-primary)" }}
            />
            <button
              type="submit"
              disabled={busy || !question.trim()}
              className="desktop-btn desktop-btn-primary h-9 px-4"
            >
              {busy ? "Researching…" : "Ask Canon"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
