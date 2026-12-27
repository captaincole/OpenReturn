/*
 * The work on a person's documents: files are copied, analyzed by the model, and their readings
 * recorded in a return. It belongs to the shelf, so it goes on while the person is elsewhere.
 */
import type { DesktopKernel } from "../../kernel/types";
import { analyzeDocument, recordReadingsInFiling } from "../documentAnalysis";
import {
  isReadableFile,
  READABLE_EXTENSIONS,
  readingTitle,
  type DocumentShelf,
  type ShelfDocument,
  type ShelfProfile,
  type ShelfReading,
} from "../documentShelf";
import type { FilingRecord, FilingStore } from "../filingStore";
import type { ModelConfig } from "../llm";
import { modelErrorText } from "../modelErrorText";
import { StateCell, type Readable } from "./readable";
import type { ShelfStates } from "./shelfStates";

export interface Analysis {
  words: string;
  steps: string[];
  startedAt: number;
}

export interface DocumentWorkState {
  /** The files or the readings that are being stored now, in words. */
  storing: string | null;
  /** The document that the model reads now. */
  analysis: Analysis | null;
  /** How the last work ended. */
  notice: string | null;
}

const IDLE: DocumentWorkState = { storing: null, analysis: null, notice: null };

/** `files` can still be on its way: a dropped folder takes time to walk, and can fail. */
export interface ChosenFiles {
  files: File[] | Promise<File[]>;
  /** Files that the computer's own dialog left out. */
  skipped?: number;
}

interface Work {
  cell: StateCell<DocumentWorkState>;
  /** Files and readings are stored one after the other. */
  stored: Promise<void>;
  /** The documents that wait for the model. */
  waiting: Array<{ document: ShelfDocument; model: ModelConfig }>;
}

const wordsOf = (err: unknown) => (err instanceof Error ? err.message : String(err));

function addedText(added: number, duplicates: number, skipped: number): string {
  const parts = [`${added} added`];
  if (duplicates > 0) parts.push(`${duplicates} already here`);
  if (skipped > 0) parts.push(`${skipped} skipped (not a PDF or a picture)`);
  return parts.join(" · ");
}

export class DocumentWork {
  private readonly works = new Map<ShelfProfile, Work>();

  constructor(
    private readonly kernel: DesktopKernel,
    private readonly store: FilingStore,
    private readonly shelf: DocumentShelf,
    private readonly shelves: ShelfStates,
  ) {}

  of(profile: ShelfProfile): Readable<DocumentWorkState> {
    return this.workOf(profile).cell;
  }

  /** False when this window has no file dialog of its own. */
  get canPick(): boolean {
    return this.kernel.blobs.pickFiles !== undefined;
  }

  /** Asks for files or a folder in the computer's own dialog, and adds what was chosen. */
  async pick(profile: ShelfProfile, folder: boolean, model: ModelConfig | null): Promise<void> {
    try {
      const picked = await this.kernel.blobs.pickFiles?.({
        folder,
        extensions: READABLE_EXTENSIONS,
      });
      if (!picked) return;
      const files = picked.files.map((file) => new File([file.bytes as BlobPart], file.name));
      await this.add(profile, { files, skipped: picked.skipped }, model);
    } catch (err) {
      this.change(profile, { notice: `The files were not added: ${wordsOf(err)}` });
    }
  }

  /** Copies the files to the shelf. With a model, the new ones are then analyzed. */
  async add(profile: ShelfProfile, chosen: ChosenFiles, model: ModelConfig | null): Promise<void> {
    const added: ShelfDocument[] = [];
    await this.storeInTurn(profile, async () => {
      try {
        await this.copyFiles(profile, chosen, added);
      } catch (err) {
        this.change(profile, { notice: `The files were not added: ${wordsOf(err)}` });
      }
    });
    /* Also after a fault: the files before it are on the shelf. */
    if (model) await this.analyze(profile, added, model);
  }

  /** Puts the documents in line for the model, which reads one at a time. */
  async analyze(
    profile: ShelfProfile,
    documents: ShelfDocument[],
    model: ModelConfig,
  ): Promise<void> {
    const work = this.workOf(profile);
    const inLine = new Set(work.waiting.map(({ document }) => document.id));
    const next = documents.filter(({ id }) => !inLine.has(id));
    work.waiting.push(...next.map((document) => ({ document, model })));
    if (work.cell.get().analysis) return;
    try {
      await this.analyzeAllInLine(profile);
    } catch (err) {
      work.waiting = [];
      this.change(profile, { notice: `The analysis stopped: ${modelErrorText(err)}` });
    } finally {
      this.change(profile, { analysis: null });
    }
  }

  /** Records readings in a return, and says what was added and what was not. */
  takeIntoReturn(
    profile: ShelfProfile,
    filing: FilingRecord,
    readings: ShelfReading[],
  ): Promise<void> {
    return this.storeInTurn(profile, async () => {
      this.change(profile, { storing: `Adding ${readings.length} readings to ${filing.title}…` });
      const notice = await this.record(profile, filing, readings).catch(
        (err: unknown) => `The readings were not all added: ${modelErrorText(err)}`,
      );
      this.change(profile, { notice });
    });
  }

  /** Removes a document, its readings, and the facts that they recorded in a return. */
  async remove(profile: ShelfProfile, document: ShelfDocument): Promise<void> {
    const work = this.workOf(profile);
    work.waiting = work.waiting.filter((next) => next.document.id !== document.id);
    try {
      await this.shelf.remove(document);
    } catch (err) {
      this.change(profile, { notice: `${document.filename} was not removed: ${wordsOf(err)}` });
    }
  }

  closeNotice(profile: ShelfProfile): void {
    this.change(profile, { notice: null });
  }

  private storeInTurn(profile: ShelfProfile, job: () => Promise<void>): Promise<void> {
    const work = this.workOf(profile);
    work.stored = work.stored.then(job).finally(() => this.change(profile, { storing: null }));
    return work.stored;
  }

  private async copyFiles(
    profile: ShelfProfile,
    chosen: ChosenFiles,
    added: ShelfDocument[],
  ): Promise<void> {
    const files = await chosen.files;
    const readable = files.filter((file) => isReadableFile(file.name));
    let duplicates = 0;
    for (const [index, file] of readable.entries()) {
      this.change(profile, { storing: `Adding ${index + 1} of ${readable.length}: ${file.name}` });
      const bytes = new Uint8Array(await file.arrayBuffer());
      const result = await this.shelf.addFile({ profile, filename: file.name, bytes });
      if (result.duplicate) duplicates += 1;
      else added.push(result.document);
    }
    const skipped = (chosen.skipped ?? 0) + files.length - readable.length;
    this.change(profile, { notice: addedText(added.length, duplicates, skipped) });
  }

  private async analyzeAllInLine(profile: ShelfProfile): Promise<void> {
    const work = this.workOf(profile);
    for (let count = 1; work.waiting.length > 0; count += 1) {
      const total = count - 1 + work.waiting.length;
      const { document, model } = work.waiting.shift()!;
      const words = `Analyzing ${count} of ${total}: ${document.filename}`;
      const startedAt = Date.now();
      const steps: string[] = [];
      const show = () =>
        this.change(profile, { analysis: { words, steps: [...steps], startedAt } });
      show();
      await analyzeDocument({
        kernel: this.kernel,
        shelf: this.shelf,
        model,
        document,
        onStage(stage) {
          steps.push(stage);
          show();
        },
      });
    }
  }

  private async record(
    profile: ShelfProfile,
    filing: FilingRecord,
    readings: ShelfReading[],
  ): Promise<string> {
    const { documents } = this.shelves.of(profile).get();
    const nameOf = (documentId: string) => documents.find(({ id }) => id === documentId)?.filename;
    const { recorded, failed } = await recordReadingsInFiling({
      shelf: this.shelf,
      store: this.store,
      filing,
      readings,
      filenameOf: (documentId) => nameOf(documentId) ?? "a stored file",
    });
    const failures = failed.map(({ reading, problem }) => `${readingTitle(reading)}: ${problem}`);
    return [`${recorded.length} readings added to ${filing.title}.`, ...failures].join(" ");
  }

  private workOf(profile: ShelfProfile): Work {
    const known = this.works.get(profile);
    if (known) return known;
    const work: Work = { cell: new StateCell(IDLE), stored: Promise.resolve(), waiting: [] };
    this.works.set(profile, work);
    return work;
  }

  private change(profile: ShelfProfile, change: Partial<DocumentWorkState>): void {
    this.workOf(profile).cell.update((state) => ({ ...state, ...change }));
  }
}
