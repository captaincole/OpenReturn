/*
 * Typed RPC client for the protected @openreturn/engine Web Worker.
 * Keeps UI and customizable agent code strictly separated from tax calculation internals.
 */

import type { ScenarioInputs } from "@openreturn/engine";
import type {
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

  terminate(): void {
    this.worker?.terminate();
    this.worker = null;
  }
}
