import type { CorpusLibrary } from "../../kernel/types";
import type { LibraryTab } from "../../viewModels/libraryScreen";

export function LibraryTabs(props: {
  counts: Record<CorpusLibrary, number>;
  open: LibraryTab;
  onOpen: (tab: LibraryTab) => void;
}) {
  const { counts, open } = props;
  const tabs: [LibraryTab, string][] = [
    ["corpus", `IRS and FTB (${counts.corpus})`],
    ["law:federal", `Federal law (${counts["law:federal"]})`],
    ["law:CA", `California law (${counts["law:CA"]})`],
    ["graph", "Form graph"],
  ];
  return (
    <div
      className="inline-flex rounded-lg border p-1 text-[13px]"
      style={{ background: "var(--bg-subtle)" }}
    >
      {tabs.map(([id, label]) => (
        <button
          key={id}
          type="button"
          onClick={() => props.onOpen(id)}
          className="rounded-md px-3 py-1 font-medium"
          style={{
            background: open === id ? "var(--bg-canvas)" : "transparent",
            color: open === id ? "var(--text-primary)" : "var(--text-secondary)",
          }}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
