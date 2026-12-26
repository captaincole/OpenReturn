import { createTool } from "@mastra/core/tools";
import {
  FORMS,
  nothingToAsk,
  pendingInputs,
  type AnyFormField,
  type EvaluatedForm,
  type EvaluatedScenario,
  type PendingInputs,
  type RequiredAttachment,
} from "@openreturn/engine";
import { z } from "zod";
import type { Scope } from "../../db/appDb";
import { createDocument, uploadsById } from "../../db/userDocuments";
import { fillForms, type FilledForm } from "../../fillForms";
import { loadAndEvaluateScenario } from "../../loadScenario";
import { cadeRequestContextSchema } from "../../server/requestContext";
import {
  attachedDocumentIds,
  attachmentLinks,
  handOffAttachments,
  type HandOffAttachment,
} from "./attachments";
import { notHandledField } from "./caseState";
import {
  CALIFORNIA_PAYMENT_LINES,
  FEDERAL_PAYMENT_LINES,
  refundOrOwed,
  refundOrOwedSchema,
} from "./refundOrOwed";
import { stampUnfinished } from "./stampUnfinished";
import { requireUserContext } from "./userContext";

interface RenderTarget {
  userId: string;
  filingId: string;
  year: number;
  /** Why the engine could not figure the return (resultGaps.ts); empty for a finished one. */
  notHandled: PendingInputs["notHandled"];
}

/*
 * One gap makes every document of the run unfinished: a form with no blank line can leave
 * the item out of its numbers (a K-1 item with no route is on no line of Schedule D).
 */
const isUnfinished = ({ notHandled }: RenderTarget) => notHandled.length > 0;

const unfinishedMark = (target: RenderTarget) => (isUnfinished(target) ? " (unfinished)" : "");

/* The name on the link in the chat, in the list of documents and on the downloaded file. */
const documentName = (title: string, target: RenderTarget) =>
  `${title} — ${target.year}${unfinishedMark(target)}`;

function serializeForm<F extends AnyFormField>(
  form: EvaluatedForm<F>,
): {
  formId: string;
  jurisdiction: string;
  title: string;
  mustFile: EvaluatedForm<F>["mustFile"];
  mustFileDerivation: EvaluatedForm<F>["mustFileDerivation"];
  fields: Array<{
    fieldId: string;
    label: string;
    category: string;
    valueType: string;
    result: F["result"];
  }>;
} {
  return {
    formId: form.formId,
    jurisdiction: form.jurisdiction,
    title: form.title,
    mustFile: form.mustFile,
    mustFileDerivation: form.mustFileDerivation,
    fields: form.fields.map((field) => ({
      fieldId: field.fieldId,
      label: field.label,
      category: field.category,
      valueType: field.valueType,
      result: field.result,
    })),
  };
}

function countFields(form: EvaluatedForm<AnyFormField>): {
  ok: number;
  blocked: number;
  unsupported: number;
} {
  const ok = form.fields.filter((field) => field.result.ok).length;
  const unsupported = form.fields.filter(
    (field) => !field.result.ok && field.result.unsupported,
  ).length;
  return {
    ok,
    blocked: form.fields.length - ok - unsupported,
    unsupported,
  };
}

async function storeForm(
  { pdfBytes, warnings }: FilledForm,
  spec: (typeof FORMS)[number],
  target: RenderTarget,
): Promise<{ url: string; filename: string }> {
  for (const warning of warnings) {
    console.warn(`[generate-tax-documents][${spec.formId}] ${warning}`);
  }
  const filename = documentName(spec.displayName, target);
  const doc = await createDocument({
    userId: target.userId,
    filingId: target.filingId,
    category: "drafts",
    filename,
    storageSlug: `${spec.shortId}-${target.year}`,
    extension: "pdf",
    bytes: isUnfinished(target) ? await stampUnfinished(pdfBytes) : pdfBytes,
    mimeType: "application/pdf",
    expiresInDays: 30,
    metadata: {
      formId: spec.shortId,
      taxYear: target.year,
      unfinished: isUnfinished(target),
    },
  });
  return { url: `/documents/${doc.id}`, filename };
}

async function renderMustFileForms(scenario: EvaluatedScenario, target: RenderTarget) {
  const documents: Array<{ formId: string; url: string; filename: string }> = [];
  const blockers: Array<{ formId: string; reason: string; missingDecisionKey: string | null }> = [];
  const sidecarForms: Record<string, ReturnType<typeof serializeForm>> = {};
  const filing: { spec: (typeof FORMS)[number]; form: EvaluatedForm<AnyFormField> }[] = [];
  let totalLinesPopulated = 0;
  let totalCounts = { ok: 0, blocked: 0, unsupported: 0 };

  for (const spec of FORMS) {
    const form = scenario.forms.get(spec.formId);
    if (!form) {
      console.warn(`[generate-tax-documents] no evaluation result for ${spec.formId}`);
      continue;
    }
    if (!form.mustFile.ok) {
      /* Surface it: the agent must record the decision, not read "nothing rendered" as done. */
      blockers.push({
        formId: spec.formId,
        reason: form.mustFile.reason,
        missingDecisionKey: form.mustFile.missingDecisionKey ?? null,
      });
      continue;
    }
    if (form.mustFile.value) filing.push({ spec, form });
  }

  const formIds = filing.map(({ spec }) => spec.formId);
  const filledForms = await fillForms(scenario, formIds);
  for (const [index, { spec, form }] of filing.entries()) {
    const filled = filledForms[index];
    const { url, filename } = await storeForm(filled, spec, target);
    documents.push({ formId: spec.formId, url, filename });
    sidecarForms[spec.formId] = serializeForm(form);
    totalLinesPopulated += filled.linesPopulated;
    const counts = countFields(form);
    totalCounts = {
      ok: totalCounts.ok + counts.ok,
      blocked: totalCounts.blocked + counts.blocked,
      unsupported: totalCounts.unsupported + counts.unsupported,
    };
  }

  return { documents, blockers, sidecarForms, totalLinesPopulated, totalCounts };
}

/* Skipped when nothing rendered: an empty sidecar invites links to a useless JSON file. */
async function writeSidecar(
  opts: RenderTarget & { sidecarForms: Record<string, ReturnType<typeof serializeForm>> },
): Promise<string> {
  const sidecar = {
    userId: opts.userId,
    year: opts.year,
    generatedAt: new Date().toISOString(),
    notHandled: opts.notHandled,
    forms: opts.sidecarForms,
  };
  const sidecarDoc = await createDocument({
    userId: opts.userId,
    filingId: opts.filingId,
    category: "drafts",
    filename: documentName("Forms sidecar", opts),
    storageSlug: `forms-${opts.year}`,
    extension: "json",
    bytes: Buffer.from(JSON.stringify(sidecar, null, 2), "utf-8"),
    mimeType: "application/json",
    expiresInDays: 30,
    metadata: { formId: "sidecar", taxYear: opts.year, unfinished: isUnfinished(opts) },
  });
  return `/documents/${sidecarDoc.id}`;
}

/* Each attachment's document is in: nothing is pending, so no attachment waits. */
async function returnAttachments(
  scope: Scope,
  attachments: readonly RequiredAttachment[],
): Promise<HandOffAttachment[]> {
  const uploads = await uploadsById(scope, attachedDocumentIds(attachments));
  return handOffAttachments(attachments, uploads);
}

/* The ONLY link text the agent may paste: hand-composed links came out malformed or made up. */
function handOffMarkdown(
  target: RenderTarget,
  documents: ReadonlyArray<{ url: string; filename: string }>,
  sidecarUrl: string | null,
  attachments: readonly HandOffAttachment[],
): string {
  return [
    ...documents.map((document) => `- [${document.filename}](${document.url})`),
    ...(sidecarUrl ? [`- [Forms data (JSON)${unfinishedMark(target)}](${sidecarUrl})`] : []),
    ...attachmentLinks(attachments),
  ].join("\n");
}

/*
 * Nothing renders while an input is pending: a missing input can give a wrong but plausible
 * number (no filing status → zero standard deduction and zero tax), and an assumption in use
 * is a rough amount, not a fact for the return.
 */
function pendingInputsResult(pending: PendingInputs) {
  return {
    status: "pending_inputs" as const,
    ...pending,
    blockers: [],
    url: "",
    form540Url: null,
    documents: [],
    attachments: [],
    markdownLinks: "",
    sidecarUrl: null,
    linesPopulated: 0,
    federalRefundOrOwed: null,
    stateRefundOrOwed: null,
    fieldCounts: { ok: 0, blocked: 0, unsupported: 0 },
  };
}

export const generateTaxDocuments = createTool({
  id: "generate-tax-documents",
  requestContextSchema: cadeRequestContextSchema,
  description:
    "Render the taxpayer's filed forms as PDFs using the form engine. Runs the multi-form evaluator against the current facts and decisions, looks up each catalog field's PDF widget, and writes the value. Returns a list of {formId, url} entries for each form whose mustFile predicate evaluates true, plus a JSON sidecar with the evaluated forms. Call at hand-off (no pending decisions, all required facts present). The tool refuses while any input is pending, including any assumption in use (pendingAssumptions): an assumption is a rough amount, never a number for the return. Marked draft / not-for-filing — a CPA reviews before submission. Lists the documents that are not forms and go with the return (attachments), with links to the taxpayer's uploads. Produces Form 1040, plus any of: Form 8949 / Schedule D when the taxpayer has reportable capital sales, Schedule CA (540) and Form 540 when the taxpayer is a CA filer. READ THE RESULT CAREFULLY: if status is 'pending_inputs', NO forms were generated — record each key in pendingDecisions (record-ai-decision) and pendingFacts (record-tax-facts, up to 5 per call; ask the user when you do not know the value; a key that starts with 'attachment.' is a document to upload and attach with attach-document, never a fact to record), and get the fact behind each key in pendingAssumptions (the document, or the exact amount), then call this tool again. If status is 'unfinished', the forms are drafts of a return with no result: notHandled says why, and your Hand-off instructions say what to do. If status is 'no_forms_rendered', NO forms were generated — tell the user that, report the blockers (record any missingDecisionKey listed), and do NOT present any links or dollar amounts. When forms ARE generated, present them by pasting markdownLinks verbatim — never compose or alter document URLs yourself.",
  inputSchema: z.object({
    year: z.number().int(),
  }),
  outputSchema: z.object({
    /**
     * "ok" and "unfinished" generated documents; an unfinished return is a draft for a CPA to
     * finish, never one to file. Else nothing was generated: present no links and no numbers.
     */
    status: z.enum(["ok", "unfinished", "pending_inputs", "no_forms_rendered"]),
    notHandled: notHandledField,
    pendingDecisions: z.array(z.string()),
    pendingFacts: z.array(z.string()),
    pendingAssumptions: z.array(z.string()),
    blockers: z.array(
      z.object({
        formId: z.string(),
        reason: z.string(),
        missingDecisionKey: z.string().nullable(),
      }),
    ),
    /** The 1040 URL, "" when it did not render. */
    url: z.string(),
    form540Url: z.string().nullable(),
    documents: z.array(
      z.object({
        formId: z.string(),
        url: z.string(),
        filename: z.string(),
      }),
    ),
    attachments: z
      .array(
        z.object({
          title: z.string(),
          about: z.string().nullable(),
          formId: z.string(),
          filename: z.string(),
          url: z.string(),
        }),
      )
      .describe(
        "Documents that are not forms and go with the return, each the taxpayer's stored upload. markdownLinks already lists them.",
      ),
    markdownLinks: z.string(),
    sidecarUrl: z.string().nullable(),
    linesPopulated: z.number(),
    federalRefundOrOwed: refundOrOwedSchema.nullable(),
    stateRefundOrOwed: refundOrOwedSchema.nullable(),
    fieldCounts: z.object({
      ok: z.number(),
      blocked: z.number(),
      unsupported: z.number(),
    }),
  }),
  execute: async (input, context) => {
    const { scope, userId, filingId, taxYear, authEmail } = await requireUserContext(context);
    const { year } = input;

    const scenario = await loadAndEvaluateScenario(scope, { id: filingId, taxYear }, authEmail);
    const { forms } = scenario;
    const pending = pendingInputs(scenario);
    if (!nothingToAsk(pending)) return pendingInputsResult(pending);

    /* A gap is no reason to refuse: a CPA finishes the return from these forms. */
    const target = { userId, filingId, year, notHandled: pending.notHandled };
    const { documents, blockers, sidecarForms, totalLinesPopulated, totalCounts } =
      await renderMustFileForms(scenario, target);
    const sidecarUrl =
      documents.length > 0 ? await writeSidecar({ ...target, sidecarForms }) : null;

    /* Rendered forms only: a form that does not file has no refund or amount owed. */
    const form1040 = forms.get("form-1040");
    const form540 = forms.get("form-540");
    const federalRefundOrOwed =
      form1040 && form1040.mustFile.ok && form1040.mustFile.value
        ? refundOrOwed(form1040, FEDERAL_PAYMENT_LINES)
        : null;
    const stateRefundOrOwed =
      form540 && form540.mustFile.ok && form540.mustFile.value
        ? refundOrOwed(form540, CALIFORNIA_PAYMENT_LINES)
        : null;

    const attachments =
      documents.length > 0 ? await returnAttachments(scope, scenario.attachments) : [];

    const url1040 = documents.find((document) => document.formId === "form-1040")?.url ?? "";
    const url540 = documents.find((document) => document.formId === "form-540")?.url ?? null;

    const markdownLinks = handOffMarkdown(target, documents, sidecarUrl, attachments);

    const generated = isUnfinished(target) ? ("unfinished" as const) : ("ok" as const);
    return {
      status: documents.length > 0 ? generated : ("no_forms_rendered" as const),
      ...pending,
      blockers,
      url: url1040,
      form540Url: url540,
      documents,
      attachments,
      markdownLinks,
      sidecarUrl,
      linesPopulated: totalLinesPopulated,
      federalRefundOrOwed,
      stateRefundOrOwed,
      fieldCounts: totalCounts,
    };
  },
});
