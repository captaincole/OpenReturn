import type { CorpusLibrary, CorpusStatus } from "../../kernel/types";

export type LibraryTab = CorpusLibrary | "graph";

export function LibraryTabs(props: {
  status: CorpusStatus | null;
  open: LibraryTab;
  onOpen: (tab: LibraryTab) => void;
}) {
  const { status, open } = props;
  const tabs: [LibraryTab, string][] = [
    ["corpus", `IRS and FTB (${status?.corpusDocCount ?? 0})`],
    ["law:federal", `Federal law (${status?.federalLawDocCount ?? 0})`],
    ["law:CA", `California law (${status?.caLawDocCount ?? 0})`],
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
