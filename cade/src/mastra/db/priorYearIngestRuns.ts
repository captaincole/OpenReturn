import type { Row } from "@libsql/client";
import {
  asJson,
  asNumOrNull,
  asStr,
  asStrOrNull,
  ensureAppSchema,
  getAppDb,
  nowIso,
  type Scope,
} from "./appDb";

export type PriorYearRunStatus = "running" | "completed" | "failed";
export type PriorYearRunStage = "inspecting" | "triaging" | "extracting" | "saving";

export interface PriorYearIngestRunRow {
  id: string;
  userId: string;
  filingId: string;
  documentId: string;
  filename: string;
  status: PriorYearRunStatus;
  stage: PriorYearRunStage | null;
  pageCount: number | null;
  pagesTriaged: number | null;
  groupsTotal: number | null;
  groupsCompleted: number | null;
  formsDetected: string[];
  factsWritten: string[];
  warnings: string[];
  error: string | null;
  startedAt: string;
  completedAt: string | null;
  durationMs: number | null;
}

function rowToRun(row: Row): PriorYearIngestRunRow {
  return {
    id: asStr(row.id),
    userId: asStr(row.user_id),
    filingId: asStr(row.filing_id),
    documentId: asStr(row.document_id),
    filename: asStr(row.filename),
    status: asStr(row.status) as PriorYearRunStatus,
    stage: asStrOrNull(row.stage) as PriorYearRunStage | null,
    pageCount: asNumOrNull(row.page_count),
    pagesTriaged: asNumOrNull(row.pages_triaged),
    groupsTotal: asNumOrNull(row.groups_total),
    groupsCompleted: asNumOrNull(row.groups_completed),
    formsDetected: (asJson(row.forms_detected_json) as string[] | null) ?? [],
    factsWritten: (asJson(row.facts_written_json) as string[] | null) ?? [],
    warnings: (asJson(row.warnings_json) as string[] | null) ?? [],
    error: asStrOrNull(row.error),
    startedAt: asStr(row.started_at),
    completedAt: asStrOrNull(row.completed_at),
    durationMs: asNumOrNull(row.duration_ms),
  };
}

export async function createPriorYearRun(
  scope: Scope,
  input: { id?: string; documentId: string; filename: string },
): Promise<string> {
  await ensureAppSchema();
  const id = input.id ?? crypto.randomUUID();
  await getAppDb().execute({
    sql: `INSERT INTO prior_year_ingest_runs
            (id, user_id, filing_id, document_id, filename, status, stage, started_at)
          VALUES (?, ?, ?, ?, ?, 'running', 'inspecting', ?)`,
    args: [id, scope.userId, scope.filingId, input.documentId, input.filename, nowIso()],
  });
  return id;
}

export interface PriorYearProgressPatch {
  stage?: PriorYearRunStage;
  pageCount?: number;
  pagesTriaged?: number;
  groupsTotal?: number;
  groupsCompleted?: number;
  formsDetected?: string[];
}

export async function updatePriorYearProgress(
  scope: Scope,
  runId: string,
  patch: PriorYearProgressPatch,
): Promise<void> {
  await ensureAppSchema();
  const sets: string[] = [];
  const args: Array<string | number | null> = [];
  if (patch.stage !== undefined) {
    sets.push("stage = ?");
    args.push(patch.stage);
  }
  if (patch.pageCount !== undefined) {
    sets.push("page_count = ?");
    args.push(patch.pageCount);
  }
  if (patch.pagesTriaged !== undefined) {
    sets.push("pages_triaged = ?");
    args.push(patch.pagesTriaged);
  }
  if (patch.groupsTotal !== undefined) {
    sets.push("groups_total = ?");
    args.push(patch.groupsTotal);
  }
  if (patch.groupsCompleted !== undefined) {
    sets.push("groups_completed = ?");
    args.push(patch.groupsCompleted);
  }
  if (patch.formsDetected !== undefined) {
    sets.push("forms_detected_json = ?");
    args.push(JSON.stringify(patch.formsDetected));
  }
  if (sets.length === 0) return;
  args.push(runId, scope.filingId);
  await getAppDb().execute({
    sql: `UPDATE prior_year_ingest_runs SET ${sets.join(", ")} WHERE id = ? AND filing_id = ?`,
    args,
  });
}

export async function completePriorYearRun(
  scope: Scope,
  runId: string,
  result: {
    formsDetected: string[];
    factsWritten: string[];
    warnings: string[];
    durationMs: number;
  },
): Promise<void> {
  await ensureAppSchema();
  await getAppDb().execute({
    sql: `UPDATE prior_year_ingest_runs
          SET status = 'completed', stage = 'saving',
              forms_detected_json = ?, facts_written_json = ?, warnings_json = ?,
              completed_at = ?, duration_ms = ?
          WHERE id = ? AND filing_id = ?`,
    args: [
      JSON.stringify(result.formsDetected),
      JSON.stringify(result.factsWritten),
      JSON.stringify(result.warnings),
      nowIso(),
      result.durationMs,
      runId,
      scope.filingId,
    ],
  });
}

export async function failPriorYearRun(
  scope: Scope,
  runId: string,
  error: string,
  durationMs: number,
): Promise<void> {
  await ensureAppSchema();
  await getAppDb().execute({
    sql: `UPDATE prior_year_ingest_runs
          SET status = 'failed', error = ?, completed_at = ?, duration_ms = ?
          WHERE id = ? AND filing_id = ?`,
    args: [error.slice(0, 500), nowIso(), durationMs, runId, scope.filingId],
  });
}

export async function listPriorYearRuns(
  scope: Scope,
  limit = 10,
): Promise<PriorYearIngestRunRow[]> {
  await ensureAppSchema();
  const res = await getAppDb().execute({
    sql: `SELECT * FROM prior_year_ingest_runs
          WHERE filing_id = ? ORDER BY started_at DESC LIMIT ?`,
    args: [scope.filingId, limit],
  });
  return res.rows.map(rowToRun);
}

export async function getPriorYearRun(
  scope: Scope,
  runId: string,
): Promise<PriorYearIngestRunRow | null> {
  await ensureAppSchema();
  const res = await getAppDb().execute({
    sql: `SELECT * FROM prior_year_ingest_runs WHERE id = ? AND filing_id = ? LIMIT 1`,
    args: [runId, scope.filingId],
  });
  return res.rows[0] ? rowToRun(res.rows[0]) : null;
}
