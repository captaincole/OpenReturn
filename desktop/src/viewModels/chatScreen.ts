/* A conversation with Cade: Talk to Cade, or Deductions with the comparison above it. */
import type { Conversation } from "../core/cade";
import { saveDocumentAs } from "../core/documentExport";
import type { FilingRecord, RequestedActionRecord } from "../core/filingStore";
import { lifeAnswersMessage } from "../core/lifeAnswers";
import type { AppModel } from "../core/state/appModel";
import type { DisplayMsg } from "../core/state/conversationMessages";
import type { AttachedFile, ConversationState } from "../core/state/conversations";
import { derived, StateCell } from "../core/state/readable";
import type { ReturnState } from "../core/state/returnStates";
import type { EngineEvaluationSummary } from "../engine/engineClient";
import type { ViewModel } from "./viewModel";

export interface ChatScreenState {
  messages: DisplayMsg[];
  /** What a person reads for the tokens in the messages. */
  show: (text: string) => string;
  /** Cade works on an answer. */
  busy: boolean;
  /** A model is connected. */
  modelReady: boolean;
  /** The comparison; null in the return's conversation, and until the engine computed it. */
  deductions: EngineEvaluationSummary["deductions"] | null;
  /** The answers to tap fit the question that Cade asked last. */
  canTapAnswer: boolean;
  /** The documents that Cade waits for in this conversation. */
  uploadCards: RequestedActionRecord[];
  /** The message that the person is writing, and the file that goes with it. */
  input: string;
  pendingFile: File | null;
}

type LifeQuestions = readonly { id: string; ask: string }[];

export interface ChatScreenActions {
  write(input: string): void;
  attach(file: File | null): void;
  /** Sends what the person wrote. */
  submit(): void;
  /** Sends these words, and leaves what the person is writing. */
  say(text: string): void;
  answerLifeQuestions(questions: LifeQuestions, answers: ReadonlyMap<string, boolean>): void;
  upload(card: RequestedActionRecord, file: File): void;
  skip(card: RequestedActionRecord): void;
  saveDocument(documentId: string): void;
}

interface Draft {
  input: string;
  pendingFile: File | null;
}

const EMPTY_DRAFT: Draft = { input: "", pendingFile: null };

const waitsForFile = ({ status }: RequestedActionRecord) =>
  status === "open" || status === "processing";

/* A turn that failed ends the conversation with the reason. */
const withProblem = (messages: DisplayMsg[], problem: string | null): DisplayMsg[] =>
  problem ? [...messages, { id: "problem", role: "assistant", content: problem }] : messages;

function shownState(
  conversation: Conversation,
  said: ConversationState,
  { summary, requestedActions }: ReturnState,
  modelReady: boolean,
  draft: Draft,
): ChatScreenState {
  return {
    ...draft,
    messages: withProblem(said.messages, said.problem),
    show: said.show,
    busy: said.busy,
    modelReady,
    deductions: conversation === "deductions" ? (summary?.deductions ?? null) : null,
    canTapAnswer: modelReady && !said.busy && said.messages.length > 0,
    uploadCards: requestedActions.filter(
      (action) => action.conversation === conversation && waitsForFile(action),
    ),
  };
}

export function chatScreen(
  { kernel, store, returns, conversations, connection }: AppModel,
  filing: FilingRecord,
  conversation: Conversation,
): ViewModel<ChatScreenState, ChatScreenActions> {
  const draft = new StateCell(EMPTY_DRAFT);
  const thread = conversations.of(filing, conversation);
  const state = derived(
    [thread, returns.of(filing), connection, draft],
    (said, saved, { ready }, written) => shownState(conversation, said, saved, ready, written),
  );

  function send(text: string, attached?: AttachedFile): boolean {
    const { cadeModel } = connection.get();
    if (!cadeModel || thread.get().busy || (!text && !attached)) return false;
    if (attached && !conversations.takesFiles(filing, conversation)) return false;
    void conversations.send(filing, conversation, { text, attached, model: cadeModel });
    return true;
  }

  return {
    state,
    actions: {
      write: (input) => draft.update((written) => ({ ...written, input })),
      attach: (pendingFile) => draft.update((written) => ({ ...written, pendingFile })),
      submit() {
        const { input, pendingFile } = draft.get();
        if (send(input.trim(), pendingFile ? { file: pendingFile } : undefined))
          draft.set(EMPTY_DRAFT);
      },
      say: (text) => void send(text.trim()),
      answerLifeQuestions: (questions, answers) =>
        void send(lifeAnswersMessage(questions, answers)),
      upload: (action, file) =>
        void send(`Uploaded ${action.documentType ?? action.title} — ${file.name}`, {
          file,
          action,
        }),
      skip: (action) => void store.setRequestedActionStatus(action.id, "skipped"),
      saveDocument: (documentId) => void saveDocumentAs(kernel, documentId),
    },
  };
}
