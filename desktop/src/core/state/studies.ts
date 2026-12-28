/*
 * The returns of "Analyze a Return": each is added, read by the model, and asked about. What is
 * read or answered is stored under its own return, whatever is on the screen.
 */
import type { DesktopKernel } from "../../kernel/types";
import { analyzeAsFiledReturn } from "../documentAnalysis";
import type { DocumentShelf, ShelfDocument, ShelfProfile } from "../documentShelf";
import type { ModelConfig } from "../llm";
import { modelErrorText } from "../modelErrorText";
import { publishedReturnFile, type PublishedReturn } from "../publishedReturns";
import { askAboutReturn, StudyChat, type StudyMessage, type StudyState } from "../returnStudy";
import { StateCell, type Readable } from "./readable";
import type { ShelfStates } from "./shelfStates";

export interface StudyWork {
  /** The file that is being copied, in words. */
  adding: string | null;
  /** The step of each reading that runs, by document. */
  reading: Readonly<Record<string, string>>;
  /** The document that came of each add, by the ticket that the add gave. */
  added: Readonly<Record<string, string>>;
  /** Why the last work failed. */
  notice: string | null;
}

export interface StudyConversation {
  messages: StudyMessage[];
  /** The answer that Cade writes now; empty before his first word, null when he writes none. */
  answering: string | null;
  problem: string | null;
}

const NOTHING_SAID: StudyConversation = { messages: [], answering: null, problem: null };

type ReadyStudy = Extract<StudyState, { kind: "ready" }>;

const without = <T>(record: Readonly<Record<string, T>>, id: string) =>
  Object.fromEntries(Object.entries(record).filter(([key]) => key !== id)) as Record<string, T>;

export class Studies {
  private readonly workCell = new StateCell<StudyWork>({
    adding: null,
    reading: {},
    added: {},
    notice: null,
  });
  readonly work: Readable<StudyWork> = this.workCell;
  private readonly conversations = new Map<string, StateCell<StudyConversation>>();
  private readonly chat: StudyChat;

  constructor(
    private readonly kernel: DesktopKernel,
    private readonly shelf: DocumentShelf,
    private readonly shelves: ShelfStates,
  ) {
    this.chat = new StudyChat(kernel);
  }

  /** False when this window has no file dialog of its own. */
  get canPick(): boolean {
    return this.kernel.blobs.pickFiles !== undefined;
  }

  conversation(documentId: string): Readable<StudyConversation> {
    return this.conversationOf(documentId);
  }

  /**
   * Adds a file and reads it. Gives a ticket at once: `work.added` names the document of the
   * ticket when the file is on the shelf, so a screen can open it.
   */
  add(file: File, model: ModelConfig | null): string {
    const ticket = crypto.randomUUID();
    void this.addAndRead(ticket, async () => file, model);
    return ticket;
  }

  /** The same for a file that the person chooses in the computer's own dialog. */
  pick(model: ModelConfig | null): string {
    const ticket = crypto.randomUUID();
    const choose = async () => {
      const picked = await this.kernel.blobs.pickFiles?.({ folder: false, extensions: ["pdf"] });
      const first = picked?.files[0];
      return first ? new File([first.bytes as BlobPart], first.name) : null;
    };
    void this.addAndRead(ticket, choose, model);
    return ticket;
  }

  /** The same for a return that a public figure published. The second time opens the first one. */
  addPublished(published: PublishedReturn, model: ModelConfig | null): string {
    const ticket = crypto.randomUUID();
    void this.addAndRead(ticket, () => publishedReturnFile(published), model);
    return ticket;
  }

  /** Reads the file with the model, again or for the first time. */
  async read(document: ShelfDocument, model: ModelConfig): Promise<void> {
    if (this.isBusy(document.id)) return;
    const show = (step: string) =>
      this.workCell.update((work) => ({
        ...work,
        reading: { ...work.reading, [document.id]: `Reading ${document.filename}: ${step}` },
      }));
    show("Opening the file");
    try {
      const { kernel, shelf } = this;
      await analyzeAsFiledReturn({ kernel, shelf, model, document, onStage: show });
      await this.shelves.refresh("study");
    } catch (err) {
      this.change({ notice: `${document.filename} was not read: ${modelErrorText(err)}` });
    } finally {
      this.workCell.update((work) => ({ ...work, reading: without(work.reading, document.id) }));
    }
  }

  /** Asks Cade about a return that was read. He answers one question of a return at a time. */
  async ask(
    documentId: string,
    study: ReadyStudy,
    question: string,
    model: ModelConfig,
  ): Promise<void> {
    if (this.isBusy(documentId)) return;
    const cell = this.conversationOf(documentId);
    const change = (next: Partial<StudyConversation>) =>
      cell.update((state) => ({ ...state, ...next }));
    change({ answering: "", problem: null });
    try {
      await this.chat.add(documentId, "user", question);
      const messages = await this.chat.list(documentId);
      change({ messages });
      const answer = await askAboutReturn({
        kernel: this.kernel,
        model,
        reading: study.reading,
        taxYear: study.taxYear,
        messages,
        onText: (answering) => change({ answering }),
      });
      const answered = await this.chat.add(documentId, "assistant", answer);
      change({ messages: [...messages, answered] });
    } catch (err) {
      change({ problem: modelErrorText(err) });
    } finally {
      change({ answering: null });
    }
  }

  /** Moves the return to the person's own documents. The questions about it go. */
  markOwn(document: ShelfDocument, profile: ShelfProfile): Promise<void> {
    return this.takeAway(document, () => this.shelf.setProfile(document.id, profile));
  }

  /** Removes the file, its reading and the questions about it. */
  remove(document: ShelfDocument): Promise<void> {
    return this.takeAway(document, () => this.shelf.remove(document));
  }

  /* A reading or an answer that ends later would be stored for a return that is gone. */
  private async takeAway(document: ShelfDocument, away: () => Promise<void>): Promise<void> {
    if (this.isBusy(document.id)) return;
    try {
      await this.chat.clear(document.id);
      this.conversationOf(document.id).set(NOTHING_SAID);
      await away();
    } catch (err) {
      this.change({ notice: `${document.filename} was not changed: ${modelErrorText(err)}` });
    }
  }

  private isBusy(documentId: string): boolean {
    const reads = this.workCell.get().reading[documentId] !== undefined;
    return reads || this.conversationOf(documentId).get().answering !== null;
  }

  private async addAndRead(
    ticket: string,
    choose: () => Promise<File | null>,
    model: ModelConfig | null,
  ): Promise<void> {
    this.change({ notice: null });
    try {
      const file = await choose();
      if (!file) return;
      this.change({ adding: `Adding ${file.name}` });
      const bytes = new Uint8Array(await file.arrayBuffer());
      const result = await this.shelf.addFile({ profile: "study", filename: file.name, bytes });
      const { document, duplicate } = result;
      await this.shelves.refresh("study");
      this.workCell.update((work) => ({
        ...work,
        adding: null,
        added: { ...work.added, [ticket]: document.id },
      }));
      if (model && !duplicate) await this.read(document, model);
    } catch (err) {
      this.change({ adding: null, notice: `The return was not added: ${modelErrorText(err)}` });
    }
  }

  private conversationOf(documentId: string): StateCell<StudyConversation> {
    const known = this.conversations.get(documentId);
    if (known) return known;
    const cell: StateCell<StudyConversation> = new StateCell(
      NOTHING_SAID,
      () => void this.load(documentId, cell),
    );
    this.conversations.set(documentId, cell);
    return cell;
  }

  /* The messages of a question that runs are newer than this reading of them. */
  private async load(documentId: string, cell: StateCell<StudyConversation>): Promise<void> {
    if (cell.get().answering !== null) return;
    try {
      const messages = await this.chat.list(documentId);
      if (cell.get().answering === null) cell.update((state) => ({ ...state, messages }));
    } catch (err) {
      console.error("[study] the questions could not be read:", err);
    }
  }

  private change(change: Partial<StudyWork>): void {
    this.workCell.update((work) => ({ ...work, ...change }));
  }
}
