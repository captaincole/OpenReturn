import { useState } from "react";
import { lawSourceOf, type LawPlace } from "../canonHost/lawReader";
import type {
  CorpusLibrary,
  CorpusStatus,
  DesktopKernel,
  Jurisdiction,
  LibraryDocument,
} from "../kernel/types";
import type { LawPosition } from "../viewModels/navigation";
import { FormGraphView } from "./formGraph/FormGraphView";
import { LawReader } from "./LawReader";
import { DocumentList } from "./library/DocumentList";
import { DocumentReader } from "./library/DocumentReader";
import { LibraryTabs } from "./library/LibraryTabs";
import { SearchForm, type JurisdictionFilter } from "./library/SearchForm";
import { SearchHits } from "./library/SearchHits";
import { useLibraryDocuments } from "./library/useLibraryDocuments";
import { useLibrarySearch } from "./library/useLibrarySearch";
import { useOpenDocument } from "./library/useOpenDocument";

const PUBLISHER_OF: Record<Jurisdiction, string> = { federal: "IRS", CA: "FTB" };

/* What is typed filters the titles at once; Enter searches the text itself. */
function documentsShown(docs: LibraryDocument[], filter: JurisdictionFilter, query: string) {
  const typed = query.trim().toLowerCase();
  return docs.filter((document) => {
    const inJurisdiction = filter === "all" || document.publisher === PUBLISHER_OF[filter];
    const inTitle = !typed || document.title.toLowerCase().includes(typed);
    return inJurisdiction && inTitle;
  });
}

export function LibraryView(props: {
  kernel: DesktopKernel;
  corpusStatus: CorpusStatus | null;
  law: LawPosition & { go: (place: LawPlace) => void; back: () => void };
}) {
  const { kernel, corpusStatus, law } = props;
  const [library, setLibrary] = useState<CorpusLibrary>("corpus");
  const [graphOpen, setGraphOpen] = useState(false);
  const { docs, error, setError } = useLibraryDocuments(kernel, library);
  const openDocument = useOpenDocument(kernel, library, setError);
  const search = useLibrarySearch({ library, onError: setError, onOpenLaw: law.go });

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

  if (openDocument.selectedDoc)
    return <DocumentReader document={openDocument.selectedDoc} open={openDocument} error={error} />;

  return (
    <div className="h-full overflow-y-auto px-8 py-6">
      <div className="mx-auto max-w-[820px] space-y-4">
        <SearchForm
          tabs={tabs}
          library={library}
          filter={search.filter}
          onFilter={search.setFilter}
          query={search.query}
          onQuery={(query) => {
            search.setQuery(query);
            search.clearHits();
          }}
          searching={search.searching}
          onSearch={(event) => {
            event.preventDefault();
            void search.search();
          }}
        />

        {error && (
          <div
            className="rounded-xl border px-4 py-3 text-[13.5px]"
            style={{ background: "var(--danger-bg)", color: "var(--danger-fg)" }}
          >
            {error}
          </div>
        )}

        {search.hits ? (
          <SearchHits
            hits={search.hits}
            query={search.query}
            onClose={search.clearHits}
            onOpenLaw={(citation) => law.go({ kind: "section", citation })}
          />
        ) : (
          <DocumentList
            shown={library === "corpus" ? documentsShown(docs, search.filter, search.query) : docs}
            total={docs.length}
            onOpen={(document) =>
              library === "corpus"
                ? openDocument.open(document)
                : law.go({ kind: "contents", source: lawSourceOf(document) })
            }
          />
        )}
      </div>
    </div>
  );
}
