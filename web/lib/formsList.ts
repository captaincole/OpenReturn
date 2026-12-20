import type { FormSummary } from "./api";

/*
 * The Forms list on the return page: each form the engine knows, with its newest PDF.
 * A PDF is made only when Cade calls generate-tax-documents, and that call refuses while
 * any input is pending, so an old PDF can stay up after the answers change.
 */

export interface DraftRow {
  id: string;
  filename: string;
  created_at: string;
  mime_type: string | null;
  size_bytes: number | null;
  metadata: Record<string, unknown> | null;
}

/* What /api/drafts returns: the drafts, newest first, and the newest write of an input. */
export interface DraftsResponse {
  drafts: DraftRow[];
  inputsChangedAt: string | null;
}

export interface FormItem {
  key: string;
  label: string;
  description: string | null;
  form?: FormSummary;
  draft?: DraftRow;
  /* The draft was made by an earlier run of generate-tax-documents, not the last one. */
  draftFromEarlierRun?: boolean;
}

export type FormStatus =
  "not_started" | "drafting" | "generated" | "out_of_date" | "not_filing" | "pending_decision";

/*
 * inputsChangedAt is the newest write of a fact, an assumption or a decision of the
 * filing (lib/inputWrites.ts). A review verdict, an open question,
 * an upload card or a chat message is not an input, so it never makes a PDF out of date.
 */
export function isDraftOutOfDate(draft: DraftRow, inputsChangedAt: string | null): boolean {
  if (inputsChangedAt === null) return false;
  return Date.parse(inputsChangedAt) > Date.parse(draft.created_at);
}

/*
 * A form that no longer files is "Not filing", even with an old PDF. Form 1040 and Form 540
 * have a summary that says so; any other form no longer files when the last run did not
 * make it. An existing PDF wins over fill state: "Drafting · 36/39" beside a PDF misleads.
 */
export function computeStatus(item: FormItem, inputsChangedAt: string | null): FormStatus {
  const form = item.form;
  if (form && form.mustFile.ok && form.mustFile.value === false) return "not_filing";
  if (!form && item.draftFromEarlierRun) return "not_filing";
  if (item.draft) {
    return isDraftOutOfDate(item.draft, inputsChangedAt) ? "out_of_date" : "generated";
  }
  if (form) {
    if (!form.mustFile.ok) return "pending_decision";
    const filled = form.fieldCount - form.unsupportedFieldCount - form.blockedFieldCount;
    if (filled === 0) return "not_started";
    return "drafting";
  }
  return "generated";
}

/*
 * Drafts carry metadata.formId = spec.shortId ("1040"); state.forms uses
 * spec.formId ("form-1040"), so formKey strips "form-". The filename
 * checks cover rows without that metadata.
 */
function draftKey(draft: DraftRow): string {
  const metaFormId = draft.metadata?.formId;
  if (typeof metaFormId === "string" && metaFormId.length > 0) return metaFormId;
  const lower = draft.filename.toLowerCase();
  if (lower.includes("8949")) return "8949";
  if (lower.includes("schedule-d") || lower.includes("sched-d")) return "schedule-d";
  if (lower.includes("schedule-ca") || lower.includes("sched-ca")) return "schedule-ca";
  if (lower.includes("schedule-a") || lower.includes("sched-a")) return "schedule-a";
  if (lower.includes("1040")) return "1040";
  if (lower.includes("540")) return "540";
  if (lower.endsWith(".json") || lower.includes("sidecar") || lower.includes("forms-data")) {
    return "sidecar";
  }
  return draft.filename;
}

function formKey(form: FormSummary): string {
  return form.formId.replace(/^form-/, "");
}

const ORPHAN_LABELS: Record<string, { label: string; description: string }> = {
  "8949": {
    label: "Form 8949",
    description: "Sales and Other Dispositions of Capital Assets",
  },
  "schedule-d": {
    label: "Schedule D",
    description: "Capital Gains and Losses",
  },
  "schedule-ca": {
    label: "Schedule CA (540)",
    description: "California adjustments to federal amounts",
  },
  "schedule-a": {
    label: "Schedule A",
    description: "Itemized deductions",
  },
  sidecar: {
    label: "Forms data (JSON)",
    description: "Every computed line — useful for CPA review",
  },
};

/*
 * Each run of generate-tax-documents stores its forms one by one, then the forms-data
 * file last, and stores that file whenever it stored a form. So a draft made at or before
 * the second newest forms-data file belongs to an earlier run. With fewer than two such
 * files there is no earlier run to tell apart, and every draft counts as the last run's.
 */
function previousRunEndedAt(drafts: DraftRow[]): number | null {
  const sidecarTimes = drafts
    .filter((draft) => draftKey(draft) === "sidecar")
    .map((draft) => Date.parse(draft.created_at))
    .sort((left, right) => right - left);
  return sidecarTimes[1] ?? null;
}

function isFromEarlierRun(draft: DraftRow, previousRunEnd: number | null): boolean {
  return previousRunEnd !== null && Date.parse(draft.created_at) <= previousRunEnd;
}

export function mergeFormsAndDrafts(forms: FormSummary[], drafts: DraftRow[]): FormItem[] {
  /* PDFs change only when Cade generates them. Drafts sort newest first, so the first hit wins. */
  const draftByKey = new Map<string, DraftRow>();
  for (const draft of drafts) {
    const key = draftKey(draft);
    if (!draftByKey.has(key)) draftByKey.set(key, draft);
  }

  const previousRunEnd = previousRunEndedAt(drafts);
  const items: FormItem[] = [];
  const claimedKeys = new Set<string>();

  for (const form of forms) {
    const key = formKey(form);
    claimedKeys.add(key);
    items.push({
      key,
      label: form.displayName,
      description: form.title,
      form: form,
      draft: draftByKey.get(key),
    });
  }

  for (const [key, draft] of draftByKey.entries()) {
    if (claimedKeys.has(key)) continue;
    const meta = ORPHAN_LABELS[key];
    items.push({
      key,
      label: meta?.label ?? draft.filename,
      description: meta?.description ?? null,
      draft,
      draftFromEarlierRun: isFromEarlierRun(draft, previousRunEnd),
    });
  }

  return items;
}
