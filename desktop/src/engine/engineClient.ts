/*
 * Typed RPC client for the protected @openreturn/engine Web Worker.
 * Keeps UI and customizable agent code strictly separated from tax calculation internals.
 */

import { getFormSpec, type ScenarioInputs } from "@openreturn/engine";
import type { FilledForm, FormFiller } from "../../../cade/src/mastra/fillForms";
import { loadBlankPdf } from "../../../cade/src/mastra/formAssets";
import type {
  BlankForm,
  EngineEvaluationSummary,
  EngineWorkerRequest,
  EngineWorkerResponse,
} from "./engine.worker";

export type {
  EngineEvaluationSummary,
  MoneyHeadline,
  SerializedDeductionsView,
  SerializedField,
  SerializedFormSummary,
} from "./engine.worker";

export interface RenderedPdfResult {
  formId: string;
  pdfBytes: Uint8Array;
  warnings: string[];
  elapsedMs: number;
}

export class ProtectedEngineClient {
  private worker: Worker | null = null;
  private nextId = 1;
  private pending = new Map<
    number,
    { resolve: (value: EngineWorkerResponse) => void; reject: (err: Error) => void }
  >();

  private ensureWorker(): Worker {
    if (this.worker) return this.worker;
    const worker = new Worker(new URL("./engine.worker.ts", import.meta.url), {
      type: "module",
    });
    worker.addEventListener("message", (event: MessageEvent<EngineWorkerResponse>) => {
      const entry = this.pending.get(event.data.id);
      if (!entry) return;
      this.pending.delete(event.data.id);
      entry.resolve(event.data);
    });
    worker.addEventListener("error", (event) => {
      const error = new Error(event.message || "Protected engine worker error");
      for (const entry of this.pending.values()) entry.reject(error);
      this.pending.clear();
    });
    this.worker = worker;
    return worker;
  }

  private call(
    request: EngineWorkerRequest,
    transfer: Transferable[] = [],
  ): Promise<EngineWorkerResponse> {
    const worker = this.ensureWorker();
    return new Promise((resolve, reject) => {
      this.pending.set(request.id, { resolve, reject });
      worker.postMessage(request, transfer);
    });
  }

  async evaluate(inputs: ScenarioInputs): Promise<EngineEvaluationSummary> {
    const response = await this.call({ id: this.nextId++, type: "evaluate", inputs });
    if (!response.ok) throw new Error(response.error);
    if (response.type !== "evaluate") throw new Error("Unexpected engine worker response");
    return response.summary;
  }

  async renderForm(formId: string, blankPdfBytes: Uint8Array): Promise<RenderedPdfResult> {
    /* Copy into a standalone buffer before transferring ownership to the Worker. */
    const transferable = new Uint8Array(blankPdfBytes);
    const response = await this.call(
      { id: this.nextId++, type: "renderForm", formId, blankPdfBytes: transferable },
      [transferable.buffer],
    );
    if (!response.ok) throw new Error(response.error);
    if (response.type !== "renderForm") throw new Error("Unexpected engine worker response");
    return {
      formId: response.formId,
      pdfBytes: response.pdfBytes,
      warnings: response.warnings,
      elapsedMs: response.elapsedMs,
    };
  }

  async fillForms(inputs: ScenarioInputs, blanks: BlankForm[]): Promise<FilledForm[]> {
    const response = await this.call({ id: this.nextId++, type: "fillForms", inputs, blanks });
    if (!response.ok) throw new Error(response.error);
    if (response.type !== "fillForms") throw new Error("Unexpected engine worker response");
    return response.forms;
  }

  /* Cade fills the forms of a hand-off with it (setFormFiller). */
  fillForCade: FormFiller = async (scenario, formIds) => {
    const { filing, facts, decisions, authEmail } = scenario;
    const load = async (formId: string): Promise<BlankForm> => {
      const { relativeDir } = getFormSpec(formId);
      return { formId, pdfBytes: await loadBlankPdf({ relativeDir, taxYear: filing.taxYear }) };
    };
    const blanks = await Promise.all(formIds.map(load));
    /* No assumption goes along: Cade makes no forms while the return uses one. */
    return this.fillForms({ filing, facts, decisions, authEmail }, blanks);
  };

  terminate(): void {
    this.worker?.terminate();
    this.worker = null;
  }
}
