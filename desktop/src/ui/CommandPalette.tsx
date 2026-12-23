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

  const needle = query.trim().toLowerCase();
  const allNavCommands: Array<{ id: NavSection; label: string; shortcut: string }> = [
    { id: "home", label: "Home: your returns", shortcut: "⌘1" },
    { id: "overview", label: "Summary of this return", shortcut: "⌘2" },
    { id: "chat", label: "Talk to Cade about this return", shortcut: "⌘3" },
    { id: "deductions", label: "Deductions: standard or itemized", shortcut: "⌘4" },
    { id: "forms", label: "Forms & PDFs", shortcut: "⌘5" },
    { id: "ledger", label: "Ledger: facts, decisions, questions, documents", shortcut: "⌘6" },
    { id: "ask", label: "Ask the Tax Code", shortcut: "⌘7" },
    { id: "library", label: "Reference Library and the law", shortcut: "⌘8" },
    { id: "documents", label: "Documents: your W-2s, 1099s and other files", shortcut: "⌘9" },
    {
      id: "analyze",
      label: "Analyze a Return: read a filed return and ask Cade about it",
      shortcut: "⌘0",
    },
    { id: "settings", label: "Settings: models, keys, libraries", shortcut: "⌘," },
  ];
  const navCommands = allNavCommands.filter(
    (command) => !needle || command.label.toLowerCase().includes(needle),
  );

  const formMatches = (summary?.forms ?? [])
    .filter((form) => form.required || needle.length > 0)
    .filter(
      (form) =>
        !needle ||
        form.title.toLowerCase().includes(needle) ||
        form.formId.toLowerCase().includes(needle),
    )
    .slice(0, 6);

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/30 pt-20 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <div
        className="w-[620px] overflow-hidden rounded-xl border shadow-2xl"
        style={{ background: "var(--bg-canvas)", borderColor: "var(--border-strong)" }}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center border-b px-4 py-3.5">
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Escape") onClose();
            }}
            placeholder="Jump to view, tax form, or search IRS/FTB corpus…"
            className="w-full bg-transparent text-[15px] outline-none"
            style={{ color: "var(--text-primary)" }}
          />
          <kbd
            className="rounded border px-2 py-0.5 font-mono text-[11px]"
            style={{ color: "var(--text-tertiary)", background: "var(--bg-subtle)" }}
          >
            ESC
          </kbd>
        </div>

        <div className="max-h-[460px] overflow-y-auto p-2">
          {navCommands.length > 0 && (
            <div className="mb-2.5">
              <div
                className="px-3 py-1 text-[11px] font-semibold tracking-wider uppercase"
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
                  className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-[14px] hover:bg-[var(--bg-hover)]"
                >
                  <span>{cmd.label}</span>
                  <span className="font-mono text-[12px]" style={{ color: "var(--text-tertiary)" }}>
                    {cmd.shortcut}
                  </span>
                </button>
              ))}
            </div>
          )}

          {formMatches.length > 0 && (
            <div className="mb-2.5">
              <div
                className="px-3 py-1 text-[11px] font-semibold tracking-wider uppercase"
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
                  className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-[14px] hover:bg-[var(--bg-hover)]"
                >
                  <span>
                    {form.title}{" "}
                    <span
                      className="font-mono text-[12px]"
                      style={{ color: "var(--text-tertiary)" }}
                    >
                      ({form.formId})
                    </span>
                  </span>
                  <span className="text-[12px]" style={{ color: "var(--text-tertiary)" }}>
                    {form.required ? "Required" : "Optional"}
                  </span>
                </button>
              ))}
            </div>
          )}

          {corpusHits.length > 0 && (
            <div>
              <div
                className="px-3 py-1 text-[11px] font-semibold tracking-wider uppercase"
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
                  className="block w-full rounded-lg px-3 py-2 text-left hover:bg-[var(--bg-hover)]"
                >
                  <div className="text-[14px] font-medium" style={{ color: "var(--accent-fg)" }}>
                    {hit.citation}
                  </div>
                  <div
                    className="line-clamp-1 text-[13px]"
                    style={{ color: "var(--text-secondary)" }}
                  >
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
