/* The Reference Library: its documents and their text, the law, the charts, and the searches. */
import { figureImage } from "../../canonHost/figureImage";
import {
  openLawContents,
  openLawSection,
  type LawPlace,
  type LawSectionView,
  type LawToc,
} from "../../canonHost/lawReader";
import { searchLibrary, type LibraryHit } from "../../canonHost/librarySearch";
import type {
  CorpusLibrary,
  DesktopKernel,
  Jurisdiction,
  LibraryBlock,
  LibraryDocument,
  LibrarySection,
} from "../../kernel/types";
import { loadFormGraph, type ScreenGraph } from "../formGraph";
import { loadStatuteCoverage, type StatuteCoverageData } from "../statuteCoverage";
import { loadedByKey, type Loaded } from "./loaded";
import type { Readable } from "./readable";

const MAX_SECTIONS = 400;
const MAX_BLOCKS = 120;
const MAX_HITS = 18;
const MAX_QUICK_HITS = 5;
const COUNT_SECTIONS = "SELECT doc_id, count(*) AS sections FROM ref_sections GROUP BY doc_id";

export interface DocumentOf {
  library: CorpusLibrary;
  docId: string;
}

export interface SectionOf extends DocumentOf {
  /** Null for a document that has no sections. */
  sectionId: string | null;
}

export interface LibrarySearch {
  library: CorpusLibrary;
  query: string;
  /** None means every jurisdiction. */
  jurisdictions?: Jurisdiction[];
}

export type LawPage =
  { kind: "contents"; contents: LawToc } | { kind: "section"; section: LawSectionView };

export interface Library {
  documents(library: CorpusLibrary): Readable<Loaded<LibraryDocument[]>>;
  sections(document: DocumentOf): Readable<Loaded<LibrarySection[]>>;
  /** How many sections each document of a library has, by document. */
  sectionCounts(library: CorpusLibrary): Readable<Loaded<Record<string, number>>>;
  blocks(section: SectionOf): Readable<Loaded<LibraryBlock[]>>;
  /** The publisher's own PDF; empty for a document that is a web page. */
  pdf(document: DocumentOf): Readable<Loaded<Uint8Array>>;
  search(search: LibrarySearch): Readable<Loaded<LibraryHit[]>>;
  /** Passages for each key press: a search of the words only, which asks no model. */
  quickSearch(words: string): Readable<Loaded<LibraryHit[]>>;
  lawPage(place: LawPlace): Readable<Loaded<LawPage>>;
  /** The chart that a passage transcribes, as printed; empty for any other passage. */
  chart(blockId: string): Readable<Loaded<Blob>>;
  formGraph(): Readable<Loaded<ScreenGraph>>;
  statuteCoverage(): Readable<Loaded<StatuteCoverageData>>;
}

async function lawPageAt(place: LawPlace): Promise<LawPage> {
  return place.kind === "contents"
    ? { kind: "contents", contents: await openLawContents(place.source, place.node) }
    : { kind: "section", section: await openLawSection(place.citation) };
}

/* A state for each value that names one, by the value's own text. */
function loadedBy<Key, T>(load: (key: Key) => Promise<T>) {
  const byText = loadedByKey((text) => load(JSON.parse(text) as Key));
  return (key: Key) => byText(JSON.stringify(key));
}

export function libraryOf({ corpus }: DesktopKernel): Library {
  const graph = loadedByKey(loadFormGraph);
  const coverage = loadedByKey(loadStatuteCoverage);
  return {
    documents: loadedBy((library: CorpusLibrary) => corpus.listDocuments(library)),
    sections: loadedBy(({ library, docId }: DocumentOf) =>
      corpus.getSections(docId, library, MAX_SECTIONS),
    ),
    sectionCounts: loadedBy(async (library: CorpusLibrary) => {
      const rows = await corpus.query(library, COUNT_SECTIONS, []);
      return Object.fromEntries(rows.map((row) => [String(row.doc_id), Number(row.sections)]));
    }),
    blocks: loadedBy(({ library, docId, sectionId }: SectionOf) =>
      corpus.getBlocks(docId, sectionId, library, MAX_BLOCKS),
    ),
    pdf: loadedBy(async ({ library, docId }: DocumentOf) => {
      const source = await corpus.getSource(docId, library);
      return source.format === "pdf" ? source.bytes : null;
    }) as Library["pdf"],
    search: loadedBy((search: LibrarySearch) => searchLibrary({ ...search, limit: MAX_HITS })),
    quickSearch: loadedByKey((query) =>
      searchLibrary({ query, limit: MAX_QUICK_HITS, mode: "fts" }),
    ),
    lawPage: loadedBy(lawPageAt),
    chart: loadedByKey(figureImage) as Library["chart"],
    formGraph: () => graph("graph"),
    statuteCoverage: () => coverage("statute-coverage"),
  };
}
