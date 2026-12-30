import type { NewFact } from "../../viewModels/ledgerScreen";

export function AddFactForm(props: {
  fact: NewFact;
  onWrite: (change: Partial<NewFact>) => void;
  onSave: () => void;
}) {
  const { fact, onWrite, onSave } = props;
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        onSave();
      }}
      className="grid grid-cols-12 gap-2.5 border-b px-5 py-3.5"
      style={{ background: "var(--bg-inspector)" }}
    >
      <input
        value={fact.category}
        onChange={(event) => onWrite({ category: event.target.value })}
        placeholder="category"
        className="desktop-input col-span-2"
      />
      <input
        value={fact.key}
        onChange={(event) => onWrite({ key: event.target.value })}
        placeholder="fact_key (e.g. identity.occupation)"
        className="desktop-input col-span-3 font-mono"
        required
      />
      <input
        value={fact.value}
        onChange={(event) => onWrite({ value: event.target.value })}
        placeholder="value"
        className="desktop-input col-span-2"
        required
      />
      <input
        value={fact.source}
        onChange={(event) => onWrite({ source: event.target.value })}
        placeholder="source citation (required)"
        className="desktop-input col-span-3"
        required
      />
      <button type="submit" className="desktop-btn desktop-btn-primary col-span-2">
        Save Fact
      </button>
    </form>
  );
}
