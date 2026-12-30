import type { LedgerScreenActions, LedgerScreenState } from "../../viewModels/ledgerScreen";
import { IconPlus } from "../Icons";

export function LedgerToolbar({
  state,
  actions,
}: {
  state: LedgerScreenState;
  actions: LedgerScreenActions;
}) {
  const { tab, tabs, filter } = state;
  return (
    <div
      className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-3"
      style={{ background: "var(--bg-toolbar)" }}
    >
      <div
        className="inline-flex rounded-lg border p-1 text-[13px]"
        style={{ background: "var(--bg-subtle)" }}
      >
        {tabs.map(([id, label]) => (
          <button
            key={id}
            onClick={() => actions.showTab(id)}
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
          onChange={(event) => actions.filterBy(event.target.value)}
          placeholder="Filter…"
          className="desktop-input w-56"
        />
        {tab === "facts" && (
          <button onClick={actions.toggleNewFact} className="desktop-btn desktop-btn-primary">
            <IconPlus className="h-4 w-4" />
            <span>Add Fact</span>
          </button>
        )}
      </div>
    </div>
  );
}
