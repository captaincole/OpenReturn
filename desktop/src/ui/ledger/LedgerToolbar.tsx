import { IconPlus } from "../Icons";
import type { LedgerTab, LedgerViewProps } from "../LedgerView";

type LedgerContents = Pick<
  LedgerViewProps,
  "summary" | "facts" | "decisions" | "openQuestions" | "requestedActions" | "documents"
>;

/** Each tab with its label, in the order of the toolbar. */
export function ledgerTabLabels(contents: LedgerContents): [LedgerTab, string][] {
  const { summary, facts, decisions, openQuestions, requestedActions, documents } = contents;
  return [
    ["facts", `Tax Facts (${facts.length})`],
    ["decisions", `AI Decisions (${decisions.length})`],
    [
      "priorYear",
      `Prior Year${summary?.priorYear.hasPriorYearReturn ? ` (${summary.priorYear.derivedFacts.length})` : ""}`,
    ],
    [
      "questions",
      `Questions & Actions (${
        openQuestions.filter((i) => i.status === "open").length +
        requestedActions.filter((i) => i.status === "open").length
      })`,
    ],
    ["documents", `Documents (${documents.length})`],
    ["activity", "Activity"],
  ];
}

export function LedgerToolbar(props: {
  tab: LedgerTab;
  tabLabels: [LedgerTab, string][];
  onTab: (tab: LedgerTab) => void;
  filter: string;
  onFilter: (filter: string) => void;
  onToggleAddFact: () => void;
}) {
  const { tab, tabLabels, onTab, filter, onFilter, onToggleAddFact } = props;
  return (
    <div
      className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-3"
      style={{ background: "var(--bg-toolbar)" }}
    >
      <div
        className="inline-flex rounded-lg border p-1 text-[13px]"
        style={{ background: "var(--bg-subtle)" }}
      >
        {tabLabels.map(([id, label]) => (
          <button
            key={id}
            onClick={() => onTab(id)}
            className="rounded-md px-3 py-1.5 font-medium"
            style={{
              background: tab === id ? "var(--bg-canvas)" : "transparent",
              color: tab === id ? "var(--text-primary)" : "var(--text-secondary)",
            }}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="flex items-center gap-2.5">
        <input
          value={filter}
          onChange={(event) => onFilter(event.target.value)}
          placeholder="Filter…"
          className="desktop-input w-56"
        />
        {tab === "facts" && (
          <button onClick={onToggleAddFact} className="desktop-btn desktop-btn-primary">
            <IconPlus className="h-4 w-4" />
            <span>Add Fact</span>
          </button>
        )}
      </div>
    </div>
  );
}
