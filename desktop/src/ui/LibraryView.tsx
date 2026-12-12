import { useEffect, useState } from "react";
import type {
  CorpusLibrary,
  CorpusSearchResponse,
  CorpusStatus,
  DesktopKernel,
  Jurisdiction,
  LibraryBlock,
  LibraryDocument,
  LibrarySection,
} from "../kernel/types";

export function LibraryView(props: {
  kernel: DesktopKernel;
  corpusStatus: CorpusStatus | null;
}) {
  const { kernel, corpusStatus } = props;
  const [library, setLibrary] = useState<CorpusLibrary>("corpus");
  const [searchQuery, setSearchQuery] = useState("");
  const [jurisdictionFilter, setJurisdictionFilter] = useState<"all" | Jurisdiction>("all");
  const [searchRes, setSearchRes] = useState<CorpusSearchResponse | null>(null);
  const [searching, setSearching] = useState(false);

  const [docs, setDocs] = useState<LibraryDocument[]>([]);
  const [docFilter, setDocFilter] = useState("");
  const [selectedDoc, setSelectedDoc] = useState<LibraryDocument | null>(null);
  const [sections, setSections] = useState<LibrarySection[]>([]);
  const [selectedSectionId, setSelectedSectionId] = useState<string | null>(null);
  const [blocks, setBlocks] = useState<LibraryBlock[]>([]);
  const [sourcePdfUrl, setSourcePdfUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setSelectedDoc(null);
    setSections([]);
    setBlocks([]);
    setSearchRes(null);
    setError(null);
    setSourcePdfUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    void kernel.corpus
      .listDocuments(library)
      .then((list) => {
        setDocs(list);
        if (list.length > 0) setSelectedDoc(list[0]);
      })
      .catch((err) => {
        setDocs([]);
        setError(err instanceof Error ? err.message : String(err));
      });
  }, [kernel, library]);

  useEffect(() => {
    if (!selectedDoc) return;
    setSelectedSectionId(null);
    setSourcePdfUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    void kernel.corpus
      .getSections(selectedDoc.docId, library, 400)
      .then((secList) => {
        setSections(secList);
        const firstId = secList[0]?.sectionId ?? null;
        setSelectedSectionId(firstId);
      })
      .catch(() => setSections([]));
  }, [kernel, library, selectedDoc]);

  useEffect(() => {
    if (!selectedDoc) return;
    void kernel.corpus
      .getBlocks(selectedDoc.docId, selectedSectionId, library, 120)
      .then(setBlocks)
      .catch(() => setBlocks([]));
  }, [kernel, library, selectedDoc, selectedSectionId]);

  async function runSearch(e: React.FormEvent) {
    e.preventDefault();
    if (!searchQuery.trim()) {
      setSearchRes(null);
      return;
    }
    setSearching(true);
    setError(null);
    try {
      const res = await kernel.corpus.search({
        query: searchQuery.trim(),
        library,
        jurisdictions:
          library === "corpus" && jurisdictionFilter !== "all" ? [jurisdictionFilter] : undefined,
        limit: 18,
      });
      setSearchRes(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setSearching(false);
    }
  }

  async function openEmbeddedPdf() {
    if (!selectedDoc) return;
    try {
      const payload = await kernel.corpus.getSource(selectedDoc.docId, library);
      if (payload.format === "pdf") {
        if (sourcePdfUrl) URL.revokeObjectURL(sourcePdfUrl);
        const blob = new Blob([payload.bytes.slice().buffer], { type: "application/pdf" });
        setSourcePdfUrl(URL.createObjectURL(blob));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }

  const filteredDocs = docs.filter((d) => {
    if (!docFilter.trim()) return true;
    const q = docFilter.toLowerCase();
    return d.title.toLowerCase().includes(q) || d.publisher.toLowerCase().includes(q);
  });

  return (
    <div className="flex h-full flex-col overflow-hidden">
      {/* Top library toolbar */}
      <form
        onSubmit={(e) => void runSearch(e)}
        className="flex flex-wrap items-center gap-2 border-b px-4 py-2"
        style={{ background: "var(--bg-toolbar)" }}
      >
        <div
          className="inline-flex rounded-md border p-0.5 text-xs"
          style={{ background: "var(--bg-subtle)" }}
        >
          {(
            [
              ["corpus", `IRS & FTB (${corpusStatus?.corpusDocCount ?? 0})`],
              ["law:federal", `Federal Law (${corpusStatus?.federalLawDocCount ?? 0})`],
              ["law:CA", `CA Law (${corpusStatus?.caLawDocCount ?? 0})`],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setLibrary(id)}
              className="rounded px-2.5 py-1 text-[11.5px] font-medium"
              style={{
                background: library === id ? "var(--bg-canvas)" : "transparent",
                color: library === id ? "var(--text-primary)" : "var(--text-secondary)",
              }}
            >
              {label}
            </button>
          ))}
        </div>

        <input
          value={searchQuery}
          onChange={(e) => {
            setSearchQuery(e.target.value);
            if (!e.target.value.trim()) setSearchRes(null);
          }}
          placeholder="Full-text search (Rust FTS5)… leave blank to browse documents"
          className="desktop-input min-w-[260px] flex-1"
        />

        {library === "corpus" && (
          <select
            value={jurisdictionFilter}
            onChange={(e) => setJurisdictionFilter(e.target.value as "all" | Jurisdiction)}
            className="desktop-input"
          >
            <option value="all">All Jurisdictions</option>
            <option value="federal">Federal (IRS)</option>
            <option value="CA">California (FTB)</option>
          </select>
        )}

        <button type="submit" disabled={searching} className="desktop-btn desktop-btn-primary">
          {searching ? "Searching…" : "Search"}
        </button>
        {searchRes && (
          <button
            type="button"
            onClick={() => {
              setSearchQuery("");
              setSearchRes(null);
            }}
            className="desktop-btn"
          >
            Browse Docs
          </button>
        )}
      </form>

      {error && (
        <div
          className="border-b px-4 py-2 text-xs"
          style={{ background: "var(--danger-bg)", color: "var(--danger-fg)" }}
        >
          {error}
        </div>
      )}

      {/* Search Results Mode */}
      {searchRes ? (
        <div className="flex-1 overflow-y-auto p-5">
          <div className="mx-auto max-w-3xl space-y-3">
            <div className="text-xs" style={{ color: "var(--text-secondary)" }}>
              {searchRes.hits.length} passages matched in{" "}
              <span className="tabular-nums font-mono font-medium" style={{ color: "var(--accent-fg)" }}>
                {searchRes.elapsedMs} ms
              </span>{" "}
              (native Rust FTS5 on {searchRes.library})
            </div>
            {searchRes.hits.map((hit) => (
              <article key={hit.blockId} className="rounded-lg border p-3.5">
                <div className="mb-1 flex items-center justify-between gap-2">
                  <div className="text-xs font-semibold" style={{ color: "var(--accent-fg)" }}>
                    {hit.citation}
                  </div>
                  <span
                    className="rounded px-1.5 py-0.5 font-mono text-[10px]"
                    style={{ background: "var(--bg-subtle)", color: "var(--text-secondary)" }}
                  >
                    {hit.publisher}
                  </span>
                </div>
                <p className="whitespace-pre-wrap text-xs leading-relaxed" style={{ color: "var(--text-primary)" }}>
                  {hit.text.slice(0, 700)}
                  {hit.text.length > 700 ? "…" : ""}
                </p>
              </article>
            ))}
          </div>
        </div>
      ) : (
        /* Native 3-Column Browser Mode (Documents -> Sections -> Reader/PDF) */
        <div className="flex flex-1 overflow-hidden">
          {/* Col 1: Documents */}
          <div
            className="flex w-64 shrink-0 flex-col border-r"
            style={{ background: "var(--bg-inspector)" }}
          >
            <div className="border-b p-2">
              <input
                value={docFilter}
                onChange={(e) => setDocFilter(e.target.value)}
                placeholder={`Filter ${docs.length} documents…`}
                className="desktop-input h-7 w-full text-xs"
              />
            </div>
            <div className="flex-1 overflow-y-auto p-1">
              {filteredDocs.map((doc) => {
                const active = selectedDoc?.docId === doc.docId;
                return (
                  <button
                    key={doc.docId}
                    onClick={() => setSelectedDoc(doc)}
                    className="mb-0.5 block w-full rounded-md px-2.5 py-1.5 text-left"
                    style={{
                      background: active ? "var(--bg-active)" : "transparent",
                      color: active ? "var(--accent-fg)" : "var(--text-primary)",
                    }}
                  >
                    <div className="line-clamp-2 text-xs font-medium">{doc.title}</div>
                    <div className="mt-0.5 text-[10.5px]" style={{ color: "var(--text-tertiary)" }}>
                      {doc.publisher} · {doc.format.toUpperCase()}
                      {doc.totalPages > 0 ? ` · ${doc.totalPages}p` : ""}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Col 2: Sections TOC */}
          <div className="flex w-60 shrink-0 flex-col border-r">
            <div
              className="border-b px-3 py-2 text-[11px] font-semibold uppercase tracking-wider"
              style={{ color: "var(--text-tertiary)", background: "var(--bg-subtle)" }}
            >
              Sections ({sections.length})
            </div>
            <div className="flex-1 overflow-y-auto p-1">
              {sections.map((sec) => {
                const active = selectedSectionId === sec.sectionId;
                return (
                  <button
                    key={sec.sectionId}
                    onClick={() => {
                      setSourcePdfUrl(null);
                      setSelectedSectionId(sec.sectionId);
                    }}
                    className="mb-0.5 block w-full rounded-md px-2.5 py-1.5 text-left text-xs"
                    style={{
                      background: active ? "var(--bg-active)" : "transparent",
                      color: active ? "var(--accent-fg)" : "var(--text-primary)",
                    }}
                  >
                    <div className="line-clamp-2">{sec.heading}</div>
                    {sec.firstPage > 0 && (
                      <div className="text-[10px]" style={{ color: "var(--text-tertiary)" }}>
                        p. {sec.firstPage}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Col 3: Passage Reader or Embedded Original PDF */}
          <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
            {selectedDoc && (
              <div
                className="flex items-center justify-between gap-2 border-b px-4 py-2"
                style={{ background: "var(--bg-toolbar)" }}
              >
                <div className="min-w-0">
                  <div className="truncate text-xs font-semibold">{selectedDoc.title}</div>
                  <div className="text-[11px]" style={{ color: "var(--text-tertiary)" }}>
                    {selectedDoc.publisher}
                    {selectedDoc.published ? ` · Issued ${selectedDoc.published}` : ""}
                  </div>
                </div>
                {selectedDoc.format === "pdf" && selectedDoc.hasSourceBlob && (
                  <button
                    onClick={() =>
                      sourcePdfUrl ? setSourcePdfUrl(null) : void openEmbeddedPdf()
                    }
                    className="desktop-btn shrink-0"
                  >
                    {sourcePdfUrl ? "Back to Text" : "Open Embedded PDF"}
                  </button>
                )}
              </div>
            )}

            {sourcePdfUrl ? (
              <iframe title={selectedDoc?.title ?? "PDF"} src={sourcePdfUrl} className="h-full w-full flex-1 bg-white" />
            ) : (
              <div className="flex-1 overflow-y-auto px-6 py-4">
                <div className="mx-auto max-w-2xl space-y-3">
                  {blocks.map((block) => (
                    <div key={block.blockId} className="space-y-1">
                      <div className="font-mono text-[10px]" style={{ color: "var(--text-tertiary)" }}>
                        {block.blockId} {block.pageNum > 0 ? `· p. ${block.pageNum}` : ""}
                      </div>
                      <p className="whitespace-pre-wrap text-[13px] leading-relaxed">
                        {block.text}
                      </p>
                    </div>
                  ))}
                  {blocks.length === 0 && (
                    <div className="text-xs" style={{ color: "var(--text-tertiary)" }}>
                      Select a document and section to read.
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
