import { useEffect, useState } from "react";
import { lawPlaceOf, lawSourceOf } from "../canonHost/lawReader";
import { searchLibrary, type LibraryHit } from "../canonHost/librarySearch";
import type {
  CorpusLibrary,
  CorpusStatus,
  DesktopKernel,
  Jurisdiction,
  LibraryBlock,
  LibraryDocument,
  LibrarySection,
} from "../kernel/types";
import { ChartPicture } from "./ChartPicture";
import { FormGraphView } from "./formGraph/FormGraphView";
import { LawCitation } from "./LawCitation";
import { LawReader } from "./LawReader";
import type { LawTrail } from "./useLawTrail";

const SECTION_EXAMPLE = { "law:federal": "469(g) or 1.469-5T", "law:CA": "17041(a)" };

/* On the California tab a bare number is California's: "17041" is "CA 17041". */
function citationTyped(library: CorpusLibrary, typed: string): string {
  const text = typed.trim();
  const isNumber = text[0] >= "0" && text[0] <= "9";
  return library === "law:CA" && isNumber ? `CA ${text}` : text;
}

type LibraryTab = CorpusLibrary | "graph";

function LibraryTabs(props: {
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

export function LibraryView(props: {
  kernel: DesktopKernel;
  corpusStatus: CorpusStatus | null;
  law: LawTrail;
}) {
  const { kernel, corpusStatus, law } = props;
  const [library, setLibrary] = useState<CorpusLibrary>("corpus");
  const [graphOpen, setGraphOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [jurisdictionFilter, setJurisdictionFilter] = useState<"all" | Jurisdiction>("all");
  const [searchHits, setSearchHits] = useState<LibraryHit[] | null>(null);
  const [searching, setSearching] = useState(false);

  const [docs, setDocs] = useState<LibraryDocument[]>([]);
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
    setSearchHits(null);
    setError(null);
    setSourcePdfUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    void kernel.corpus
      .listDocuments(library)
      .then((list) => {
        setDocs(list);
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

  async function runSearch(event: React.FormEvent) {
    event.preventDefault();
    if (!searchQuery.trim()) {
      setSearchHits(null);
      return;
    }
    const cited = library === "corpus" ? null : lawPlaceOf(citationTyped(library, searchQuery));
    if (cited) {
      law.go(cited);
      return;
    }
    setSearching(true);
    setError(null);
    try {
      const hits = await searchLibrary({
        query: searchQuery.trim(),
        library,
        jurisdictions:
          library === "corpus" && jurisdictionFilter !== "all" ? [jurisdictionFilter] : undefined,
        limit: 18,
      });
      setSearchHits(hits);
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

  function closeDocument() {
    setSelectedDoc(null);
    setSections([]);
    setBlocks([]);
    setSourcePdfUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
  }

  /* What is typed filters the titles at once; Enter searches the text itself. */
  const typed = library === "corpus" ? searchQuery.trim().toLowerCase() : "";
  const publisherOf: Record<Jurisdiction, string> = { federal: "IRS", CA: "FTB" };
  const filteredDocs = docs.filter((document) => {
    const inJurisdiction =
      library !== "corpus" ||
      jurisdictionFilter === "all" ||
      document.publisher === publisherOf[jurisdictionFilter];
    const inTitle = !typed || document.title.toLowerCase().includes(typed);
    return inJurisdiction && inTitle;
  });

  const tabs = (
    <LibraryTabs
      status={corpusStatus}
      open={graphOpen ? "graph" : library}
      onOpen={(tab) => {
        setGraphOpen(tab === "graph");
        if (tab !== "graph") setLibrary(tab);
      }}
    />
  );

  if (law.place)
    return (
      <LawReader place={law.place} backLabel={law.backLabel} onGo={law.go} onBack={law.back} />
    );

  if (graphOpen) return <FormGraphView tabs={tabs} />;

  if (selectedDoc) {
    return (
      <div className="flex h-full overflow-hidden">
        <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
          <div className="px-8 pt-5 pb-4">
            <div className="mx-auto max-w-[740px]">
              <button
                onClick={closeDocument}
                className="text-[13.5px] hover:underline"
                style={{ color: "var(--text-secondary)" }}
              >
                ← All documents
              </button>
              <div className="mt-2 flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="text-[19px] leading-snug font-semibold">{selectedDoc.title}</div>
                  <div className="mt-0.5 text-[13px]" style={{ color: "var(--text-tertiary)" }}>
                    {selectedDoc.publisher}
                    {selectedDoc.published ? ` · Issued ${selectedDoc.published}` : ""}
                    {selectedDoc.totalPages > 1 ? ` · ${selectedDoc.totalPages} pages` : ""}
                  </div>
                </div>
                {selectedDoc.format === "pdf" && selectedDoc.hasSourceBlob && (
                  <button
                    onClick={() => (sourcePdfUrl ? setSourcePdfUrl(null) : void openEmbeddedPdf())}
                    className="desktop-btn shrink-0"
                  >
                    {sourcePdfUrl ? "Back to the text" : "Open the PDF"}
                  </button>
                )}
              </div>
              {error && (
                <div className="mt-3 text-[13.5px]" style={{ color: "var(--danger-fg)" }}>
                  {error}
                </div>
              )}
            </div>
          </div>

          {sourcePdfUrl ? (
            <iframe
              title={selectedDoc.title}
              src={sourcePdfUrl}
              className="h-full w-full flex-1 bg-white"
            />
          ) : (
            <div className="flex-1 overflow-y-auto px-8 pb-8">
              <div className="mx-auto max-w-[740px] space-y-4">
                {blocks.map((block) => (
                  <div key={block.blockId} title={block.blockId}>
                    <p className="text-[15.5px] leading-[1.7] whitespace-pre-wrap">{block.text}</p>
                    <ChartPicture blockId={block.blockId} />
                  </div>
                ))}
                {blocks.length === 0 && (
                  <div className="text-[14.5px]" style={{ color: "var(--text-tertiary)" }}>
                    This section has no text.
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {!sourcePdfUrl && sections.length > 1 && (
          <nav className="w-60 shrink-0 overflow-y-auto border-l py-5 pr-3 pl-4">
            <div
              className="mb-2 px-2 text-[12px] font-semibold tracking-wider uppercase"
              style={{ color: "var(--text-tertiary)" }}
            >
              In this document
            </div>
            {sections.map((sec) => {
              const active = selectedSectionId === sec.sectionId;
              return (
                <button
                  key={sec.sectionId}
                  onClick={() => setSelectedSectionId(sec.sectionId)}
                  className="block w-full rounded-md px-2 py-1.5 text-left text-[13px] leading-snug hover:bg-[var(--bg-hover)]"
                  style={{
                    color: active ? "var(--accent-fg)" : "var(--text-secondary)",
                    fontWeight: active ? 600 : 400,
                  }}
                >
                  <span className="line-clamp-2">{sec.heading}</span>
                </button>
              );
            })}
          </nav>
        )}
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto px-8 py-6">
      <div className="mx-auto max-w-[820px] space-y-4">
        <form onSubmit={(event) => void runSearch(event)} className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            {tabs}
            {library === "corpus" && (
              <select
                value={jurisdictionFilter}
                onChange={(event) =>
                  setJurisdictionFilter(event.target.value as "all" | Jurisdiction)
                }
                className="desktop-input"
              >
                <option value="all">Federal and California</option>
                <option value="federal">Federal (IRS)</option>
                <option value="CA">California (FTB)</option>
              </select>
            )}
          </div>

          <div className="flex gap-2.5">
            <input
              value={searchQuery}
              onChange={(event) => {
                setSearchQuery(event.target.value);
                setSearchHits(null);
              }}
              placeholder={
                library === "corpus"
                  ? "Type to find a document by title. Press Enter to search the text."
                  : `Type a section, such as ${SECTION_EXAMPLE[library]}, or words to search for.`
              }
              className="desktop-input min-w-0 flex-1"
            />
            <button
              type="submit"
              disabled={searching || !searchQuery.trim()}
              className="desktop-btn desktop-btn-primary"
            >
              {searching ? "Searching…" : "Search the text"}
            </button>
          </div>
        </form>

        {error && (
          <div
            className="rounded-xl border px-4 py-3 text-[13.5px]"
            style={{ background: "var(--danger-bg)", color: "var(--danger-fg)" }}
          >
            {error}
          </div>
        )}

        {searchHits ? (
          <div className="space-y-4">
            <div
              className="flex items-center justify-between gap-3 text-[14px]"
              style={{ color: "var(--text-secondary)" }}
            >
              <span>
                {searchHits.length} passages found for &ldquo;{searchQuery.trim()}&rdquo;
              </span>
              <button type="button" onClick={() => setSearchHits(null)} className="hover:underline">
                Back to the documents
              </button>
            </div>
            {searchHits.map((hit) => (
              <article
                key={hit.blockId}
                className="rounded-xl border p-4"
                style={{ background: "var(--bg-panel)" }}
              >
                <div className="mb-2 flex items-center justify-between gap-2">
                  <div
                    className="text-[14.5px] font-semibold"
                    style={{ color: "var(--accent-fg)" }}
                  >
                    <LawCitation
                      blockId={hit.blockId}
                      onOpen={(citation) => law.go({ kind: "section", citation })}
                    >
                      {hit.citation}
                    </LawCitation>
                  </div>
                </div>
                <p
                  className="text-[14.5px] leading-relaxed whitespace-pre-wrap"
                  style={{ color: "var(--text-primary)" }}
                >
                  {hit.text.slice(0, 750)}
                  {hit.text.length > 750 ? "…" : ""}
                </p>
              </article>
            ))}
          </div>
        ) : (
          <div>
            <div className="mb-2 text-[13px]" style={{ color: "var(--text-tertiary)" }}>
              {filteredDocs.length === docs.length
                ? `${docs.length} documents`
                : `${filteredDocs.length} of ${docs.length} documents`}
            </div>
            <div className="overflow-hidden rounded-xl border">
              {filteredDocs.map((doc) => (
                <button
                  key={doc.docId}
                  onClick={() =>
                    library === "corpus"
                      ? setSelectedDoc(doc)
                      : law.go({ kind: "contents", source: lawSourceOf(doc) })
                  }
                  className="flex w-full items-baseline justify-between gap-4 border-b px-4 py-2.5 text-left last:border-b-0 hover:bg-[var(--bg-hover)]"
                >
                  <span className="min-w-0 truncate text-[14px]">{doc.title}</span>
                  <span className="shrink-0 text-[12px]" style={{ color: "var(--text-tertiary)" }}>
                    {doc.publisher}
                    {doc.totalPages > 1 ? ` · ${doc.totalPages} pages` : ""}
                  </span>
                </button>
              ))}
              {filteredDocs.length === 0 && (
                <div className="px-4 py-6 text-[14px]" style={{ color: "var(--text-tertiary)" }}>
                  No document title matches. Press Enter to search the text.
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
