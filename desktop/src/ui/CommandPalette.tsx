import { useEffect, useRef, useState } from "react";
import type { EngineEvaluationSummary } from "../engine/engineClient";
import type { CorpusSearchHit, DesktopKernel } from "../kernel/types";
import type { NavSection } from "./App";

export function CommandPalette(props: {
  open: boolean;
  onClose: () => void;
  kernel: DesktopKernel;
  summary: EngineEvaluationSummary | null;
  onNavigate: (section: NavSection) => void;
  onSelectForm: (formId: string) => void;
}) {
  const { open, onClose, kernel, summary, onNavigate, onSelectForm } = props;
  const [query, setQuery] = useState("");
  const [corpusHits, setCorpusHits] = useState<CorpusSearchHit[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery("");
      setCorpusHits([]);
      setTimeout(() => inputRef.current?.focus(), 10);
    }
  }, [open]);

  useEffect(() => {
    if (!open || query.trim().length < 3) {
      setCorpusHits([]);
      return;
    }
    const timer = setTimeout(() => {
      void kernel.corpus
        .search({ query: query.trim(), limit: 5 })
        .then((res) => setCorpusHits(res.hits))
        .catch(() => setCorpusHits([]));
    }, 150);
    return () => clearTimeout(timer);
  }, [open, query, kernel]);

  if (!open) return null;

  const q = query.trim().toLowerCase();
  const allNavCommands: Array<{ id: NavSection; label: string; shortcut: string }> = [
    { id: "overview", label: "Overview — Tax Picture & Readiness", shortcut: "⌘1" },
    { id: "chat", label: "Cade CPA — Return Conversation", shortcut: "⌘2" },
    { id: "deductions", label: "Deductions — Standard vs Itemized", shortcut: "⌘3" },
    { id: "forms", label: "Forms & PDFs — Evaluated Forms", shortcut: "⌘4" },
    { id: "ledger", label: "Ledger — Facts, Decisions, Questions, Docs", shortcut: "⌘5" },
    { id: "ask", label: "Ask The Tax Code — Multi-turn Research", shortcut: "⌘6" },
    { id: "library", label: "Reference Library & Statute Browser", shortcut: "⌘7" },
    { id: "settings", label: "Settings — Models & OS Keychain", shortcut: "⌘," },
  ];
  const navCommands = allNavCommands.filter((c) => !q || c.label.toLowerCase().includes(q));

  const formMatches = (summary?.forms ?? [])
    .filter((f) => f.required || q.length > 0)
    .filter(
      (f) => !q || f.title.toLowerCase().includes(q) || f.formId.toLowerCase().includes(q),
    )
    .slice(0, 6);

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/30 pt-20 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <div
        className="w-[560px] overflow-hidden rounded-xl border shadow-2xl"
        style={{ background: "var(--bg-canvas)", borderColor: "var(--border-strong)" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center border-b px-3.5 py-2.5">
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") onClose();
            }}
            placeholder="Jump to view, tax form, or search IRS/FTB corpus…"
            className="w-full bg-transparent text-sm outline-none"
            style={{ color: "var(--text-primary)" }}
          />
          <kbd
            className="rounded border px-1.5 py-0.5 font-mono text-[10px]"
            style={{ color: "var(--text-tertiary)", background: "var(--bg-subtle)" }}
          >
            ESC
          </kbd>
        </div>

        <div className="max-h-[420px] overflow-y-auto p-1.5">
          {navCommands.length > 0 && (
            <div className="mb-2">
              <div
                className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider"
                style={{ color: "var(--text-tertiary)" }}
              >
                Views
              </div>
              {navCommands.map((cmd) => (
                <button
                  key={cmd.id}
                  onClick={() => {
                    onNavigate(cmd.id);
                    onClose();
                  }}
                  className="flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-xs hover:bg-[var(--bg-hover)]"
                >
                  <span>{cmd.label}</span>
                  <span className="font-mono text-[11px]" style={{ color: "var(--text-tertiary)" }}>
                    {cmd.shortcut}
                  </span>
                </button>
              ))}
            </div>
          )}

          {formMatches.length > 0 && (
            <div className="mb-2">
              <div
                className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider"
                style={{ color: "var(--text-tertiary)" }}
              >
                Tax Forms
              </div>
              {formMatches.map((form) => (
                <button
                  key={form.formId}
                  onClick={() => {
                    onSelectForm(form.formId);
                    onNavigate("forms");
                    onClose();
                  }}
                  className="flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-xs hover:bg-[var(--bg-hover)]"
                >
                  <span>
                    {form.title}{" "}
                    <span className="font-mono text-[11px]" style={{ color: "var(--text-tertiary)" }}>
                      ({form.formId})
                    </span>
                  </span>
                  <span className="text-[11px]" style={{ color: "var(--text-tertiary)" }}>
                    {form.required ? "Required" : "Optional"}
                  </span>
                </button>
              ))}
            </div>
          )}

          {corpusHits.length > 0 && (
            <div>
              <div
                className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider"
                style={{ color: "var(--text-tertiary)" }}
              >
                Instant IRS/FTB Corpus Search (Rust FTS5)
              </div>
              {corpusHits.map((hit) => (
                <button
                  key={hit.blockId}
                  onClick={() => {
                    onNavigate("library");
                    onClose();
                  }}
                  className="block w-full rounded-md px-2.5 py-1.5 text-left hover:bg-[var(--bg-hover)]"
                >
                  <div className="text-xs font-medium" style={{ color: "var(--accent-fg)" }}>
                    {hit.citation}
                  </div>
                  <div className="line-clamp-1 text-[11px]" style={{ color: "var(--text-secondary)" }}>
                    {hit.snippet}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
