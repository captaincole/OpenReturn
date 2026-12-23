/*
 * Isolated Web Worker hosting the protected @openreturn/engine + pure deductionsView.
 *
 * Architectural boundary:
 * - Zero database access, zero filesystem access, zero network access.
 * - Untouched @openreturn/engine source imported directly via its public API.
 * - Customizable UI / LLM skills communicate only via narrow typed RPC messages.
 */

import { ensureBufferShim } from "../shims/bufferPolyfill";
ensureBufferShim();

import {
  evaluateScenario,
  getFormSpec,
  pendingInputs,
  priorYearWorkpaper,
  readyToFile,
  renderForm,
  type EvaluatedScenario,
  type PriorYearWorkpaper,
  type RequiredAttachment,
  type ScenarioInputs,
} from "@openreturn/engine";
import { deductionsView } from "../../../cade/src/mastra/deductions/state";

export interface SerializedField {
  fieldId: string;
  label: string;
  value: unknown;
  status: "ok" | "blocked";
  rationale?: string;
}

export interface SerializedFormSummary {
  formId: string;
  title: string;
  jurisdiction: string;
  relativeDir: string;
  required: boolean;
  mustFileReason?: string;
  populatedFieldCount: number;
  blockedFieldCount: number;
  fields: SerializedField[];
}

export interface MoneyHeadline {
  wages: number | null;
  agi: number | null;
  taxableIncome: number | null;
  federalTax: number | null;
  federalWithheld: number | null;
  federalRefund: number | null;
  federalOwed: number | null;
  caAgi: number | null;
  caTax: number | null;
  caWithheld: number | null;
  caRefund: number | null;
  caOwed: number | null;
}

export type SerializedDeductionsView = ReturnType<typeof deductionsView>;

export interface EngineEvaluationSummary {
  filingId: string;
  taxYear: number;
  elapsedMs: number;
  readyToFile: boolean;
  pendingFacts: string[];
  pendingDecisions: string[];
  pendingAssumptions: string[];
  pendingFactCount: number;
  pendingDecisionCount: number;
  money: MoneyHeadline;
  deductionsRecommendation: {
    federal: string;
    ca: string;
  };
  deductions: SerializedDeductionsView;
  attachments: RequiredAttachment[];
  priorYear: PriorYearWorkpaper;
  forms: SerializedFormSummary[];
}

export type EngineWorkerRequest =
  | { id: number; type: "evaluate"; inputs: ScenarioInputs }
  | { id: number; type: "renderForm"; formId: string; blankPdfBytes: Uint8Array };

export type EngineWorkerResponse =
  | { id: number; ok: true; type: "evaluate"; summary: EngineEvaluationSummary }
  | {
      id: number;
      ok: true;
      type: "renderForm";
      formId: string;
      pdfBytes: Uint8Array;
      warnings: string[];
      elapsedMs: number;
    }
  | { id: number; ok: false; error: string };

let latestScenario: EvaluatedScenario | null = null;

function readNum(scenario: EvaluatedScenario, formId: string, fieldId: string): number | null {
  const form = scenario.forms.get(formId);
  if (!form) return null;
  const field = form.fields.find((field) => field.fieldId === fieldId);
  if (!field || !field.result.ok) return null;
  return typeof field.result.value === "number" ? field.result.value : null;
}

export function serializeEvaluation(
  scenario: EvaluatedScenario,
  elapsedMs: number,
): EngineEvaluationSummary {
  const pending = pendingInputs(scenario);
  const forms: SerializedFormSummary[] = [];

  for (const [formId, evaluated] of scenario.forms.entries()) {
    const spec = getFormSpec(formId);
    const fields: SerializedField[] = [];
    let blockedFieldCount = 0;

    for (const field of evaluated.fields) {
      if (!field.result.ok) {
        if (!field.result.unsupported) blockedFieldCount += 1;
        continue;
      }
      const val = field.result.value;
      if (val === null || val === undefined || val === "") continue;
      fields.push({
        fieldId: field.fieldId,
        label: field.label,
        value: val,
        status: "ok",
        rationale: field.result.rationale,
      });
    }
    const required = evaluated.mustFile.ok && evaluated.mustFile.value === true;
    forms.push({
      formId,
      title: evaluated.title || spec.displayName,
      jurisdiction: evaluated.jurisdiction,
      relativeDir: spec.relativeDir,
      required,
      mustFileReason: evaluated.mustFile.ok
        ? evaluated.mustFile.rationale
        : evaluated.mustFile.reason,
      populatedFieldCount: fields.length,
      blockedFieldCount,
      fields,
    });
  }

  const priority = (formId: string) => (formId === "form-1040" ? 0 : formId === "form-540" ? 1 : 2);
  forms.sort(
    (left, right) =>
      Number(right.required) - Number(left.required) ||
      priority(left.formId) - priority(right.formId) ||
      left.formId.localeCompare(right.formId),
  );

  const deductions = deductionsView(scenario);
  const priorYear = priorYearWorkpaper(scenario);

  return {
    filingId: scenario.filing.id,
    taxYear: scenario.filing.taxYear,
    elapsedMs,
    readyToFile: readyToFile(pending),
    pendingFacts: pending.pendingFacts,
    pendingDecisions: pending.pendingDecisions,
    pendingAssumptions: pending.pendingAssumptions,
    pendingFactCount: pending.pendingFacts.length,
    pendingDecisionCount: pending.pendingDecisions.length,
    money: {
      wages: readNum(scenario, "form-1040", "form-1040.line.1a"),
      agi: readNum(scenario, "form-1040", "form-1040.line.11b"),
      taxableIncome: readNum(scenario, "form-1040", "form-1040.line.15"),
      federalTax: readNum(scenario, "form-1040", "form-1040.line.24"),
      federalWithheld: readNum(scenario, "form-1040", "form-1040.line.33"),
      federalRefund: readNum(scenario, "form-1040", "form-1040.line.34"),
      federalOwed: readNum(scenario, "form-1040", "form-1040.line.37"),
      caAgi: readNum(scenario, "form-540", "form-540.line.17_ca_agi"),
      caTax: readNum(scenario, "form-540", "form-540.line.64_total_tax"),
      caWithheld: readNum(scenario, "form-540", "form-540.line.78_total_payments"),
      caRefund: readNum(scenario, "form-540", "form-540.line.115_refund_or_no_amount_due"),
      caOwed: readNum(scenario, "form-540", "form-540.line.111_amount_you_owe"),
    },
    deductionsRecommendation: {
      federal: scenario.deductions.comparison?.federal?.recommendation ?? "pending",
      ca: scenario.deductions.comparison?.ca?.recommendation ?? "pending",
    },
    deductions,
    attachments: scenario.attachments,
    priorYear,
    forms,
  };
}

export async function handleEngineRequest(
  request: EngineWorkerRequest,
): Promise<EngineWorkerResponse> {
  try {
    if (request.type === "evaluate") {
      const start = performance.now();
      latestScenario = evaluateScenario(request.inputs);
      const elapsedMs = Math.round((performance.now() - start) * 10) / 10;
      return {
        id: request.id,
        ok: true,
        type: "evaluate",
        summary: serializeEvaluation(latestScenario, elapsedMs),
      };
    }

    if (request.type === "renderForm") {
      if (!latestScenario) {
        return {
          id: request.id,
          ok: false,
          error: "No evaluated scenario in engine Worker; call evaluate first.",
        };
      }
      const start = performance.now();
      const rendered = await renderForm(
        latestScenario,
        request.formId,
        async () => request.blankPdfBytes,
      );
      const elapsedMs = Math.round((performance.now() - start) * 10) / 10;
      const pdfBytes =
        rendered.pdfBytes instanceof Uint8Array
          ? new Uint8Array(
              rendered.pdfBytes.buffer,
              rendered.pdfBytes.byteOffset,
              rendered.pdfBytes.byteLength,
            )
          : Uint8Array.from(rendered.pdfBytes);
      return {
        id: request.id,
        ok: true,
        type: "renderForm",
        formId: request.formId,
        pdfBytes,
        warnings: rendered.warnings,
        elapsedMs,
      };
    }

    return { id: (request as { id: number }).id, ok: false, error: "Unknown engine request" };
  } catch (err) {
    return {
      id: request.id,
      ok: false,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

if (typeof self !== "undefined" && typeof (self as unknown as Worker).postMessage === "function") {
  self.addEventListener("message", (event: MessageEvent<EngineWorkerRequest>) => {
    void handleEngineRequest(event.data).then((response) => {
      if (response.ok && response.type === "renderForm") {
        (self as unknown as DedicatedWorkerGlobalScope).postMessage(response, [
          response.pdfBytes.buffer,
        ]);
      } else {
        (self as unknown as DedicatedWorkerGlobalScope).postMessage(response);
      }
    });
  });
}
