/*
 * Single-user local filing & workspace store over DesktopKernel.db.
 * Auth, passwords, sessions, and multi-user RLS are completely stripped out:
 * one local user owns their SQLite app.db on their own machine.
 */

import {
  makeDependentFactKey,
  PRIOR_YEAR_RETURN_KEYS,
  type PriorYearForm1040FactValue,
} from "@openreturn/engine/facts";
import type { AIDecisionRow, TaxFactRow } from "../../../engine/src/facts/rows";
import { alexScenario } from "../../../engine/tests/scenarios/alex/index";
import type { DesktopKernel, Jurisdiction, ProviderId } from "../kernel/types";

export const LOCAL_USER_ID = "local";

export interface FilingRecord {
  id: string;
  taxYear: number;
  title: string;
  status: string;
  createdAt: string;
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
  jurisdictions: Jurisdiction[];
  createdAt: string;
}

export interface AskTurnRecord {
  id: string;
  threadId: string;
  turnIndex: number;
  question: string;
  status: string;
  answer: string | null;
  coverage: "covered" | "partial" | "not_covered" | null;
  citations: Array<{ blockId: string; quote: string; citation: string }>;
  jurisdictions: Jurisdiction[];
  durationMs: number;
  createdAt: string;
}

export interface PriorYearRunRecord {
  id: string;
  filingId: string;
  documentId: string;
  filename: string;
  status: "running" | "completed" | "failed";
  stage: string | null;
  pageCount: number;
  formsDetected: string[];
  factsWritten: string[];
  warnings: string[];
  error: string | null;
  startedAt: string;
  durationMs: number;
}

export interface DesktopSettings {
  provider: ProviderId;
  model: string;
  judgeProvider: ProviderId;
  judgeModel: string;
  ollamaUrl: string;
  theme: "light" | "dark" | "system";
}

export const DEFAULT_DESKTOP_SETTINGS: DesktopSettings = {
  provider: "anthropic",
  model: "claude-sonnet-4-6",
  judgeProvider: "anthropic",
  judgeModel: "claude-haiku-4-5",
  ollamaUrl: "http://127.0.0.1:11434/v1",
  theme: "system",
};

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function parseJsonSafe<T>(raw: unknown, fallback: T): T {
  if (raw == null || raw === "") return fallback;
  try {
    return JSON.parse(String(raw)) as T;
  } catch {
    return fallback;
  }
}

export class FilingStore {
  constructor(private readonly kernel: DesktopKernel) {}

  async listFilings(): Promise<FilingRecord[]> {
    const rows = await this.kernel.db.query(
      `SELECT id, tax_year, title, status, created_at FROM filings ORDER BY tax_year DESC, created_at DESC`,
    );
    return rows.map((row) => ({
      id: String(row.id),
      taxYear: Number(row.tax_year),
      title: String(row.title ?? `${row.tax_year} Return`),
      status: String(row.status ?? "draft"),
      createdAt: String(row.created_at ?? ""),
    }));
  }

  async createFiling(taxYear: number, title: string): Promise<FilingRecord> {
    const id = makeId(`filing-${taxYear}`);
    await this.kernel.db.execute(
      `INSERT INTO filings (id, tax_year, title, status) VALUES (?, ?, ?, 'draft')`,
      [id, taxYear, title],
    );
    return { id, taxYear, title, status: "draft", createdAt: new Date().toISOString() };
  }

  async deleteFiling(filingId: string): Promise<void> {
    await this.kernel.db.execute(`DELETE FROM filings WHERE id = ?`, [filingId]);
  }

  /** Seeds the real Alex Morales 2025 golden scenario into app.db for immediate desktop exploration. */
  async seedAlexDemoFiling(): Promise<FilingRecord> {
    const filing = await this.createFiling(2025, "2025 Return — Alex Morales (Sample)");
    for (const fact of alexScenario.facts) {
      await this.recordFact(filing.id, filing.taxYear, {
        category: fact.category,
        key: fact.key,
        value: fact.value,
        sourceNote: fact.sourceNote ?? "Sample W-2 / intake fact",
      });
    }
    for (const decision of alexScenario.decisions) {
      await this.recordDecision(filing.id, filing.taxYear, {
        decisionKey: decision.decisionKey,
        decision: decision.decision,
        rationale: decision.rationale,
        supportingFactKeys: decision.supportingFactKeys ?? [],
        confidence: decision.confidence ?? "high",
        sourceNote: decision.sourceNote ?? "Initial scoping",
        verdict: "supported",
        verdictReason: "Verified against 2025 IRS Form 1040 & FTB 540 filing rules.",
      });
    }
    return filing;
  }

  async listFacts(filingId: string): Promise<TaxFactRow[]> {
    const rows = await this.kernel.db.query(
      `SELECT id, user_id, tax_year, category, fact_key, fact_value, source_note, created_at
       FROM tax_facts WHERE filing_id = ? ORDER BY created_at DESC, rowid DESC`,
      [filingId],
    );
    return rows.map((row) => ({
      id: String(row.id),
      userId: String(row.user_id ?? LOCAL_USER_ID),
      taxYear: Number(row.tax_year),
      category: String(row.category),
      key: String(row.fact_key),
      value: parseJsonSafe(row.fact_value, row.fact_value),
      sourceNote: String(row.source_note ?? ""),
      createdAt: String(row.created_at ?? ""),
    }));
  }

  async recordFact(
    filingId: string,
    taxYear: number,
    input: { category: string; key: string; value: unknown; sourceNote: string },
  ): Promise<string> {
    const id = makeId("fact");
    await this.kernel.db.execute(
      `INSERT INTO tax_facts (id, user_id, filing_id, tax_year, category, fact_key, fact_value, source_note)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        LOCAL_USER_ID,
        filingId,
        taxYear,
        input.category,
        input.key,
        JSON.stringify(input.value),
        input.sourceNote,
      ],
    );
    return id;
  }

  async deleteFact(factId: string): Promise<void> {
    await this.kernel.db.execute(`DELETE FROM tax_facts WHERE id = ?`, [factId]);
  }

  async listAssumptions(filingId: string): Promise<TaxFactRow[]> {
    const rows = await this.kernel.db.query(
      `SELECT id, user_id, tax_year, category, fact_key, fact_value, source_note, created_at
       FROM assumptions WHERE filing_id = ? ORDER BY created_at DESC, rowid DESC`,
      [filingId],
    );
    return rows.map((row) => ({
      id: String(row.id),
      userId: String(row.user_id ?? LOCAL_USER_ID),
      taxYear: Number(row.tax_year),
      category: String(row.category),
      key: String(row.fact_key),
      value: parseJsonSafe(row.fact_value, row.fact_value),
      sourceNote: String(row.source_note ?? ""),
      createdAt: String(row.created_at ?? ""),
    }));
  }

  async recordAssumption(
    filingId: string,
    taxYear: number,
    input: { category: string; key: string; value: unknown; sourceNote: string },
  ): Promise<string> {
    const id = makeId("asmp");
    await this.kernel.db.execute(
      `INSERT INTO assumptions (id, user_id, filing_id, tax_year, category, fact_key, fact_value, source_note)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        LOCAL_USER_ID,
        filingId,
        taxYear,
        input.category,
        input.key,
        JSON.stringify(input.value),
        input.sourceNote,
      ],
    );
    return id;
  }

  async listDecisions(filingId: string): Promise<StoredDecisionRow[]> {
    const rows = await this.kernel.db.query(
      `SELECT id, user_id, tax_year, decision_key, decision, rationale, supporting_fact_keys,
              confidence, source_note, created_at, verdict, verdict_reason, verdict_at, latest_review_run_id
       FROM ai_decisions WHERE filing_id = ? ORDER BY created_at DESC, rowid DESC`,
      [filingId],
    );
    return rows.map((row) => ({
      id: String(row.id),
      userId: String(row.user_id ?? LOCAL_USER_ID),
      taxYear: Number(row.tax_year),
      decisionKey: String(row.decision_key),
      decision: parseJsonSafe(row.decision, row.decision),
      rationale: String(row.rationale ?? ""),
      supportingFactKeys: parseJsonSafe<string[]>(row.supporting_fact_keys, []),
      confidence: String(row.confidence ?? "high") as AIDecisionRow["confidence"],
      dissentingConsiderations: null,
      authorityCitations: null,
      sourceNote: String(row.source_note ?? ""),
      createdAt: String(row.created_at ?? ""),
      verdict: row.verdict == null ? null : (String(row.verdict) as AIDecisionRow["verdict"]),
      verdictReason: row.verdict_reason == null ? null : String(row.verdict_reason),
      verdictAt: row.verdict_at == null ? null : String(row.verdict_at),
      latestReviewRunId: row.latest_review_run_id == null ? null : String(row.latest_review_run_id),
    }));
  }

  async recordDecision(
    filingId: string,
    taxYear: number,
    input: {
      decisionKey: string;
      decision: unknown;
      rationale: string;
      supportingFactKeys?: string[];
      confidence?: string;
      sourceNote?: string;
      verdict?: string | null;
      verdictReason?: string | null;
    },
  ): Promise<string> {
    const id = makeId("dec");
    await this.kernel.db.execute(
      `INSERT INTO ai_decisions (
         id, user_id, filing_id, tax_year, decision_key, decision, rationale,
         supporting_fact_keys, confidence, source_note, verdict, verdict_reason
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        LOCAL_USER_ID,
        filingId,
        taxYear,
        input.decisionKey,
        JSON.stringify(input.decision),
        input.rationale,
        JSON.stringify(input.supportingFactKeys ?? []),
        input.confidence ?? "high",
        input.sourceNote ?? "Cade CPA decision",
        input.verdict ?? null,
        input.verdictReason ?? null,
      ],
    );
    return id;
  }

  async setDecisionVerdict(
    decisionId: string,
    verdict: string,
    reason: string,
    reviewRunId: string | null,
  ): Promise<void> {
    await this.kernel.db.execute(
      `UPDATE ai_decisions
       SET verdict = ?, verdict_reason = ?, latest_review_run_id = ?, verdict_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
       WHERE id = ?`,
      [verdict, reason, reviewRunId, decisionId],
    );
  }

  async saveReviewRun(args: {
    filingId: string;
    decisionId: string;
    status: "completed" | "failed";
    finalVerdict: string;
    durationMs: number;
    steps: Array<{ iteration: number; stepKind: string; input: unknown; output: unknown; durationMs: number }>;
  }): Promise<string> {
    const runId = makeId("rev");
    await this.kernel.db.execute(
      `INSERT INTO review_runs (id, decision_id, user_id, filing_id, status, final_verdict, iteration_count, duration_ms)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        runId,
        args.decisionId,
        LOCAL_USER_ID,
        args.filingId,
        args.status,
        args.finalVerdict,
        1,
        Math.round(args.durationMs),
      ],
    );
    for (const step of args.steps) {
      await this.kernel.db.execute(
        `INSERT INTO review_run_steps (id, run_id, user_id, filing_id, iteration, step_kind, input_json, output_json, duration_ms)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          makeId("rstep"),
          runId,
          LOCAL_USER_ID,
          args.filingId,
          step.iteration,
          step.stepKind,
          JSON.stringify(step.input),
          JSON.stringify(step.output),
          Math.round(step.durationMs),
        ],
      );
    }
    return runId;
  }

  async getReviewRuns(decisionId: string): Promise<ReviewRunRecord[]> {
    const runs = await this.kernel.db.query(
      `SELECT id, decision_id, status, final_verdict, iteration_count, duration_ms, started_at
       FROM review_runs WHERE decision_id = ? ORDER BY started_at DESC`,
      [decisionId],
    );
    const out: ReviewRunRecord[] = [];
    for (const run of runs) {
      const runId = String(run.id);
      const stepRows = await this.kernel.db.query(
        `SELECT id, iteration, step_kind, input_json, output_json, duration_ms
         FROM review_run_steps WHERE run_id = ? ORDER BY rowid ASC`,
        [runId],
      );
      out.push({
        id: runId,
        decisionId: String(run.decision_id),
        status: String(run.status),
        finalVerdict: run.final_verdict == null ? null : String(run.final_verdict),
        iterationCount: Number(run.iteration_count ?? 1),
        durationMs: Number(run.duration_ms ?? 0),
        startedAt: String(run.started_at ?? ""),
        steps: stepRows.map((s) => ({
          id: String(s.id),
          iteration: Number(s.iteration ?? 1),
          stepKind: String(s.step_kind),
          input: parseJsonSafe(s.input_json, null),
          output: parseJsonSafe(s.output_json, null),
          durationMs: Number(s.duration_ms ?? 0),
        })),
      });
    }
    return out;
  }

  async listOpenQuestions(filingId: string): Promise<OpenQuestionRecord[]> {
    const rows = await this.kernel.db.query(
      `SELECT id, filing_id, status, question, context, decision_id, created_at, resolved_at
       FROM open_questions WHERE filing_id = ? ORDER BY created_at DESC`,
      [filingId],
    );
    return rows.map((row) => ({
      id: String(row.id),
      filingId: String(row.filing_id),
      status: String(row.status),
      question: String(row.question),
      context: row.context == null ? null : String(row.context),
      decisionId: row.decision_id == null ? null : String(row.decision_id),
      createdAt: String(row.created_at ?? ""),
      resolvedAt: row.resolved_at == null ? null : String(row.resolved_at),
    }));
  }

  async addOpenQuestion(
    filingId: string,
    question: string,
    context?: string,
    decisionId?: string,
  ): Promise<string> {
    const id = makeId("oq");
    await this.kernel.db.execute(
      `INSERT INTO open_questions (id, user_id, filing_id, question, context, decision_id)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [id, LOCAL_USER_ID, filingId, question, context ?? null, decisionId ?? null],
    );
    return id;
  }

  async resolveOpenQuestion(questionId: string): Promise<void> {
    await this.kernel.db.execute(
      `UPDATE open_questions SET status = 'resolved', resolved_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = ?`,
      [questionId],
    );
  }

  async listRequestedActions(filingId: string): Promise<RequestedActionRecord[]> {
    const rows = await this.kernel.db.query(
      `SELECT id, filing_id, tax_year, conversation, kind, title, detail, document_type, status, created_at
       FROM requested_actions WHERE filing_id = ? ORDER BY created_at DESC`,
      [filingId],
    );
    return rows.map((row) => ({
      id: String(row.id),
      filingId: String(row.filing_id),
      taxYear: Number(row.tax_year),
      conversation: (String(row.conversation) === "deductions" ? "deductions" : "return"),
      kind: String(row.kind) as RequestedActionRecord["kind"],
      title: String(row.title),
      detail: row.detail == null ? null : String(row.detail),
      documentType: row.document_type == null ? null : String(row.document_type),
      status: String(row.status),
      createdAt: String(row.created_at ?? ""),
    }));
  }

  async addRequestedAction(args: {
    filingId: string;
    taxYear: number;
    conversation: "return" | "deductions";
    kind: "upload" | "confirm" | "decide";
    title: string;
    detail?: string;
    documentType?: string;
  }): Promise<string> {
    const id = makeId("act");
    await this.kernel.db.execute(
      `INSERT INTO requested_actions (id, user_id, filing_id, tax_year, conversation, kind, title, detail, document_type)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        LOCAL_USER_ID,
        args.filingId,
        args.taxYear,
        args.conversation,
        args.kind,
        args.title,
        args.detail ?? null,
        args.documentType ?? null,
      ],
    );
    return id;
  }

  async setRequestedActionStatus(actionId: string, status: "resolved" | "dismissed"): Promise<void> {
    await this.kernel.db.execute(
      `UPDATE requested_actions SET status = ?, resolved_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = ?`,
      [status, actionId],
    );
  }

  async listDocuments(filingId: string): Promise<UserDocumentRecord[]> {
    const rows = await this.kernel.db.query(
      `SELECT id, filing_id, category, filename, storage_path, size_bytes, mime_type, created_at
       FROM user_documents WHERE filing_id = ? ORDER BY created_at DESC`,
      [filingId],
    );
    return rows.map((row) => ({
      id: String(row.id),
      filingId: String(row.filing_id),
      category: String(row.category) as UserDocumentRecord["category"],
      filename: String(row.filename),
      storagePath: String(row.storage_path),
      sizeBytes: Number(row.size_bytes ?? 0),
      mimeType: String(row.mime_type ?? "application/pdf"),
      createdAt: String(row.created_at ?? ""),
    }));
  }

  async saveUserDocument(args: {
    filingId: string;
    category: "drafts" | "finals" | "uploads";
    filename: string;
    mimeType: string;
    bytes: Uint8Array;
  }): Promise<UserDocumentRecord> {
    const id = makeId("doc");
    const safeName = args.filename.replace(/[^a-zA-Z0-9._-]+/g, "_");
    const storagePath = `${args.filingId}/${args.category}/${id}-${safeName}`;
    await this.kernel.blobs.saveBlob(storagePath, args.bytes);
    await this.kernel.db.execute(
      `INSERT INTO user_documents (id, user_id, filing_id, category, filename, storage_path, size_bytes, mime_type)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        LOCAL_USER_ID,
        args.filingId,
        args.category,
        args.filename,
        storagePath,
        args.bytes.byteLength,
        args.mimeType,
      ],
    );
    return {
      id,
      filingId: args.filingId,
      category: args.category,
      filename: args.filename,
      storagePath,
      sizeBytes: args.bytes.byteLength,
      mimeType: args.mimeType,
      createdAt: new Date().toISOString(),
    };
  }

  async listAskThreads(): Promise<AskThreadRecord[]> {
    const rows = await this.kernel.db.query(
      `SELECT id, title, jurisdictions_json, created_at FROM ask_threads ORDER BY created_at DESC`,
    );
    return rows.map((row) => ({
      id: String(row.id),
      title: String(row.title),
      jurisdictions: parseJsonSafe<Jurisdiction[]>(row.jurisdictions_json, ["federal", "CA"]),
      createdAt: String(row.created_at ?? ""),
    }));
  }

  async createAskThread(title: string, jurisdictions: Jurisdiction[]): Promise<AskThreadRecord> {
    const id = makeId("ask");
    await this.kernel.db.execute(
      `INSERT INTO ask_threads (id, title, jurisdictions_json) VALUES (?, ?, ?)`,
      [id, title.slice(0, 80), JSON.stringify(jurisdictions)],
    );
    return { id, title: title.slice(0, 80), jurisdictions, createdAt: new Date().toISOString() };
  }

  async listAskTurns(threadId: string): Promise<AskTurnRecord[]> {
    const rows = await this.kernel.db.query(
      `SELECT id, thread_id, turn_index, question, status, answer, coverage,
              citations_json, jurisdictions_json, duration_ms, created_at
       FROM ask_turns WHERE thread_id = ? ORDER BY turn_index ASC, created_at ASC`,
      [threadId],
    );
    return rows.map((row) => ({
      id: String(row.id),
      threadId: String(row.thread_id),
      turnIndex: Number(row.turn_index ?? 0),
      question: String(row.question),
      status: String(row.status),
      answer: row.answer == null ? null : String(row.answer),
      coverage: row.coverage == null ? null : (String(row.coverage) as AskTurnRecord["coverage"]),
      citations: parseJsonSafe(row.citations_json, []),
      jurisdictions: parseJsonSafe<Jurisdiction[]>(row.jurisdictions_json, ["federal", "CA"]),
      durationMs: Number(row.duration_ms ?? 0),
      createdAt: String(row.created_at ?? ""),
    }));
  }

  async saveAskTurn(turn: {
    threadId: string;
    turnIndex: number;
    question: string;
    status: "completed" | "failed";
    answer: string;
    coverage: "covered" | "partial" | "not_covered";
    citations: Array<{ blockId: string; quote: string; citation: string }>;
    jurisdictions: Jurisdiction[];
    log: unknown;
    durationMs: number;
  }): Promise<string> {
    const id = makeId("turn");
    await this.kernel.db.execute(
      `INSERT INTO ask_turns (
         id, thread_id, turn_index, question, status, answer, coverage,
         citations_json, jurisdictions_json, log_json, duration_ms
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        turn.threadId,
        turn.turnIndex,
        turn.question,
        turn.status,
        turn.answer,
        turn.coverage,
        JSON.stringify(turn.citations),
        JSON.stringify(turn.jurisdictions),
        JSON.stringify(turn.log),
        Math.round(turn.durationMs),
      ],
    );
    return id;
  }

  async listPriorYearRuns(filingId: string): Promise<PriorYearRunRecord[]> {
    const rows = await this.kernel.db.query(
      `SELECT id, filing_id, document_id, filename, status, stage, page_count,
              forms_detected_json, facts_written_json, warnings_json, error, started_at, duration_ms
       FROM prior_year_ingest_runs WHERE filing_id = ? ORDER BY started_at DESC`,
      [filingId],
    );
    return rows.map((row) => ({
      id: String(row.id),
      filingId: String(row.filing_id),
      documentId: String(row.document_id),
      filename: String(row.filename),
      status: String(row.status) as PriorYearRunRecord["status"],
      stage: row.stage == null ? null : String(row.stage),
      pageCount: Number(row.page_count ?? 0),
      formsDetected: parseJsonSafe<string[]>(row.forms_detected_json, []),
      factsWritten: parseJsonSafe<string[]>(row.facts_written_json, []),
      warnings: parseJsonSafe<string[]>(row.warnings_json, []),
      error: row.error == null ? null : String(row.error),
      startedAt: String(row.started_at ?? ""),
      durationMs: Number(row.duration_ms ?? 0),
    }));
  }

  async createPriorYearRun(args: {
    filingId: string;
    documentId: string;
    filename: string;
    pageCount: number;
    stage: string;
  }): Promise<string> {
    const id = makeId("pyrun");
    await this.kernel.db.execute(
      `INSERT INTO prior_year_ingest_runs (id, filing_id, document_id, filename, status, stage, page_count)
       VALUES (?, ?, ?, ?, 'running', ?, ?)`,
      [id, args.filingId, args.documentId, args.filename, args.stage, args.pageCount],
    );
    return id;
  }

  async finishPriorYearRun(args: {
    runId: string;
    status: "completed" | "failed";
    stage: string;
    formsDetected: string[];
    factsWritten: string[];
    warnings: string[];
    error: string | null;
    durationMs: number;
  }): Promise<void> {
    await this.kernel.db.execute(
      `UPDATE prior_year_ingest_runs
       SET status = ?, stage = ?, forms_detected_json = ?, facts_written_json = ?,
           warnings_json = ?, error = ?, duration_ms = ?, completed_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
       WHERE id = ?`,
      [
        args.status,
        args.stage,
        JSON.stringify(args.formsDetected),
        JSON.stringify(args.factsWritten),
        JSON.stringify(args.warnings),
        args.error,
        args.durationMs,
        args.runId,
      ],
    );
  }

  /**
   * Copies confirmed unchanged mutable fields (filing_status, address, occupation, name, dependents)
   * from an ingested 2024 Form 1040 into the active 2025 filing without overwriting existing 2025 facts.
   */
  async confirmPriorYearCarryforward(args: {
    filingId: string;
    taxYear: number;
    fields: Array<
      | "filing_status"
      | "address"
      | "taxpayer_occupation"
      | "spouse_occupation"
      | "taxpayer_name"
      | "spouse_name"
      | "dependents"
    >;
    overwrite?: boolean;
  }): Promise<{ recorded: string[]; skipped: Array<{ key: string; reason: string }> }> {
    const [existingFacts, existingDecisions] = await Promise.all([
      this.listFacts(args.filingId),
      this.listDecisions(args.filingId),
    ]);
    const priorRow = existingFacts.find((f) => f.key === PRIOR_YEAR_RETURN_KEYS.form1040);
    if (!priorRow || !priorRow.value || typeof priorRow.value !== "object") {
      return { recorded: [], skipped: [{ key: "prior_year_return", reason: "no prior-year 1040 ingested" }] };
    }

    const form1040 = priorRow.value as PriorYearForm1040FactValue;
    const existingFactKeys = new Set(existingFacts.map((f) => f.key));
    const existingDecisionKeys = new Set(existingDecisions.map((d) => d.decisionKey));
    const sourceNote = `Confirmed unchanged from ${form1040.returnYear ?? args.taxYear - 1} return`;
    const recorded: string[] = [];
    const skipped: Array<{ key: string; reason: string }> = [];

    const writeFact = async (category: string, key: string, value: unknown) => {
      if (value === undefined || value === null || value === "") return;
      if (!args.overwrite && existingFactKeys.has(key)) {
        skipped.push({ key, reason: "already recorded for current year" });
        return;
      }
      await this.recordFact(args.filingId, args.taxYear, { category, key, value, sourceNote });
      existingFactKeys.add(key);
      recorded.push(key);
    };

    for (const field of args.fields) {
      if (field === "filing_status" && form1040.filingStatus) {
        const decKey = "decisions.filing_status";
        if (!args.overwrite && existingDecisionKeys.has(decKey)) {
          skipped.push({ key: decKey, reason: "already recorded for current year" });
        } else {
          await this.recordDecision(args.filingId, args.taxYear, {
            decisionKey: decKey,
            decision: form1040.filingStatus,
            rationale: sourceNote,
            supportingFactKeys: [PRIOR_YEAR_RETURN_KEYS.form1040],
            sourceNote,
          });
          recorded.push(decKey);
        }
      } else if (field === "address" && form1040.address) {
        await writeFact("identity", "identity.address.street", form1040.address.street);
        if (form1040.address.apt) await writeFact("identity", "identity.address.apt", form1040.address.apt);
        await writeFact("identity", "identity.address.city", form1040.address.city);
        await writeFact("identity", "identity.address.state", form1040.address.state);
        await writeFact("identity", "identity.address.zip", form1040.address.zip);
      } else if (field === "taxpayer_occupation" && form1040.taxpayer?.occupation) {
        await writeFact("identity", "identity.occupation", form1040.taxpayer.occupation);
      } else if (field === "spouse_occupation" && form1040.spouse?.occupation) {
        await writeFact("identity", "identity.spouse.occupation", form1040.spouse.occupation);
      } else if (field === "taxpayer_name" && form1040.taxpayer) {
        await writeFact("identity", "identity.name.first", form1040.taxpayer.firstName);
        await writeFact("identity", "identity.name.last", form1040.taxpayer.lastName);
      } else if (field === "spouse_name" && form1040.spouse) {
        await writeFact("identity", "identity.spouse.name.first", form1040.spouse.firstName);
        await writeFact("identity", "identity.spouse.name.last", form1040.spouse.lastName);
      } else if (field === "dependents" && form1040.dependents) {
        for (const dep of form1040.dependents) {
          if (!dep.firstName || !dep.lastName || !dep.relationship) continue;
          const slug = `${dep.firstName}-${dep.lastName}`
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-|-$/g, "");
          const key = makeDependentFactKey(slug || "dependent");
          await writeFact("dependents", key, {
            firstName: dep.firstName,
            lastName: dep.lastName,
            relationship: dep.relationship,
            monthsLivedWithTaxpayer: 12,
          });
        }
      }
    }

    return { recorded, skipped };
  }

  /** Satisfies a required return attachment (`scenario.attachments`) with an uploaded document. */
  async attachDocumentToRequirement(args: {
    filingId: string;
    taxYear: number;
    attachmentFactKey: string;
    filename: string;
    mimeType: string;
    bytes: Uint8Array;
  }): Promise<UserDocumentRecord> {
    const doc = await this.saveUserDocument({
      filingId: args.filingId,
      category: "uploads",
      filename: args.filename,
      mimeType: args.mimeType,
      bytes: args.bytes,
    });
    await this.recordFact(args.filingId, args.taxYear, {
      category: "attachments",
      key: args.attachmentFactKey,
      value: { documentId: doc.id, filename: doc.filename },
      sourceNote: `Attached document: ${doc.filename}`,
    });
    return doc;
  }

  async loadSettings(): Promise<DesktopSettings> {
    const rows = await this.kernel.db.query(`SELECT key, value FROM desktop_settings`);
    const map = new Map(rows.map((r) => [String(r.key), String(r.value)]));
    return {
      provider: (map.get("provider") as ProviderId) ?? DEFAULT_DESKTOP_SETTINGS.provider,
      model: map.get("model") ?? DEFAULT_DESKTOP_SETTINGS.model,
      judgeProvider: (map.get("judgeProvider") as ProviderId) ?? DEFAULT_DESKTOP_SETTINGS.judgeProvider,
      judgeModel: map.get("judgeModel") ?? DEFAULT_DESKTOP_SETTINGS.judgeModel,
      ollamaUrl: map.get("ollamaUrl") ?? DEFAULT_DESKTOP_SETTINGS.ollamaUrl,
      theme: (map.get("theme") as DesktopSettings["theme"]) ?? DEFAULT_DESKTOP_SETTINGS.theme,
    };
  }

  async saveSettings(settings: DesktopSettings): Promise<void> {
    const entries: Array<[string, string]> = [
      ["provider", settings.provider],
      ["model", settings.model],
      ["judgeProvider", settings.judgeProvider],
      ["judgeModel", settings.judgeModel],
      ["ollamaUrl", settings.ollamaUrl],
      ["theme", settings.theme],
    ];
    for (const [key, value] of entries) {
      await this.kernel.db.execute(
        `INSERT INTO desktop_settings (key, value) VALUES (?, ?)
         ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
        [key, value],
      );
    }
  }
}
