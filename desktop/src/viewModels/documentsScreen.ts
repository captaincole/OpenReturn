/* Documents: the files on a person's shelf, the work on them, and the returns that can use them. */
import type { ShelfDocument, ShelfProfile } from "../core/documentShelf";
import { connectedModel, type AppModel, type Connection } from "../core/state/appModel";
import type { DocumentWorkState } from "../core/state/documentWork";
import { derived } from "../core/state/readable";
import {
  documentGroups,
  returnOffers,
  type DocumentGroup,
  type ReturnOffer,
} from "./documentGroups";
import type { ViewModel } from "./viewModel";

export interface WorkNow {
  words: string;
  steps: string[];
  /** When the model began to read; null when no model reads. */
  startedAt: number | null;
}

export interface DocumentsScreenState {
  groups: DocumentGroup[];
  offers: ReturnOffer[];
  work: WorkNow | null;
  notice: string | null;
  /** The files wait for a model to be connected. */
  needsModel: boolean;
  /** How many files the person can have analyzed now. */
  notAnalyzed: number;
  canAnalyze: boolean;
  /** The computer's own file dialog is there. */
  canPick: boolean;
}

export interface DocumentsScreenActions {
  pick(folder: boolean): void;
  add(files: File[] | Promise<File[]>): void;
  analyze(documentId: string): void;
  analyzeRest(): void;
  takeInto(filingId: string): void;
  remove(documentId: string): void;
  closeNotice(): void;
}

function workNow({ storing, analysis }: DocumentWorkState): WorkNow | null {
  if (storing) return { words: storing, steps: [], startedAt: null };
  return analysis;
}

/* What the screen shows, but for the dialog, which never changes. */
function shownState(
  groups: DocumentGroup[],
  offers: ReturnOffer[],
  notAnalyzed: ShelfDocument[],
  working: DocumentWorkState,
  { ready }: Connection,
): Omit<DocumentsScreenState, "canPick"> {
  const work = workNow(working);
  const canAnalyze = ready && work === null;
  return {
    groups,
    offers,
    work,
    notice: work ? null : working.notice,
    needsModel: !ready && groups.length > 0,
    notAnalyzed: canAnalyze ? notAnalyzed.length : 0,
    canAnalyze,
  };
}

const waitsForModel = ({ status }: ShelfDocument) => status === "new" || status === "failed";

export function documentsScreen(
  { shelves, documentWork, returnList, connection }: AppModel,
  profile: ShelfProfile,
): ViewModel<DocumentsScreenState, DocumentsScreenActions> {
  const shelf = shelves.of(profile);
  /* Apart from the work, whose words change often. */
  const groups = derived([shelf, shelves.factCounts], documentGroups);
  const offers = derived([returnList.all, shelf], (all, contents) =>
    returnOffers(
      all.filter((filing) => filing.demo === (profile === "demo")),
      contents,
    ),
  );
  const notAnalyzed = derived([shelf], ({ documents }) => documents.filter(waitsForModel));
  const state = derived(
    [groups, offers, notAnalyzed, documentWork.of(profile), connection],
    (...now) => ({ ...shownState(...now), canPick: documentWork.canPick }),
  );

  const documentsNamed = (id: string) => shelf.get().documents.filter((one) => one.id === id);

  function analyze(documents: ShelfDocument[]) {
    const model = connectedModel(connection);
    if (model) void documentWork.analyze(profile, documents, model);
  }

  return {
    state,
    actions: {
      pick: (folder) => void documentWork.pick(profile, folder, connectedModel(connection)),
      add: (files) => void documentWork.add(profile, { files }, connectedModel(connection)),
      analyze: (documentId) => analyze(documentsNamed(documentId)),
      analyzeRest: () => analyze(notAnalyzed.get()),
      takeInto(filingId) {
        const offer = offers.get().find(({ filing }) => filing.id === filingId);
        if (offer) void documentWork.takeIntoReturn(profile, offer.filing, offer.toUse);
      },
      remove(documentId) {
        for (const document of documentsNamed(documentId))
          void documentWork.remove(profile, document);
      },
      closeNotice: () => documentWork.closeNotice(profile),
    },
  };
}
