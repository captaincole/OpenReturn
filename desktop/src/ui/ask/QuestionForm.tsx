/* Where the person writes a question, and picks the texts to search. */
import type { AskScreenActions, AskScreenState } from "../../viewModels/askScreen";

function SearchSwitch(props: { label: string; on: boolean; onChange: (on: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center gap-2">
      <input
        type="checkbox"
        checked={props.on}
        onChange={(event) => props.onChange(event.target.checked)}
      />
      <span>{props.label}</span>
    </label>
  );
}

export function QuestionForm(props: { state: AskScreenState; actions: AskScreenActions }) {
  const { state, actions } = props;
  const { draft, busy, canonReady } = state;

  function submit(event: React.FormEvent) {
    event.preventDefault();
    actions.ask();
  }

  return (
    <form onSubmit={submit} className="px-8 pt-2 pb-5">
      <div className="mx-auto max-w-[740px]">
        <div
          className="flex items-center gap-2.5 rounded-xl border p-2 shadow-sm"
          style={{ background: "var(--bg-canvas)", borderColor: "var(--border-strong)" }}
        >
          <input
            value={draft}
            onChange={(event) => actions.write(event.target.value)}
            placeholder="Ask a federal or California tax question…"
            className="h-9 flex-1 bg-transparent px-2 text-[15px] outline-none"
            style={{ color: "var(--text-primary)" }}
          />
          <button
            type="submit"
            disabled={busy || !canonReady || !draft.trim()}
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
          <SearchSwitch
            label="Federal (IRS)"
            on={state.searchFederal}
            onChange={actions.searchFederal}
          />
          <SearchSwitch
            label="California (FTB)"
            on={state.searchCalifornia}
            onChange={actions.searchCalifornia}
          />
        </div>
      </div>
    </form>
  );
}
