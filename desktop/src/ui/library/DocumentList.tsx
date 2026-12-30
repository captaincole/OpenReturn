/* What the open tab lists: the forms and the publications, or the books of the law. */
import type { LibraryDocument } from "../../kernel/types";
import type { LibraryRow, LibraryRows } from "../../viewModels/libraryRows";

const TERTIARY = { color: "var(--text-tertiary)" };
const NO_MATCH = "No title matches. Press Enter to search the text.";

function Row(props: { row: LibraryRow; onOpen: (document: LibraryDocument) => void }) {
  const { title, publisher, parts } = props.row;
  return (
    <div className="flex items-center justify-between gap-4 border-b px-4 py-2 last:border-b-0">
      <span className="min-w-0 truncate text-[14px]" title={title}>
        {title}
      </span>
      <span className="flex shrink-0 items-center gap-2 text-[12px]" style={TERTIARY}>
        {publisher}
        {parts.map(({ label, document }) => (
          <button
            key={document.docId}
            onClick={() => props.onOpen(document)}
            aria-label={`${label}: ${document.title}`}
            className="desktop-btn h-7 px-2.5 text-[12.5px]"
          >
            {label}
          </button>
        ))}
      </span>
    </div>
  );
}

function RowGroup(props: {
  title: string;
  rows: LibraryRow[];
  onOpen: (document: LibraryDocument) => void;
}) {
  if (props.rows.length === 0) return null;
  return (
    <section>
      <h2 className="mb-2 text-[13px]" style={TERTIARY}>
        {props.title}
      </h2>
      <div className="overflow-hidden rounded-xl border">
        {props.rows.map((row) => (
          <Row key={row.id} row={row} onOpen={props.onOpen} />
        ))}
      </div>
    </section>
  );
}

const counted = (count: number, one: string, many: string) =>
  `${count.toLocaleString("en-US")} ${count === 1 ? one : many}`;

export function FormList(props: {
  rows: LibraryRows;
  onOpen: (document: LibraryDocument) => void;
}) {
  const { forms, publications } = props.rows;
  if (forms.length + publications.length === 0)
    return (
      <div className="rounded-xl border px-4 py-6 text-[14px]" style={TERTIARY}>
        {NO_MATCH}
      </div>
    );
  return (
    <div className="space-y-6">
      <RowGroup title={counted(forms.length, "form", "forms")} rows={forms} onOpen={props.onOpen} />
      <RowGroup
        title={counted(publications.length, "publication", "publications")}
        rows={publications}
        onOpen={props.onOpen}
      />
    </div>
  );
}

/** The law: a few long books, each opened at its table of contents. */
export function LawList(props: {
  books: LibraryDocument[];
  /** How many sections each book has, by document; null until they are counted. */
  sections: Readonly<Record<string, number>> | null;
  onOpen: (document: LibraryDocument) => void;
}) {
  return (
    <div className="overflow-hidden rounded-xl border">
      {props.books.map((book) => (
        <button
          key={book.docId}
          onClick={() => props.onOpen(book)}
          className="flex w-full items-baseline justify-between gap-4 border-b px-4 py-3 text-left last:border-b-0 hover:bg-[var(--bg-hover)]"
        >
          <span className="min-w-0 text-[14px]">{book.title}</span>
          <span className="shrink-0 text-[12.5px]" style={TERTIARY}>
            {props.sections && counted(props.sections[book.docId] ?? 0, "section", "sections")}
          </span>
        </button>
      ))}
    </div>
  );
}
