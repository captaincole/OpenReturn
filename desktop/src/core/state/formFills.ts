/*
 * The official PDFs that the engine filled, by return and form. A fill reads the answers of
 * its own return, and its result is kept under its own form, whatever is on the screen.
 */
import { workSignal } from "../../../../cade/src/mastra/returnWork";
import type { ProtectedEngineClient, SerializedFormSummary } from "../../engine/engineClient";
import type { DesktopKernel } from "../../kernel/types";
import { inputsChangedAt } from "../draftStatus";
import type { FilingRecord, FilingStore } from "../filingStore";
import { StateCell, type Readable } from "./readable";
import { readReturnInputs } from "./returnStates";

export interface FilledPdf {
  bytes: Uint8Array;
  /** The return was not ready to file. */
  unfinished: boolean;
  /** The last change of an answer when it was filled. With a later one, the PDF is out of date. */
  answersOf: string | null;
}

export interface FormFill {
  filling: boolean;
  pdf: FilledPdf | null;
  /** What happened last, in words for the person. */
  note: string | null;
}

export const NOT_FILLED: FormFill = { filling: false, pdf: null, note: null };
export const ANSWER_CHANGED = "An answer changed while the form was filled. Fill it again.";

export type FillsByForm = Readonly<Record<string, FormFill>>;
type Form = Pick<SerializedFormSummary, "formId" | "shortId" | "relativeDir">;

const wordsOf = (err: unknown) => (err instanceof Error ? err.message : String(err));
/* Like the stamp on its pages, the name says when the return is not ready. */
const filenameOf = (filing: FilingRecord, form: Form, { unfinished }: FilledPdf) =>
  `${filing.taxYear}-${form.formId}${unfinished ? "-unfinished" : ""}.pdf`;

export class FormFills {
  private readonly cells = new Map<string, StateCell<FillsByForm>>();

  constructor(
    private readonly kernel: DesktopKernel,
    private readonly store: FilingStore,
    private readonly engine: Pick<ProtectedEngineClient, "fillForms">,
  ) {}

  /** The forms of a return that were filled since the app opened, or are being filled. */
  of(filingId: string): Readable<FillsByForm> {
    return this.cellOf(filingId);
  }

  /** False when this window has no way to ask where a file goes. */
  get canExport(): boolean {
    return this.kernel.blobs.saveExportPdf !== undefined;
  }

  /** Fills the form with the answers as they are now, and keeps the PDF with the return. */
  async fill(filing: FilingRecord, form: Form): Promise<void> {
    if (this.fillOf(filing.id, form.formId).filling) return;
    this.change(filing.id, form.formId, { filling: true, note: null });
    try {
      await this.fillAndKeep(filing, form);
    } catch (err) {
      this.change(filing.id, form.formId, { note: `Render error: ${wordsOf(err)}` });
    } finally {
      if (workSignal(filing.id).aborted) this.forget(filing.id);
      else this.change(filing.id, form.formId, { filling: false });
    }
  }

  /** Asks where to save the filled PDF. */
  async export(filing: FilingRecord, form: Form): Promise<void> {
    const { pdf } = this.fillOf(filing.id, form.formId);
    if (!pdf) return;
    const saved = await this.kernel.blobs.saveExportPdf?.(filenameOf(filing, form, pdf), pdf.bytes);
    if (saved) this.change(filing.id, form.formId, { note: `Exported to ${saved}` });
  }

  /** Drops the PDFs of a deleted return. */
  forget(filingId: string): void {
    this.cells.get(filingId)?.set({});
  }

  private async fillAndKeep(filing: FilingRecord, form: Form): Promise<void> {
    const start = performance.now();
    const { inputs, changedAt } = await readReturnInputs(this.store, filing);
    const blank = await this.kernel.blobs.loadBlankPdf(filing.taxYear, form.relativeDir);
    const [filled] = await this.engine.fillForms(inputs, [
      { formId: form.formId, pdfBytes: blank },
    ]);
    if (workSignal(filing.id).aborted) return;
    /* A draft counts as current when it is newer than the last answer, so an old one is not kept. */
    if ((await inputsChangedAt(filing.id)) !== changedAt) {
      this.change(filing.id, form.formId, { pdf: null, note: ANSWER_CHANGED });
      return;
    }
    const { pdfBytes: bytes, unfinished } = filled;
    const pdf = { bytes, unfinished, answersOf: changedAt };
    const size = `${Math.round(bytes.byteLength / 1024)} KB`;
    const time = `${Math.round(performance.now() - start)} ms`;
    this.change(filing.id, form.formId, {
      pdf,
      note: `Filled in ${time} · ${size} · ${filled.warnings.length} warnings`,
    });
    await this.store.saveUserDocument({
      filingId: filing.id,
      category: "drafts",
      filename: filenameOf(filing, form, pdf),
      mimeType: "application/pdf",
      bytes,
      draftOf: { formId: form.shortId, taxYear: filing.taxYear },
    });
  }

  private cellOf(filingId: string): StateCell<FillsByForm> {
    const cell = this.cells.get(filingId) ?? new StateCell<FillsByForm>({});
    this.cells.set(filingId, cell);
    return cell;
  }

  private fillOf(filingId: string, formId: string): FormFill {
    return this.cellOf(filingId).get()[formId] ?? NOT_FILLED;
  }

  private change(filingId: string, formId: string, change: Partial<FormFill>): void {
    const next = { ...this.fillOf(filingId, formId), ...change };
    this.cellOf(filingId).update((fills) => ({ ...fills, [formId]: next }));
  }
}
