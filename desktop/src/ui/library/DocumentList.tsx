/* The documents of the open tab, by title. */
import type { LibraryDocument } from "../../kernel/types";

export function DocumentList(props: {
  shown: LibraryDocument[];
  /** How many documents the tab has, with those the filter leaves out. */
  total: number;
  onOpen: (document: LibraryDocument) => void;
}) {
  const { shown } = props;
  return (
    <div>
      <div className="mb-2 text-[13px]" style={{ color: "var(--text-tertiary)" }}>
        {shown.length === props.total
          ? `${props.total} documents`
          : `${shown.length} of ${props.total} documents`}
      </div>
      <div className="overflow-hidden rounded-xl border">
        {shown.map((doc) => (
          <button
            key={doc.docId}
            onClick={() => props.onOpen(doc)}
            className="flex w-full items-baseline justify-between gap-4 border-b px-4 py-2.5 text-left last:border-b-0 hover:bg-[var(--bg-hover)]"
          >
            <span className="min-w-0 truncate text-[14px]">{doc.title}</span>
            <span className="shrink-0 text-[12px]" style={{ color: "var(--text-tertiary)" }}>
              {doc.publisher}
              {doc.totalPages > 1 ? ` · ${doc.totalPages} pages` : ""}
            </span>
          </button>
        ))}
        {shown.length === 0 && (
          <div className="px-4 py-6 text-[14px]" style={{ color: "var(--text-tertiary)" }}>
            No document title matches. Press Enter to search the text.
          </div>
        )}
      </div>
    </div>
  );
}
