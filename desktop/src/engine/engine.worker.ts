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
  type AnyFormField,
  type EvaluatedForm,
  type EvaluatedScenario,
  type PendingInputs,
  type PriorYearWorkpaper,
  type RequiredAttachment,
  type ScenarioInputs,
} from "@openreturn/engine";
import { deductionsView } from "../../../cade/src/mastra/deductions/state";
import type { FilledForm } from "../../../cade/src/mastra/fillForms";
import {
  CALIFORNIA_PAYMENT_LINES,
  FEDERAL_PAYMENT_LINES,
  refundOrOwed,
  type PaymentLines,
} from "../../../cade/src/mastra/tools/core/refundOrOwed";
import { stampUnfinished } from "../../../cade/src/mastra/tools/core/stampUnfinished";

export interface SerializedField {
  fieldId: string;
  label: string;
  value: unknown;
  status: "ok" | "blocked";
  rationale?: string;
}

export interface SerializedFormSummary {
  formId: string;
  /** The id Cade writes in a draft's metadata ("1040"). */
  shortId: string;
  title: string;
  jurisdiction: string;
  relativeDir: string;
  required: boolean;
  /** The engine decided that this form does not file; false while it cannot tell. */
  notFiling: boolean;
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
  /** Why the return has no result, with nothing left to ask: it is not ready for review. */
  notHandled: PendingInputs["notHandled"];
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

export interface BlankForm {
  formId: string;
  pdfBytes: Uint8Array;
}

export type EngineWorkerRequest =
  | { id: number; type: "evaluate"; inputs: ScenarioInputs }
  | { id: number; type: "renderForm"; formId: string; blankPdfBytes: Uint8Array }
  /** Computes the return and fills its forms: apart from the return that `evaluate` keeps. */
  | { id: number; type: "fillForms"; inputs: ScenarioInputs; blanks: BlankForm[] };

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
  | { id: number; ok: true; type: "fillForms"; forms: FilledForm[] }
  | { id: number; ok: false; error: string };

let latestScenario: EvaluatedScenario | null = null;

function readNum(scenario: EvaluatedScenario, formId: string, fieldId: string): number | null {
  const form = scenario.forms.get(formId);
  if (!form) return null;
  const field = form.fields.find((field) => field.fieldId === fieldId);
  if (!field || !field.result.ok) return null;
  return typeof field.result.value === "number" ? field.result.value : null;
}

/*
 * What the return pays or owes, from the lines Cade reports (refundOrOwed.ts): the refund
 * is the part of the overpayment paid out, and both amounts are null while the engine
 * cannot say, so an unfinished return never shows a $0 balance.
 */
function balanceOf(
  scenario: EvaluatedScenario,
  formId: string,
  lines: PaymentLines,
): { refund: number | null; owed: number | null } {
  const form = scenario.forms.get(formId);
  if (!form?.mustFile.ok || !form.mustFile.value) return { refund: null, owed: null };
  const balance = refundOrOwed(form, lines);
  return balance.kind === "owed"
    ? { refund: null, owed: balance.amount }
    : { refund: balance.amount, owed: null };
}

function summaryOf(formId: string, evaluated: EvaluatedForm<AnyFormField>): SerializedFormSummary {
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
  return {
    formId,
    shortId: spec.shortId,
    title: evaluated.title || spec.displayName,
    jurisdiction: evaluated.jurisdiction,
    relativeDir: spec.relativeDir,
    required,
    notFiling: evaluated.mustFile.ok && evaluated.mustFile.value === false,
    mustFileReason: evaluated.mustFile.ok
      ? evaluated.mustFile.rationale
      : evaluated.mustFile.reason,
    populatedFieldCount: fields.length,
    blockedFieldCount,
    fields,
  };
}

/* The forms that file come first, then the two main forms, then by id. */
function inReadingOrder(forms: SerializedFormSummary[]): SerializedFormSummary[] {
  const priority = (formId: string) => (formId === "form-1040" ? 0 : formId === "form-540" ? 1 : 2);
  return forms.sort(
    (left, right) =>
      Number(right.required) - Number(left.required) ||
      priority(left.formId) - priority(right.formId) ||
      left.formId.localeCompare(right.formId),
  );
}

function moneyOf(scenario: EvaluatedScenario): EngineEvaluationSummary["money"] {
  const federal = balanceOf(scenario, "form-1040", FEDERAL_PAYMENT_LINES);
  const california = balanceOf(scenario, "form-540", CALIFORNIA_PAYMENT_LINES);
  return {
    wages: readNum(scenario, "form-1040", "form-1040.line.1a"),
    agi: readNum(scenario, "form-1040", "form-1040.line.11b"),
    taxableIncome: readNum(scenario, "form-1040", "form-1040.line.15"),
    federalTax: readNum(scenario, "form-1040", "form-1040.line.24"),
    federalWithheld: readNum(scenario, "form-1040", "form-1040.line.33"),
    federalRefund: federal.refund,
    federalOwed: federal.owed,
    caAgi: readNum(scenario, "form-540", "form-540.line.17_ca_agi"),
    caTax: readNum(scenario, "form-540", "form-540.line.64_total_tax"),
    caWithheld: readNum(scenario, "form-540", "form-540.line.78_total_payments"),
    caRefund: california.refund,
    caOwed: california.owed,
  };
}

export function serializeEvaluation(
  scenario: EvaluatedScenario,
  elapsedMs: number,
): EngineEvaluationSummary {
  const pending = pendingInputs(scenario);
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
    notHandled: pending.notHandled,
    pendingFactCount: pending.pendingFacts.length,
    pendingDecisionCount: pending.pendingDecisions.length,
    money: moneyOf(scenario),
    deductionsRecommendation: {
      federal: scenario.deductions.comparison?.federal?.recommendation ?? "pending",
      ca: scenario.deductions.comparison?.ca?.recommendation ?? "pending",
    },
    deductions,
    attachments: scenario.attachments,
    priorYear,
    forms: inReadingOrder(
      [...scenario.forms].map(([formId, evaluated]) => summaryOf(formId, evaluated)),
    ),
  };
}

/* A plain view of the bytes: the Buffer stand-in cannot be sent out of the worker. */
const plainBytes = (bytes: Uint8Array): Uint8Array =>
  new Uint8Array(bytes.buffer, bytes.byteOffset, bytes.byteLength);

async function fillAll(inputs: ScenarioInputs, blanks: BlankForm[]): Promise<FilledForm[]> {
  const scenario = evaluateScenario(inputs);
  const filled: FilledForm[] = [];
  for (const { formId, pdfBytes: blank } of blanks) {
    const { pdfBytes, rendered, warnings } = await renderForm(scenario, formId, async () => blank);
    const linesPopulated = rendered.size;
    filled.push({ formId, pdfBytes: plainBytes(pdfBytes), linesPopulated, warnings });
  }
  return filled;
}

async function renderLatest(
  request: Extract<EngineWorkerRequest, { type: "renderForm" }>,
): Promise<EngineWorkerResponse> {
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
  const filled = readyToFile(pendingInputs(latestScenario))
    ? rendered.pdfBytes
    : await stampUnfinished(rendered.pdfBytes);
  const elapsedMs = Math.round((performance.now() - start) * 10) / 10;
  const pdfBytes = plainBytes(filled);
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

    if (request.type === "renderForm") return await renderLatest(request);

    if (request.type === "fillForms") {
      const forms = await fillAll(request.inputs, request.blanks);
      return { id: request.id, ok: true, type: "fillForms", forms };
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
