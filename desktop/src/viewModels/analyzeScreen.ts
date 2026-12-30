/* Analyze a Return: the filed returns that were added, and the open one with its questions. */
import type { ShelfDocument, ShelfProfile } from "../core/documentShelf";
import { filedReturnIn } from "../core/filedReturn";
import { lastYearPicture, type TaxPictureData } from "../core/lastYearPicture";
import { modelErrorText } from "../core/modelErrorText";
import { PUBLISHED_RETURNS, type PublishedReturn } from "../core/publishedReturns";
import { studyStateOf, type StudyMessage, type StudyState } from "../core/returnStudy";
import { connectedModel, type AppModel } from "../core/state/appModel";
import { derived, following, StateCell, type Readable } from "../core/state/readable";
import type { ShelfState } from "../core/state/shelfStates";
import type { StudyConversation, StudyWork } from "../core/state/studies";
import type { ViewModel } from "./viewModel";

export interface StudiedReturn {
  id: string;
  title: string;
  filename: string;
  sizeBytes: number;
  result: "ready" | "waiting" | "reading" | "problem";
}

export interface OpenStudy extends StudiedReturn {
  problem: string | null;
  picture: TaxPictureData | null;
  /** The file was read, so Cade can answer questions about it. */
  canAsk: boolean;
  messages: StudyMessage[];
  answering: string | null;
  chatProblem: string | null;
  canRead: boolean;
  /** False while Cade reads the file or answers: the return then stays where it is. */
  canTakeAway: boolean;
}

export interface AnalyzeScreenState {
  open: OpenStudy | null;
  returns: StudiedReturn[];
  /** The returns of public figures that a person can start with. */
  published: readonly PublishedReturn[];
  /** The work that goes on now, in words. */
  working: string | null;
  notice: string | null;
  modelReady: boolean;
  /** The computer's own file dialog is there. */
  canPick: boolean;
}

export interface AnalyzeScreenActions {
  pick(): void;
  add(file: File): void;
  addPublished(published: PublishedReturn): void;
  open(documentId: string): void;
  close(): void;
  readAgain(): void;
  markOwn(): void;
  remove(): void;
  ask(question: string): void;
}

/* The person opened a return, or added a file: its return opens when it is on the shelf. */
type Choice = { documentId: string } | { ticket: string } | null;

interface Study {
  document: ShelfDocument;
  state: StudyState;
}

const NO_CONVERSATION = new StateCell<StudyConversation>({
  messages: [],
  answering: null,
  problem: null,
});

const studiesOn = ({ documents, readings }: ShelfState): Study[] =>
  documents.map((document) => ({
    document,
    state: studyStateOf(
      document,
      readings.filter((reading) => reading.documentId === document.id),
    ),
  }));

const pictureOf = (study: Study | null): TaxPictureData | null =>
  study?.state.kind === "ready"
    ? lastYearPicture(filedReturnIn(study.state.reading.input)?.facts ?? [], "other")
    : null;

const studiedReturn = ({ document, state }: Study, { reading }: StudyWork): StudiedReturn => ({
  id: document.id,
  title: state.kind === "ready" ? state.title : document.filename,
  filename: document.filename,
  sizeBytes: document.sizeBytes,
  result: reading[document.id] ? "reading" : state.kind,
});

/* The file that is copied now, or else the first one that is read. */
const workingWords = ({ adding, reading }: StudyWork): string | null =>
  adding ?? Object.values(reading)[0] ?? null;

function openStudy(
  study: Study,
  picture: TaxPictureData | null,
  { messages, answering, problem }: StudyConversation,
  work: StudyWork,
  modelReady: boolean,
): OpenStudy {
  const { document, state } = study;
  const answers = answering !== null;
  return {
    ...studiedReturn(study, work),
    problem: state.kind === "problem" ? modelErrorText(state.problem) : null,
    picture,
    canAsk: state.kind === "ready",
    messages,
    answering,
    chatProblem: problem,
    canRead: modelReady && workingWords(work) === null && !answers,
    canTakeAway: !work.reading[document.id] && !answers,
  };
}

/* The return that the person chose, and what the screen shows with it. */
function shownWith({ shelves, studies, connection }: AppModel, choice: Readable<Choice>) {
  const all = derived([shelves.of("study")], studiesOn);
  const openId = derived([choice, studies.work], (chosen, { added }) => {
    if (!chosen) return null;
    return "ticket" in chosen ? (added[chosen.ticket] ?? null) : chosen.documentId;
  });
  const open = derived(
    [all, openId],
    (shown, id) => shown.find(({ document }) => document.id === id) ?? null,
  );
  const picture = derived([open], pictureOf);
  const conversation = following(openId, (id) => (id ? studies.conversation(id) : NO_CONVERSATION));

  const state = derived(
    [all, open, picture, conversation, studies.work, connection],
    (shown, study, drawn, said, work, { ready }): AnalyzeScreenState => ({
      open: study && openStudy(study, drawn, said, work, ready),
      returns: shown.map((one) => studiedReturn(one, work)),
      published: PUBLISHED_RETURNS,
      working: workingWords(work),
      notice: work.notice,
      modelReady: ready,
      canPick: studies.canPick,
    }),
  );
  return { open, state };
}

export function analyzeScreen(
  model: AppModel,
  ownProfile: ShelfProfile,
): ViewModel<AnalyzeScreenState, AnalyzeScreenActions> {
  const { studies, connection } = model;
  const choice = new StateCell<Choice>(null);
  const { open, state } = shownWith(model, choice);

  /* The return leaves the screen at once, and then the shelf. */
  function takeAway(away: (document: ShelfDocument) => Promise<void>) {
    const study = open.get();
    if (!study || !state.get().open?.canTakeAway) return;
    choice.set(null);
    void away(study.document);
  }

  return {
    state,
    actions: {
      pick: () => choice.set({ ticket: studies.pick(connectedModel(connection)) }),
      add: (file) => choice.set({ ticket: studies.add(file, connectedModel(connection)) }),
      addPublished: (published) =>
        choice.set({ ticket: studies.addPublished(published, connectedModel(connection)) }),
      open: (documentId) => choice.set({ documentId }),
      close: () => choice.set(null),
      readAgain() {
        const study = open.get();
        const cadeModel = connectedModel(connection);
        if (study && cadeModel) void studies.read(study.document, cadeModel);
      },
      markOwn: () => takeAway((document) => studies.markOwn(document, ownProfile)),
      remove: () => takeAway((document) => studies.remove(document)),
      ask(question) {
        const study = open.get();
        const cadeModel = connectedModel(connection);
        if (study?.state.kind === "ready" && cadeModel)
          void studies.ask(study.document.id, study.state, question, cadeModel);
      },
    },
  };
}
