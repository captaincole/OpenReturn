/*
 * The conversations with Cade, by return: their messages, Cade's plan, and the turn that runs
 * now. A turn belongs to its conversation, not to the screen where it began, so it goes on
 * while the person is elsewhere and its words are there when they come back.
 */
import { requireDocumentReader } from "../../../../cade/src/documents/apart";
import { workSignal } from "../../../../cade/src/returnWork";
import type { DesktopKernel } from "../../kernel/types";
import { runAgentTurn } from "../agent";
import { cadeAgent, type Conversation } from "../cade";
import type { FilingRecord, FilingStore, RequestedActionRecord } from "../filingStore";
import type { ModelConfig } from "../llm";
import { ThreadMemoryStore, type PlanItem } from "../memory";
import { modelErrorText } from "../modelErrorText";
import { isReadHere, valueShower } from "../readHere";
import { displayedMessages, withEvent, type DisplayMsg } from "./conversationMessages";
import { StateCell, type Readable } from "./readable";

export interface ConversationState {
  messages: DisplayMsg[];
  plan: PlanItem[];
  /** Cade works on an answer. */
  busy: boolean;
  /** Why the last turn failed. */
  problem: string | null;
  /** What a person reads for the tokens in the messages and the plan, which both keep. */
  show: (text: string) => string;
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

const NOTHING_SAID: ConversationState = {
  messages: [],
  plan: [],
  busy: false,
  problem: null,
  show: (text) => text,
};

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
  /** The latest reading of its values: an earlier one that ends late says nothing. */
  valuesRead: number;
}

export class Conversations {
  private readonly threads = new Map<string, Thread>();
  private readonly memory: ThreadMemoryStore;

  constructor(
    private readonly kernel: DesktopKernel,
    private readonly store: FilingStore,
  ) {
    this.memory = new ThreadMemoryStore(kernel.db);
  }

  of(filing: FilingRecord, conversation: Conversation): Readable<ConversationState> {
    return this.threadOf(filing, conversation).cell;
  }

  /**
   * With local reading on, a file needs a reader that this window may not have. Then the
   * conversation says why, and the message and its upload card stay as they are.
   */
  takesFiles(filing: FilingRecord, conversation: Conversation): boolean {
    if (!isReadHere()) return true;
    try {
      requireDocumentReader();
      return true;
    } catch (err) {
      const { cell } = this.threadOf(filing, conversation);
      cell.update((state) => ({ ...state, problem: `Error: ${modelErrorText(err)}` }));
      return false;
    }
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
      cell.update((state) => ({ ...state, problem: `Error: ${modelErrorText(err)}` }));
    } finally {
      /* A deleted return keeps nothing, also not the error that its turn ended with. */
      if (workSignal(filing.id).aborted) cell.set(NOTHING_SAID);
      else cell.update((state) => ({ ...state, busy: false }));
      void this.readValues(thread);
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
    const thread: Thread = { id, filing, conversation, cell, valuesRead: 0 };
    this.threads.set(id, thread);
    return thread;
  }

  /* A tool of the turn can add values, so they are read again as the messages come. */
  private async readValues(thread: Thread): Promise<void> {
    const { filing, cell } = thread;
    const reading = (thread.valuesRead += 1);
    try {
      const show = await valueShower({ userId: filing.ownerId, filingId: filing.id });
      if (reading === thread.valuesRead && !workSignal(filing.id).aborted)
        cell.update((state) => ({ ...state, show }));
    } catch (err) {
      console.error("[conversation] its values could not be read:", err);
    }
  }

  /* The messages of a turn that runs are newer than what is stored of them. */
  private async load(thread: Thread): Promise<void> {
    const { id, filing, conversation, cell } = thread;
    void this.readValues(thread);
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

    const { instructions, registry } = cadeAgent(conversation, this.memory, threadId);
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
      onEvent: (event) => {
        cell.update((state) => ({ ...state, messages: withEvent(state.messages, event, replyId) }));
        if (event.type === "tool-start") void this.readValues(thread);
      },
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
