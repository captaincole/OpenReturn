/* The Reference Library: its tabs, the search, the open document, and the law. */
import { lawPlaceOf, lawSourceOf, type LawPlace } from "../canonHost/lawReader";
import type { LibraryHit } from "../canonHost/librarySearch";
import type { AppModel } from "../core/state/appModel";
import type { DocumentOf } from "../core/state/library";
import { NOT_LOADED, type Loaded } from "../core/state/loaded";
import { derived, following, StateCell, type Readable } from "../core/state/readable";
import { verifiedSectionsFor, type SectionCoverageSummary } from "../core/statuteCoverage";
import type {
  CorpusLibrary,
  Jurisdiction,
  LibraryBlock,
  LibraryDocument,
  LibrarySection,
} from "../kernel/types";
import { chartsOf, type ChartOf } from "./charts";
import { lawPageState, type LawReaderState } from "./lawPage";
import { libraryRows, type LibraryRows } from "./libraryRows";
import type { LibraryTab, Navigation } from "./navigation";
import type { ViewModel } from "./viewModel";

export type JurisdictionFilter = "all" | Jurisdiction;

export interface OpenDocument {
  document: LibraryDocument;
  sections: LibrarySection[];
  openSectionId: string | null;
  /** The passages of the open section; null until they are read. */
  blocks: LibraryBlock[] | null;
  /** The publisher's own PDF, while the person looks at it. */
  pdf: Uint8Array | null;
  problem: string | null;
}

export interface LibraryScreenState {
  tab: LibraryTab;
  /** The page of the law that is open, above everything else. */
  law: LawReaderState | null;
  open: OpenDocument | null;
  query: string;
  /** The jurisdictions that the open tab shows. The law shows one at a time. */
  filter: JurisdictionFilter;
  /** The forms and publications whose title has what is typed. */
  rows: LibraryRows;
  /** The books of the law, and how many sections each has. */
  books: LibraryDocument[];
  sectionCounts: Readonly<Record<string, number>> | null;
  /** Formally verified statutes in the active law jurisdiction. */
  verifiedSections: SectionCoverageSummary[];
  /** The passages that the last search found; null when the list of documents shows. */
  hits: LibraryHit[] | null;
  searching: boolean;
  problem: string | null;
  chartOf: ChartOf;
}

export interface LibraryScreenActions {
  openTab(tab: LibraryTab): void;
  write(query: string): void;
  filterBy(filter: JurisdictionFilter): void;
  search(): void;
  closeSearch(): void;
  openDocument(document: LibraryDocument): void;
  closeDocument(): void;
  openSection(sectionId: string): void;
  togglePdf(): void;
  openLaw(citation: string): void;
  goToLaw(place: LawPlace): void;
  backFromLaw(): void;
}

interface Choices {
  /** The library whose documents the list shows, also behind the graph. */
  library: CorpusLibrary;
  query: string;
  filter: JurisdictionFilter;
  /** The words of the search whose passages show; null for the list of documents. */
  searched: string | null;
  document: LibraryDocument | null;
  /** The section that the person opened; null for the first one. */
  sectionId: string | null;
  pdfOpen: boolean;
}

const FIRST_CHOICES: Choices = {
  library: "corpus",
  query: "",
  filter: "all",
  searched: null,
  document: null,
  sectionId: null,
  pdfOpen: false,
};

const CLOSED = { document: null, sectionId: null, pdfOpen: false };

/* The library behind a tab. The graph has none: it keeps the one of the tab before. */
function libraryOn(tab: LibraryTab, { library, filter }: Choices): CorpusLibrary {
  if (tab === "graph") return library;
  if (tab === "forms") return "corpus";
  return filter === "CA" ? "law:CA" : "law:federal";
}

/* What was open or searched in one library does not show in another. */
function choicesOn(tab: LibraryTab, chosen: Choices): Choices {
  const library = libraryOn(tab, chosen);
  if (library === chosen.library) return chosen;
  return { ...chosen, library, ...CLOSED, searched: null };
}

const PUBLISHER_OF: Record<Jurisdiction, string> = { federal: "IRS", CA: "FTB" };
const NOTHING: Readable<Loaded<never>> = new StateCell<Loaded<never>>(NOT_LOADED);

const NO_ROWS: LibraryRows = { forms: [], publications: [] };

/* What is typed filters the titles at once; a search looks at the text itself. */
function listed(documents: LibraryDocument[], { library, filter, query }: Choices) {
  if (library !== "corpus") return { rows: NO_ROWS, books: documents };
  const chosen = documents.filter(
    ({ publisher }) => filter === "all" || publisher === PUBLISHER_OF[filter],
  );
  return { rows: libraryRows(chosen, query), books: [] };
}

/* On the California tab a bare number is California's: "17041" is "CA 17041". */
function citationTyped(library: CorpusLibrary, typed: string): string {
  const isNumber = typed[0] >= "0" && typed[0] <= "9";
  return library === "law:CA" && isNumber ? `CA ${typed}` : typed;
}

/* The open document: each part of it is read under its own name. */
function openDocument({ library }: AppModel, choices: Readable<Choices>) {
  const named = derived(
    [choices],
    (chosen): DocumentOf | null =>
      chosen.document && { library: chosen.library, docId: chosen.document.docId },
  );
  const sections = following(named, (one) => (one ? library.sections(one) : NOTHING));
  const sectionId = derived(
    [choices, sections],
    (chosen, { value }) => chosen.sectionId ?? value?.[0]?.sectionId ?? null,
  );
  /* A document with no sections has its passages under none. Until that is known, none is read. */
  const section = derived([named, sections, sectionId], (one, { value, problem }, id) =>
    one && (value || problem) ? { ...one, sectionId: id } : null,
  );
  const blocks = following(section, (one) => (one ? library.blocks(one) : NOTHING));
  const pdfNamed = derived([named, choices], (one, { pdfOpen }) => (pdfOpen ? one : null));
  const pdf = following(pdfNamed, (one) => (one ? library.pdf(one) : NOTHING));
  return derived(
    [choices, sections, sectionId, blocks, pdf],
    ({ document }, found, openSectionId, passages, file): OpenDocument | null =>
      document && {
        document,
        sections: found.value ?? [],
        openSectionId,
        blocks: passages.problem ? [] : passages.value,
        pdf: file.value,
        problem: file.problem,
      },
  );
}

function searchOf({ library }: AppModel, choices: Readable<Choices>) {
  const asked = derived([choices], ({ library: of, searched, filter }) => {
    if (searched === null) return null;
    const jurisdictions = of === "corpus" && filter !== "all" ? [filter] : undefined;
    return { library: of, query: searched, jurisdictions };
  });
  return following(asked, (search) => (search ? library.search(search) : NOTHING));
}

const activeFilter = (tab: LibraryTab, filter: JurisdictionFilter): JurisdictionFilter =>
  tab === "law" && filter === "all" ? "federal" : filter;

export function libraryScreen(
  model: AppModel,
  nav: Navigation,
): ViewModel<LibraryScreenState, LibraryScreenActions> {
  const made = new StateCell(FIRST_CHOICES);
  const choices = derived([nav.libraryTab, made], choicesOn);
  const choose = (change: Partial<Choices>) => made.set({ ...choices.get(), ...change });
  const libraryOf = derived([choices], ({ library }) => library);
  const documents = following(libraryOf, (library) => model.library.documents(library));
  const list = derived([documents, choices], ({ value }, chosen) => listed(value ?? [], chosen));
  const sectionCounts = following(libraryOf, (library) =>
    library === "corpus" ? NOTHING : model.library.sectionCounts(library),
  );
  const chartOf = chartsOf(model);
  const coverage = model.library.statuteCoverage();
  const verifiedSections = derived([nav.libraryTab, choices, coverage], (tab, chosen, loaded) =>
    verifiedSectionsFor(loaded.value, activeFilter(tab, chosen.filter) === "CA" ? "CA" : "federal"),
  );

  const state = derived(
    [
      nav.libraryTab,
      choices,
      documents,
      openDocument(model, choices),
      searchOf(model, choices),
      lawPageState(model, nav),
      list,
      sectionCounts,
      verifiedSections,
    ],
    (tab, chosen, { problem }, open, found, law, shown, counted, verified): LibraryScreenState => ({
      ...shown,
      tab,
      law,
      open,
      query: chosen.query,
      filter: activeFilter(tab, chosen.filter),
      sectionCounts: counted.value,
      verifiedSections: verified,
      hits: found.value,
      searching: chosen.searched !== null && !found.value && !found.problem,
      problem: found.problem ?? problem,
      chartOf,
    }),
  );
  return { state, actions: libraryActions(nav, choices, choose) };
}

function libraryActions(
  nav: Navigation,
  choices: Readable<Choices>,
  choose: (change: Partial<Choices>) => void,
): LibraryScreenActions {
  return {
    openTab(tab) {
      /* Keeps the library of the tab that closes, so its document is there behind the graph. */
      choose({});
      nav.libraryTab.set(tab);
    },
    write: (query) => choose({ query, searched: null }),
    filterBy: (filter) => choose({ filter }),
    search() {
      const { library, query } = choices.get();
      const typed = query.trim();
      const cited = library === "corpus" ? null : lawPlaceOf(citationTyped(library, typed));
      if (cited) nav.goToLaw(cited);
      else choose({ searched: typed || null });
    },
    closeSearch: () => choose({ searched: null }),
    openDocument(document) {
      if (choices.get().library === "corpus") choose({ ...CLOSED, document });
      else nav.goToLaw({ kind: "contents", source: lawSourceOf(document) });
    },
    closeDocument: () => choose(CLOSED),
    openSection: (sectionId) => choose({ sectionId }),
    togglePdf: () => choose({ pdfOpen: !choices.get().pdfOpen }),
    openLaw: (citation) => nav.goToLaw({ kind: "section", citation }),
    goToLaw: nav.goToLaw,
    backFromLaw: nav.backFromLaw,
  };
}
