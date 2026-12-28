/* The Reference Library: its tabs, the search, the open document, and the law. */
import { lawPlaceOf, lawSourceOf, type LawPlace } from "../canonHost/lawReader";
import type { LibraryHit } from "../canonHost/librarySearch";
import type { AppModel } from "../core/state/appModel";
import type { DocumentOf } from "../core/state/library";
import { NOT_LOADED, type Loaded } from "../core/state/loaded";
import { derived, following, StateCell, type Readable } from "../core/state/readable";
import type {
  CorpusLibrary,
  Jurisdiction,
  LibraryBlock,
  LibraryDocument,
  LibrarySection,
} from "../kernel/types";
import { chartsOf, type ChartOf } from "./charts";
import { lawPageState, type LawReaderState } from "./lawPage";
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
  /** How many documents each library has. */
  counts: Record<CorpusLibrary, number>;
  /** The page of the law that is open, above everything else. */
  law: LawReaderState | null;
  open: OpenDocument | null;
  query: string;
  filter: JurisdictionFilter;
  /** The documents whose title has what is typed. */
  documents: LibraryDocument[];
  /** How many documents the tab has. */
  total: number;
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

/* What was open or searched in one library does not show in another. */
function choicesOn(tab: LibraryTab, chosen: Choices): Choices {
  if (tab === "graph" || tab === chosen.library) return chosen;
  return { ...chosen, library: tab, ...CLOSED, searched: null };
}

const PUBLISHER_OF: Record<Jurisdiction, string> = { federal: "IRS", CA: "FTB" };
const NOTHING: Readable<Loaded<never>> = new StateCell<Loaded<never>>(NOT_LOADED);

/* What is typed filters the titles at once; a search looks at the text itself. */
function listed(documents: LibraryDocument[], { library, filter, query }: Choices) {
  if (library !== "corpus") return documents;
  const typed = query.trim().toLowerCase();
  return documents.filter((document) => {
    const inJurisdiction = filter === "all" || document.publisher === PUBLISHER_OF[filter];
    return inJurisdiction && document.title.toLowerCase().includes(typed);
  });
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

export function libraryScreen(
  model: AppModel,
  nav: Navigation,
): ViewModel<LibraryScreenState, LibraryScreenActions> {
  const made = new StateCell(FIRST_CHOICES);
  const choices = derived([nav.libraryTab, made], choicesOn);
  const choose = (change: Partial<Choices>) => made.set({ ...choices.get(), ...change });
  const documents = following(
    derived([choices], ({ library }) => library),
    (library) => model.library.documents(library),
  );
  const chartOf = chartsOf(model);

  const state = derived(
    [
      nav.libraryTab,
      choices,
      documents,
      openDocument(model, choices),
      searchOf(model, choices),
      lawPageState(model, nav),
      model.appSettings.libraries,
    ],
    (tab, chosen, { value, problem }, open, found, law, status): LibraryScreenState => ({
      tab,
      counts: {
        corpus: status?.corpusDocCount ?? 0,
        "law:federal": status?.federalLawDocCount ?? 0,
        "law:CA": status?.caLawDocCount ?? 0,
      },
      law,
      open,
      query: chosen.query,
      filter: chosen.filter,
      documents: listed(value ?? [], chosen),
      total: value?.length ?? 0,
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
