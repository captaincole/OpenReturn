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
import { deleteFilingBlobs } from "../../../cade/src/mastra/db/blobStore";
import { createOwnerFiling, deleteFilingCascade } from "../../../cade/src/mastra/db/filings";
import { resolveUploads } from "../../../cade/src/mastra/db/requestedActions";
import { createDocument } from "../../../cade/src/mastra/db/userDocuments";
import type { AIDecisionRow, TaxFactRow } from "../../../engine/src/facts/rows";
import { alexScenario } from "../../../engine/tests/scenarios/alex/index";
import type { DesktopKernel, Jurisdiction, ProviderId } from "../kernel/types";
import { forgetFactDeletions } from "./draftStatus";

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

/* The demo user's returns are told apart by their owner's email. */
const DEMO_EMAIL_DOMAIN = "@demo.desktop.local";
const DEMO_RETURN_TITLE = "Alex Morales";

/** Rows seeded before the demo user existed carry the old "(Sample)" title. */
function isDemoOwner(email: string, title: string): boolean {
  return email.endsWith(DEMO_EMAIL_DOMAIN) || title.endsWith("(Sample)");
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

export type ReasoningEffort = "" | "low" | "medium" | "high";

export interface DesktopSettings {
  provider: ProviderId;
  model: string;
  judgeProvider: ProviderId;
  judgeModel: string;
  /** An Ollama server, on this computer or on the network. Ends in /v1. */
  ollamaUrl: string;
  /** Any other server that speaks the OpenAI chat completions API. Ends in /v1. */
  customUrl: string;
  /** Sent as `reasoning_effort` to Ollama and custom servers; "" sends nothing. */
  reasoningEffort: ReasoningEffort;
  /** Search the federal law library when a question asks for the statute. */
  lawFederalOn: boolean;
  /** Search California's law library when a question asks for the statute. */
  lawCaOn: boolean;
  theme: "light" | "dark" | "system";
  /** The startup key screen was completed. */
  setupDone: boolean;
}

export const DEFAULT_DESKTOP_SETTINGS: DesktopSettings = {
  provider: "anthropic",
  model: "claude-haiku-5-5",
  judgeProvider: "anthropic",
  judgeModel: "claude-haiku-5-5",
  ollamaUrl: "http://127.0.0.1:11434/v1",
  customUrl: "",
  reasoningEffort: "",
  lawFederalOn: true,
  lawCaOn: true,
  theme: "system",
  setupDone: false,
};

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function jurisdictionsOf(rawLog: unknown): Jurisdiction[] {
  const log = parseJsonSafe<{ jurisdictions?: Jurisdiction[] } | null>(rawLog, null);
  return Array.isArray(log?.jurisdictions) && log.jurisdictions.length > 0
    ? log.jurisdictions
    : ["federal", "CA"];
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

  private owners = new Map<string, string>();

  /* The local user who owns a filing: Cade's tools find a return by its owner (requireUserContext). */
  async owner(filingId: string): Promise<string> {
    const cached = this.owners.get(filingId);
    if (cached) return cached;
    const rows = await this.kernel.db.query(
      `SELECT user_id FROM filing_members WHERE filing_id = ? AND role = 'owner' AND revoked_at IS NULL`,
      [filingId],
    );
    if (rows.length === 0) throw new Error(`No owner for filing ${filingId}`);
    const userId = String(rows[0].user_id);
    this.owners.set(filingId, userId);
    return userId;
  }

  async listFilings(): Promise<FilingRecord[]> {
    const rows = await this.kernel.db.query(
      `SELECT f.id, f.tax_year, f.status, f.created_at, u.id AS user_id, u.display_name, u.email
       FROM filings f
       JOIN filing_members m ON m.filing_id = f.id AND m.role = 'owner' AND m.revoked_at IS NULL
       JOIN users u ON u.id = m.user_id
       ORDER BY f.tax_year DESC, f.created_at DESC`,
    );
    return rows.map((row) => ({
      id: String(row.id),
      ownerId: String(row.user_id),
      taxYear: Number(row.tax_year),
      title: String(row.display_name ?? `${row.tax_year} Return`),
      status: String(row.status ?? "draft"),
      createdAt: String(row.created_at ?? ""),
      demo: isDemoOwner(String(row.email ?? ""), String(row.display_name ?? "")),
    }));
  }

  /*
   * Cade keeps one owner filing per person per year, so each return on this computer has
   * its own local user: the sample return and the person's own return can sit side by side.
   */
  async createFiling(taxYear: number, title: string, demo = false): Promise<FilingRecord> {
    const id = crypto.randomUUID();
    const ownerId = `local-${id}`;
    await this.kernel.db.execute(`INSERT INTO users (id, email, display_name) VALUES (?, ?, ?)`, [
      ownerId,
      `${ownerId}${demo ? DEMO_EMAIL_DOMAIN : "@desktop.local"}`,
      title,
    ]);
    await createOwnerFiling({ filingId: id, userId: ownerId, taxYear });
    this.owners.set(id, ownerId);
    return {
      id,
      ownerId,
      taxYear,
      title,
      status: "draft",
      createdAt: new Date().toISOString(),
      demo,
    };
  }

  /* Cade's delete route: the blob folder, the SQL cascade, both conversation threads. */
  async deleteFiling(filingId: string): Promise<void> {
    const ownerId = await this.owner(filingId).catch(() => null);
    await deleteFilingBlobs(filingId);
    await deleteFilingCascade(filingId);
    await forgetFactDeletions(filingId);
    await this.kernel.db.execute(`DELETE FROM desktop_threads WHERE filing_id = ?`, [filingId]);
    if (ownerId) await this.kernel.db.execute(`DELETE FROM users WHERE id = ?`, [ownerId]);
    this.owners.delete(filingId);
  }

  /** Seeds the real Alex Morales 2025 golden scenario into app.db for immediate desktop exploration. */
  async seedAlexDemoFiling(): Promise<FilingRecord> {
    const filing = await this.createFiling(2025, `${DEMO_RETURN_TITLE} 2025 Return`, true);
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
      demo: isDemoOwner(String(row.email ?? ""), String(row.display_name ?? "")),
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
        await this.owner(filingId),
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
      demo: isDemoOwner(String(row.email ?? ""), String(row.display_name ?? "")),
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
        await this.owner(filingId),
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
        await this.owner(filingId),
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
    steps: Array<{
      iteration: number;
      stepKind: string;
      input: unknown;
      output: unknown;
      durationMs: number;
    }>;
  }): Promise<string> {
    const runId = makeId("rev");
    await this.kernel.db.execute(
      `INSERT INTO review_runs (id, decision_id, user_id, filing_id, status, final_verdict, iteration_count, duration_ms)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        runId,
        args.decisionId,
        await this.owner(args.filingId),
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
          await this.owner(args.filingId),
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
        steps: stepRows.map((step) => ({
          id: String(step.id),
          iteration: Number(step.iteration ?? 1),
          stepKind: String(step.step_kind),
          input: parseJsonSafe(step.input_json, null),
          output: parseJsonSafe(step.output_json, null),
          durationMs: Number(step.duration_ms ?? 0),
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
      [id, await this.owner(filingId), filingId, question, context ?? null, decisionId ?? null],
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
      conversation: String(row.conversation) === "deductions" ? "deductions" : "return",
      kind: String(row.kind) as RequestedActionRecord["kind"],
      title: String(row.title),
      detail: row.detail == null ? null : String(row.detail),
      documentType: row.document_type == null ? null : String(row.document_type),
      status: String(row.status),
      createdAt: String(row.created_at ?? ""),
      demo: isDemoOwner(String(row.email ?? ""), String(row.display_name ?? "")),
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
        await this.owner(args.filingId),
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

  /* The card names the document that came through it, so only that card closes when Cade reads it. */
  async markActionProcessing(actionId: string, documentId: string): Promise<void> {
    await this.kernel.db.execute(
      `UPDATE requested_actions SET status = 'processing', resolved_document_id = ? WHERE id = ?`,
      [documentId, actionId],
    );
  }

  async setRequestedActionStatus(
    actionId: string,
    status: "resolved" | "dismissed" | "skipped",
  ): Promise<void> {
    await this.kernel.db.execute(
      `UPDATE requested_actions SET status = ?, resolved_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = ?`,
      [status, actionId],
    );
  }

  async listDocuments(filingId: string): Promise<UserDocumentRecord[]> {
    const rows = await this.kernel.db.query(
      `SELECT id, filing_id, category, filename, storage_path, size_bytes, mime_type, created_at, metadata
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
      formId: parseJsonSafe<{ formId?: string } | null>(row.metadata, null)?.formId ?? null,
      demo: isDemoOwner(String(row.email ?? ""), String(row.display_name ?? "")),
    }));
  }

  /* Cade's createDocument: the web app's storage path and row, so Cade's tools find the upload. */
  async saveUserDocument(args: {
    filingId: string;
    category: "drafts" | "finals" | "uploads";
    filename: string;
    mimeType: string;
    bytes: Uint8Array;
    /** For a draft: the form it is, stored as Cade stores it. */
    draftOf?: { formId: string; taxYear: number };
  }): Promise<UserDocumentRecord> {
    const dot = args.filename.lastIndexOf(".");
    const extension = dot > 0 ? args.filename.slice(dot + 1).toLowerCase() : "bin";
    const slug =
      (dot > 0 ? args.filename.slice(0, dot) : args.filename)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "") || "document";
    const { id, storagePath } = await createDocument({
      userId: await this.owner(args.filingId),
      filingId: args.filingId,
      category: args.category,
      filename: args.filename,
      storageSlug: slug,
      extension,
      bytes: args.bytes,
      mimeType: args.mimeType,
      metadata: args.draftOf ? { ...args.draftOf } : undefined,
    });
    return {
      id,
      filingId: args.filingId,
      category: args.category,
      filename: args.filename,
      storagePath,
      sizeBytes: args.bytes.byteLength,
      mimeType: args.mimeType,
      createdAt: new Date().toISOString(),
      formId: args.draftOf?.formId ?? null,
    };
  }

  /* Ask threads in Cade's tables; a turn's jurisdictions live in its log_json, as Cade stores them. */
  async listAskThreads(): Promise<AskThreadRecord[]> {
    const rows = await this.kernel.db.query(
      `SELECT t.id, t.title, t.created_at,
              (SELECT log_json FROM ask_turns WHERE thread_id = t.id ORDER BY turn_index DESC LIMIT 1) AS last_log
       FROM ask_threads t WHERE t.user_id = ? ORDER BY t.created_at DESC`,
      [LOCAL_USER_ID],
    );
    return rows.map((row) => ({
      id: String(row.id),
      title: String(row.title),
      jurisdictions: jurisdictionsOf(row.last_log),
      createdAt: String(row.created_at ?? ""),
      demo: isDemoOwner(String(row.email ?? ""), String(row.display_name ?? "")),
    }));
  }

  async createAskThread(title: string, jurisdictions: Jurisdiction[]): Promise<AskThreadRecord> {
    const id = crypto.randomUUID();
    await this.kernel.db.execute(`INSERT INTO ask_threads (id, user_id, title) VALUES (?, ?, ?)`, [
      id,
      LOCAL_USER_ID,
      title.slice(0, 80),
    ]);
    return { id, title: title.slice(0, 80), jurisdictions, createdAt: new Date().toISOString() };
  }

  async listAskTurns(threadId: string): Promise<AskTurnRecord[]> {
    const rows = await this.kernel.db.query(
      `SELECT id, thread_id, turn_index, question, status, answer, coverage,
              citations_json, log_json, duration_ms, created_at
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
      jurisdictions: jurisdictionsOf(row.log_json),
      durationMs: Number(row.duration_ms ?? 0),
      createdAt: String(row.created_at ?? ""),
      demo: isDemoOwner(String(row.email ?? ""), String(row.display_name ?? "")),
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
    const id = crypto.randomUUID();
    const log =
      turn.log && typeof turn.log === "object"
        ? { ...turn.log, jurisdictions: turn.jurisdictions }
        : { jurisdictions: turn.jurisdictions };
    await this.kernel.db.execute(
      `INSERT INTO ask_turns (
         id, thread_id, user_id, turn_index, question, status, answer, coverage,
         citations_json, log_json, duration_ms, completed_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, strftime('%Y-%m-%dT%H:%M:%fZ','now'))`,
      [
        id,
        turn.threadId,
        LOCAL_USER_ID,
        turn.turnIndex,
        turn.question,
        turn.status,
        turn.answer,
        turn.coverage,
        JSON.stringify(turn.citations),
        JSON.stringify(log),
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
      `INSERT INTO prior_year_ingest_runs (id, user_id, filing_id, document_id, filename, status, stage, page_count)
       VALUES (?, ?, ?, ?, ?, 'running', ?, ?)`,
      [
        id,
        await this.owner(args.filingId),
        args.filingId,
        args.documentId,
        args.filename,
        args.stage,
        args.pageCount,
      ],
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
    const priorRow = existingFacts.find((fact) => fact.key === PRIOR_YEAR_RETURN_KEYS.form1040);
    if (!priorRow || !priorRow.value || typeof priorRow.value !== "object") {
      return {
        recorded: [],
        skipped: [{ key: "prior_year_return", reason: "no prior-year 1040 ingested" }],
      };
    }

    const form1040 = priorRow.value as PriorYearForm1040FactValue;
    const existingFactKeys = new Set(existingFacts.map((fact) => fact.key));
    const existingDecisionKeys = new Set(existingDecisions.map((decision) => decision.decisionKey));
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
        if (form1040.address.apt)
          await writeFact("identity", "identity.address.apt", form1040.address.apt);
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
    await resolveUploads(
      { filingId: args.filingId, userId: await this.owner(args.filingId) },
      args.attachmentFactKey,
    );
    return doc;
  }

  async loadSettings(): Promise<DesktopSettings> {
    const rows = await this.kernel.db.query(`SELECT key, value FROM desktop_settings`);
    const saved = new Map(rows.map((row) => [String(row.key), String(row.value)]));
    const text = <K extends keyof DesktopSettings>(key: K): DesktopSettings[K] =>
      (saved.get(key) as DesktopSettings[K] | undefined) ?? DEFAULT_DESKTOP_SETTINGS[key];
    const flag = (key: "lawFederalOn" | "lawCaOn" | "setupDone"): boolean =>
      saved.has(key) ? saved.get(key) === "true" : DEFAULT_DESKTOP_SETTINGS[key];
    return {
      provider: text("provider"),
      model: text("model"),
      judgeProvider: text("judgeProvider"),
      judgeModel: text("judgeModel"),
      ollamaUrl: text("ollamaUrl"),
      customUrl: text("customUrl"),
      reasoningEffort: text("reasoningEffort"),
      lawFederalOn: flag("lawFederalOn"),
      lawCaOn: flag("lawCaOn"),
      theme: text("theme"),
      setupDone: flag("setupDone"),
    };
  }

  async saveSettings(settings: DesktopSettings): Promise<void> {
    for (const [key, value] of Object.entries(settings)) {
      await this.kernel.db.execute(
        `INSERT INTO desktop_settings (key, value) VALUES (?, ?)
         ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
        [key, String(value)],
      );
    }
  }
}
