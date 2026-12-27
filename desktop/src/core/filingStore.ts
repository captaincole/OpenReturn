/*
 * Single-user local filing & workspace store over DesktopKernel.db.
 * Auth, passwords, sessions, and multi-user RLS are completely stripped out:
 * one local user owns their SQLite app.db on their own machine.
 */

import { deleteFilingBlobs } from "../../../cade/src/db/blobStore";
import { createOwnerFiling, deleteFilingCascade } from "../../../cade/src/db/filings";
import { createDocument } from "../../../cade/src/db/userDocuments";
import { allowWork, stopWork } from "../../../cade/src/returnWork";
import { bindInterestAnswers } from "../../../cade/src/tools/core/interestAnswers";
import type { TaxFactRow } from "../../../engine/src/facts/rows";
import { alexScenario } from "../../../engine/tests/scenarios/alex/index";
import type { DesktopKernel } from "../kernel/types";
import { loadSettings, saveSettings, type DesktopSettings } from "./desktopSettings";
import { emptyReturn } from "./emptyReturn";
import {
  actionOf,
  decisionOf,
  documentOf,
  factOf,
  LOCAL_USER_ID,
  questionOf,
  reviewRunOf,
  type AskThreadRecord,
  type FilingRecord,
  type OpenQuestionRecord,
  type RequestedActionRecord,
  type ReviewRunRecord,
  type StoredDecisionRow,
  type UserDocumentRecord,
} from "./filingRecords";

export {
  DEFAULT_DESKTOP_SETTINGS,
  type DesktopSettings,
  type ReasoningEffort,
} from "./desktopSettings";
export {
  LOCAL_USER_ID,
  type AskThreadRecord,
  type FilingRecord,
  type OpenQuestionRecord,
  type RequestedActionRecord,
  type ReviewRunRecord,
  type StoredDecisionRow,
  type UserDocumentRecord,
} from "./filingRecords";

/* The demo user's returns are told apart by their owner's email. */
const DEMO_EMAIL_DOMAIN = "@demo.desktop.local";
/* A return that an eval made for one reading. No list shows it. */
const EVAL_EMAIL_DOMAIN = "@eval.desktop.local";
const OWN_EMAIL_DOMAIN = "@desktop.local";
const DOMAIN_OF = { you: OWN_EMAIL_DOMAIN, demo: DEMO_EMAIL_DOMAIN, eval: EVAL_EMAIL_DOMAIN };
const DEMO_RETURN_TITLE = "Alex Morales";

/*
 * The desktop's tables with rows of a return and no foreign key. desktop_fact_deletions is
 * after the facts: a trigger writes to it when they go.
 */
const DESKTOP_TABLES_OF_A_RETURN = [
  "desktop_fact_deletions",
  "desktop_threads",
  "shelf_uses",
  "shelf_fact_sources",
];

/** A name no other return has: "2025 Return", then "2025 Return (2)" and up. */
export function newReturnTitle(taxYear: number, returns: readonly FilingRecord[]): string {
  const taken = new Set(returns.map((filing) => filing.title));
  const titleOf = (count: number) =>
    count === 1 ? `${taxYear} Return` : `${taxYear} Return (${count})`;
  let number = returns.length + 1;
  while (taken.has(titleOf(number))) number += 1;
  return titleOf(number);
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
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
       JOIN users u ON u.id = m.user_id AND u.email NOT LIKE ?
       ORDER BY f.tax_year DESC, f.created_at DESC`,
      [`%${EVAL_EMAIL_DOMAIN}`],
    );
    return rows.map((row) => ({
      id: String(row.id),
      ownerId: String(row.user_id),
      taxYear: Number(row.tax_year),
      title: String(row.display_name ?? `${row.tax_year} Return`),
      status: String(row.status ?? "draft"),
      createdAt: String(row.created_at ?? ""),
      demo: String(row.email ?? "").endsWith(DEMO_EMAIL_DOMAIN),
    }));
  }

  /*
   * Cade keeps one owner filing per person per year, so each return on this computer has
   * its own local user: the sample return and the person's own return can sit side by side.
   */
  async createFiling(
    taxYear: number,
    title: string,
    whose: keyof typeof DOMAIN_OF = "you",
  ): Promise<FilingRecord> {
    const id = crypto.randomUUID();
    const ownerId = `local-${id}`;
    await this.kernel.db.execute(`INSERT INTO users (id, email, display_name) VALUES (?, ?, ?)`, [
      ownerId,
      `${ownerId}${DOMAIN_OF[whose]}`,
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
      demo: whose === "demo",
    };
  }

  /** An eval is reading a document: its hidden return is in the database until the reading ends. */
  async hasEvalReturns(): Promise<boolean> {
    const rows = await this.kernel.db.query(`SELECT 1 FROM users WHERE email LIKE ? LIMIT 1`, [
      `%${EVAL_EMAIL_DOMAIN}`,
    ]);
    return rows.length > 0;
  }

  /** Deletes the returns of an eval that the app's closing cut off. */
  async deleteEvalReturns(): Promise<void> {
    const rows = await this.kernel.db.query(
      `SELECT m.filing_id AS id FROM filing_members m JOIN users u ON u.id = m.user_id
        WHERE u.email LIKE ?`,
      [`%${EVAL_EMAIL_DOMAIN}`],
    );
    for (const row of rows) await this.deleteFiling(String(row.id));
  }

  /* A return's name is the name of its own local user (see createFiling). */
  async renameFiling(filingId: string, title: string): Promise<void> {
    await this.kernel.db.execute(`UPDATE users SET display_name = ? WHERE id = ?`, [
      title,
      await this.owner(filingId),
    ]);
  }

  /*
   * The database and the folder of files cannot change as one. The rows go first, all or none,
   * and an empty return stays in the list until its files are gone too: a delete that stops
   * halfway can be seen, and a second one finishes it.
   */
  async deleteFiling(filingId: string): Promise<void> {
    const ownerId = await this.owner(filingId).catch(() => null);
    if (!ownerId) return;
    const empty = await emptyReturn(this.kernel.db, filingId, ownerId);
    const desktopRows = DESKTOP_TABLES_OF_A_RETURN.map((table) => ({
      sql: `DELETE FROM ${table} WHERE filing_id = ?`,
      args: [filingId],
    }));
    stopWork(filingId);
    try {
      await deleteFilingCascade(filingId, [...desktopRows, ...empty]);
      await deleteFilingBlobs(filingId).catch((err: unknown) => {
        throw new Error(
          `Its answers and conversations are deleted, but not all of its files. Press “Delete this return” again to finish. (${err instanceof Error ? err.message : String(err)})`,
        );
      });
      await deleteFilingCascade(filingId, [
        ...desktopRows,
        { sql: `DELETE FROM users WHERE id = ?`, args: [ownerId] },
      ]);
    } catch (err) {
      allowWork(filingId);
      throw err;
    }
    this.owners.delete(filingId);
  }

  /** Seeds the real Alex Morales 2025 golden scenario into app.db for immediate desktop exploration. */
  async seedAlexDemoFiling(): Promise<FilingRecord> {
    const filing = await this.createFiling(2025, `${DEMO_RETURN_TITLE} 2025 Return`, "demo");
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
    return rows.map(factOf);
  }

  async recordFact(
    filingId: string,
    taxYear: number,
    input: { category: string; key: string; value: unknown; sourceNote: string },
  ): Promise<string> {
    const id = makeId("fact");
    const userId = await this.owner(filingId);
    const fact = { ...input };
    await bindInterestAnswers({ userId, filingId }, taxYear, [fact]);
    await this.kernel.db.execute(
      `INSERT INTO tax_facts (id, user_id, filing_id, tax_year, category, fact_key, fact_value, source_note)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        userId,
        filingId,
        taxYear,
        fact.category,
        fact.key,
        JSON.stringify(fact.value),
        fact.sourceNote,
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
    return rows.map(factOf);
  }

  async listDecisions(filingId: string): Promise<StoredDecisionRow[]> {
    const rows = await this.kernel.db.query(
      `SELECT id, user_id, tax_year, decision_key, decision, rationale, supporting_fact_keys,
              confidence, source_note, created_at, verdict, verdict_reason, verdict_at,
              latest_review_run_id, authority_citations
       FROM ai_decisions WHERE filing_id = ? ORDER BY created_at DESC, rowid DESC`,
      [filingId],
    );
    return rows.map(decisionOf);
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
      out.push(reviewRunOf(run, stepRows));
    }
    return out;
  }

  async listOpenQuestions(filingId: string): Promise<OpenQuestionRecord[]> {
    const rows = await this.kernel.db.query(
      `SELECT id, filing_id, status, question, context, decision_id, created_at, resolved_at
       FROM open_questions WHERE filing_id = ? ORDER BY created_at DESC`,
      [filingId],
    );
    return rows.map(questionOf);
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
    return rows.map(actionOf);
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
    return rows.map(documentOf);
  }

  /* Cade's createDocument: its storage path and row, so Cade's tools find the upload. */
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

  /* The list of Ask threads. Cade's db/askThreads.ts reads and writes the turns. */
  async listAskThreads(): Promise<AskThreadRecord[]> {
    const rows = await this.kernel.db.query(
      `SELECT id, title, created_at FROM ask_threads WHERE user_id = ? ORDER BY created_at DESC`,
      [LOCAL_USER_ID],
    );
    return rows.map((row) => ({
      id: String(row.id),
      title: String(row.title),
      createdAt: String(row.created_at ?? ""),
    }));
  }

  loadSettings(): Promise<DesktopSettings> {
    return loadSettings(this.kernel.db);
  }

  saveSettings(settings: DesktopSettings): Promise<void> {
    return saveSettings(this.kernel.db, settings);
  }
}
