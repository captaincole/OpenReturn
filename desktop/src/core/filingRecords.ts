/* What the app reads of a return, and how a database row becomes each one. */
import type { AIDecisionRow, TaxFactRow } from "../../../engine/src/facts/rows";

type Row = Record<string, unknown>;

/* The person at this computer: Ask threads are theirs, not a return's. */
export const LOCAL_USER_ID = "local";

export interface FilingRecord {
  id: string;
  /** The local user who owns it; Cade's tools run as this user. */
  ownerId: string;
  taxYear: number;
  title: string;
  status: string;
  createdAt: string;
  /** A return of the demo user (the made-up taxpayer), never the person's own. */
  demo: boolean;
}

export interface StoredDecisionRow extends AIDecisionRow {
  verdictAt: string | null;
  latestReviewRunId: string | null;
}

export interface OpenQuestionRecord {
  id: string;
  filingId: string;
  status: string;
  question: string;
  context: string | null;
  decisionId: string | null;
  createdAt: string;
  resolvedAt: string | null;
}

export interface RequestedActionRecord {
  id: string;
  filingId: string;
  taxYear: number;
  conversation: "return" | "deductions";
  kind: "upload" | "confirm" | "decide";
  title: string;
  detail: string | null;
  documentType: string | null;
  status: string;
  createdAt: string;
}

export interface UserDocumentRecord {
  id: string;
  filingId: string;
  category: "drafts" | "finals" | "uploads";
  filename: string;
  storagePath: string;
  sizeBytes: number;
  mimeType: string;
  createdAt: string;
  /** The form a draft is ("1040"); null for an upload. */
  formId: string | null;
}

export interface ReviewRunRecord {
  id: string;
  decisionId: string;
  status: string;
  finalVerdict: string | null;
  iterationCount: number;
  durationMs: number;
  startedAt: string;
  steps: Array<{
    id: string;
    iteration: number;
    stepKind: string;
    input: unknown;
    output: unknown;
    durationMs: number;
  }>;
}

export interface AskThreadRecord {
  id: string;
  title: string;
  createdAt: string;
}

function parseJsonSafe<T>(raw: unknown, fallback: T): T {
  if (raw == null || raw === "") return fallback;
  try {
    return JSON.parse(String(raw)) as T;
  } catch {
    return fallback;
  }
}

export const factOf = (row: Row): TaxFactRow => ({
  id: String(row.id),
  userId: String(row.user_id ?? LOCAL_USER_ID),
  taxYear: Number(row.tax_year),
  category: String(row.category),
  key: String(row.fact_key),
  value: parseJsonSafe(row.fact_value, row.fact_value),
  sourceNote: String(row.source_note ?? ""),
  createdAt: String(row.created_at ?? ""),
});

export const decisionOf = (row: Row): StoredDecisionRow => ({
  id: String(row.id),
  userId: String(row.user_id ?? LOCAL_USER_ID),
  taxYear: Number(row.tax_year),
  decisionKey: String(row.decision_key),
  decision: parseJsonSafe(row.decision, row.decision),
  rationale: String(row.rationale ?? ""),
  supportingFactKeys: parseJsonSafe<string[]>(row.supporting_fact_keys, []),
  confidence: String(row.confidence ?? "high") as AIDecisionRow["confidence"],
  dissentingConsiderations: null,
  authorityCitations: parseJsonSafe(row.authority_citations, null),
  sourceNote: String(row.source_note ?? ""),
  createdAt: String(row.created_at ?? ""),
  verdict: row.verdict == null ? null : (String(row.verdict) as AIDecisionRow["verdict"]),
  verdictReason: row.verdict_reason == null ? null : String(row.verdict_reason),
  verdictAt: row.verdict_at == null ? null : String(row.verdict_at),
  latestReviewRunId: row.latest_review_run_id == null ? null : String(row.latest_review_run_id),
});

export const questionOf = (row: Row): OpenQuestionRecord => ({
  id: String(row.id),
  filingId: String(row.filing_id),
  status: String(row.status),
  question: String(row.question),
  context: row.context == null ? null : String(row.context),
  decisionId: row.decision_id == null ? null : String(row.decision_id),
  createdAt: String(row.created_at ?? ""),
  resolvedAt: row.resolved_at == null ? null : String(row.resolved_at),
});

export const actionOf = (row: Row): RequestedActionRecord => ({
  id: String(row.id),
  filingId: String(row.filing_id),
  taxYear: Number(row.tax_year),
  conversation: String(row.conversation) === "deductions" ? "deductions" : "return",
  kind: String(row.kind) as RequestedActionRecord["kind"],
  title: String(row.title),
  detail: row.detail == null ? null : String(row.detail),
  documentType: row.document_type == null ? null : String(row.document_type),
  status: String(row.status),
  createdAt: String(row.created_at ?? ""),
});

export const documentOf = (row: Row): UserDocumentRecord => ({
  id: String(row.id),
  filingId: String(row.filing_id),
  category: String(row.category) as UserDocumentRecord["category"],
  filename: String(row.filename),
  storagePath: String(row.storage_path),
  sizeBytes: Number(row.size_bytes ?? 0),
  mimeType: String(row.mime_type ?? "application/pdf"),
  createdAt: String(row.created_at ?? ""),
  formId: parseJsonSafe<{ formId?: string } | null>(row.metadata, null)?.formId ?? null,
});

export const reviewRunOf = (run: Row, stepRows: Row[]): ReviewRunRecord => ({
  id: String(run.id),
  decisionId: String(run.decision_id),
  status: String(run.status),
  finalVerdict: run.final_verdict == null ? null : String(run.final_verdict),
  iterationCount: Number(run.iteration_count ?? 1),
  durationMs: Number(run.duration_ms ?? 0),
  startedAt: String(run.started_at ?? ""),
  steps: stepRows.map((step) => ({
    id: String(step.id),
    iteration: Number(step.iteration ?? 1),
    stepKind: String(step.step_kind),
    input: parseJsonSafe(step.input_json, null),
    output: parseJsonSafe(step.output_json, null),
    durationMs: Number(step.duration_ms ?? 0),
  })),
});
