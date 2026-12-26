import type { useNewFact } from "./useNewFact";

export function AddFactForm({ newFact }: { newFact: ReturnType<typeof useNewFact> }) {
  const {
    newCategory,
    setNewCategory,
    newKey,
    setNewKey,
    newValue,
    setNewValue,
    newSource,
    setNewSource,
    handleAddFact,
  } = newFact;
  return (
    <form
      onSubmit={(event) => void handleAddFact(event)}
      className="grid grid-cols-12 gap-2.5 border-b px-5 py-3.5"
      style={{ background: "var(--bg-inspector)" }}
    >
      <input
        value={newCategory}
        onChange={(event) => setNewCategory(event.target.value)}
        placeholder="category"
        className="desktop-input col-span-2"
      />
      <input
        value={newKey}
        onChange={(event) => setNewKey(event.target.value)}
        placeholder="fact_key (e.g. identity.occupation)"
        className="desktop-input col-span-3 font-mono"
        required
      />
      <input
        value={newValue}
        onChange={(event) => setNewValue(event.target.value)}
        placeholder="value"
        className="desktop-input col-span-2"
        required
      />
      <input
        value={newSource}
        onChange={(event) => setNewSource(event.target.value)}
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
