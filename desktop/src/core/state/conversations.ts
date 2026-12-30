/*
 * The conversations with Cade, by return: their messages, Cade's plan, and the turn that runs
 * now. A turn belongs to its conversation, not to the screen where it began, so it goes on
 * while the person is elsewhere and its words are there when they come back.
 */
import { workSignal } from "../../../../cade/src/returnWork";
import type { DesktopKernel } from "../../kernel/types";
import { runAgentTurn } from "../agent";
import { cadeAgent, type Conversation } from "../cade";
import type { DocumentShelf } from "../documentShelf";
import { documentTools } from "../documentTools";
import type { FilingRecord, FilingStore, RequestedActionRecord } from "../filingStore";
import type { ModelConfig } from "../llm";
import { ThreadMemoryStore, type PlanItem } from "../memory";
import { modelErrorText } from "../modelErrorText";
import { displayedMessages, withEvent, type DisplayMsg } from "./conversationMessages";
import { StateCell, type Readable } from "./readable";

export interface ConversationState {
  messages: DisplayMsg[];
  plan: PlanItem[];
  /** Cade works on an answer. */
  busy: boolean;
  /** Why the last turn failed. */
  problem: string | null;
}

export interface AttachedFile {
  file: File;
  /** The upload card the file came through; none when it came through the composer. */
  action?: RequestedActionRecord;
}

export interface MessageToCade {
  text: string;
  attached?: AttachedFile;
  model: ModelConfig;
}

const NOTHING_SAID: ConversationState = { messages: [], plan: [], busy: false, problem: null };

/* What Cade gets, and what the conversation shows. */
function wordsOf(text: string, filename: string | undefined) {
  const userText = text || `I uploaded ${filename ?? "a document"} — please review and record it.`;
  return { userText, shownText: filename ? `[Attached ${filename}]\n${userText}` : userText };
}

interface Thread {
  id: string;
  filing: FilingRecord;
  conversation: Conversation;
  cell: StateCell<ConversationState>;
}

export class Conversations {
  private readonly threads = new Map<string, Thread>();
  private readonly memory: ThreadMemoryStore;

  constructor(
    private readonly kernel: DesktopKernel,
    private readonly store: FilingStore,
    private readonly shelf: DocumentShelf,
  ) {
    this.memory = new ThreadMemoryStore(kernel.db);
  }

  of(filing: FilingRecord, conversation: Conversation): Readable<ConversationState> {
    return this.threadOf(filing, conversation).cell;
  }

  /** Runs one turn. A conversation has one turn at a time: a message during it is not sent. */
  async send(
    filing: FilingRecord,
    conversation: Conversation,
    message: MessageToCade,
  ): Promise<void> {
    const thread = this.threadOf(filing, conversation);
    const { cell } = thread;
    if (cell.get().busy) return;
    cell.update((state) => ({ ...state, busy: true, problem: null }));
    try {
      await this.runTurn(thread, message);
    } catch (err) {
      /* The chat says what to do; the server's own words are for the page's console. */
      console.error("[chat] the turn failed:", err);
      cell.update((state) => ({ ...state, problem: `Error: ${modelErrorText(err)}` }));
    } finally {
      /* A deleted return keeps nothing, also not the error that its turn ended with. */
      if (workSignal(filing.id).aborted) cell.set(NOTHING_SAID);
      else cell.update((state) => ({ ...state, busy: false }));
    }
  }

  /** Drops the conversations of a deleted return. */
  forget(filingId: string): void {
    for (const { filing, cell } of this.threads.values())
      if (filing.id === filingId) cell.set(NOTHING_SAID);
  }

  private threadOf(filing: FilingRecord, conversation: Conversation): Thread {
    const id = `${filing.id}::${conversation}`;
    const known = this.threads.get(id);
    if (known) return known;
    const cell = new StateCell(NOTHING_SAID, () => void this.load(thread));
    const thread: Thread = { id, filing, conversation, cell };
    this.threads.set(id, thread);
    return thread;
  }

  /* The messages of a turn that runs are newer than what is stored of them. */
  private async load({ id, filing, conversation, cell }: Thread): Promise<void> {
    if (cell.get().busy) return;
    try {
      await this.memory.ensureTables();
      await this.memory.ensureThread(id, filing.id, conversation);
      const [rows, { plan }] = await Promise.all([
        this.memory.listMessages(id),
        this.memory.getWorkingMemory(id),
      ]);
      if (!cell.get().busy)
        cell.update((state) => ({ ...state, messages: displayedMessages(rows), plan }));
    } catch (err) {
      console.error("[conversation] could not be read:", err);
    }
  }

  private async runTurn(thread: Thread, { text, attached, model }: MessageToCade): Promise<void> {
    const { id: threadId, filing, conversation, cell } = thread;
    const attachment = attached && (await this.keepFile(filing.id, attached));
    const { userText, shownText } = wordsOf(text, attachment?.filename);
    const replyId = `stream-${crypto.randomUUID()}`;
    const said: DisplayMsg = { id: `u-${replyId}`, role: "user", content: shownText };
    const reply: DisplayMsg = { id: replyId, role: "assistant", content: "" };
    cell.update((state) => ({ ...state, messages: [...state.messages, said, reply] }));

    const documents = documentTools(this.store, this.shelf);
    const { instructions, registry } = cadeAgent(conversation, this.memory, threadId, documents);
    await runAgentTurn({
      kernel: this.kernel,
      memory: this.memory,
      registry,
      model,
      systemPrompt: instructions,
      threadId,
      conversation,
      ctx: { filingId: filing.id, taxYear: filing.taxYear, userId: filing.ownerId },
      userText,
      attachment,
      onEvent: (event) =>
        cell.update((state) => ({ ...state, messages: withEvent(state.messages, event, replyId) })),
    });
    const { plan } = await this.memory.getWorkingMemory(threadId);
    cell.update((state) => ({ ...state, plan }));
  }

  private async keepFile(filingId: string, { file, action }: AttachedFile) {
    const saved = await this.store.saveUserDocument({
      filingId,
      category: "uploads",
      filename: file.name,
      mimeType: file.type || "application/pdf",
      bytes: new Uint8Array(await file.arrayBuffer()),
    });
    if (action) await this.store.markActionProcessing(action.id, saved.id);
    return { documentId: saved.id, filename: saved.filename };
  }
}
