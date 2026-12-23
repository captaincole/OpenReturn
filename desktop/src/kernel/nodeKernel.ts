/*
 * In-memory DesktopKernel for Vitest unit tests and browser preview mode.
 * Implements the complete single-user desktop SQL table subset in memory.
 */

import type {
  CorpusSearchHit,
  CorpusSearchResponse,
  DesktopKernel,
  LlmProxyRequest,
  LlmStreamChunk,
  ProviderId,
} from "./types";

export interface MockKernelOptions {
  corpusHits?: CorpusSearchHit[];
  onStreamRequest?: (
    request: LlmProxyRequest,
    emit: (chunk: LlmStreamChunk) => void,
  ) => Promise<void> | void;
  onJsonRequest?: (request: LlmProxyRequest) => Promise<{ status: number; body: string }>;
  loadBlankPdf?: (taxYear: number, relativeDir: string) => Promise<Uint8Array>;
}

export function createMemoryKernel(options: MockKernelOptions = {}): DesktopKernel & {
  recordedFacts: Array<Record<string, unknown>>;
  recordedDecisions: Array<Record<string, unknown>>;
} {
  const filings: Array<Record<string, unknown>> = [];
  const recordedFacts: Array<Record<string, unknown>> = [];
  const assumptions: Array<Record<string, unknown>> = [];
  const recordedDecisions: Array<Record<string, unknown>> = [];
  const openQuestions: Array<Record<string, unknown>> = [];
  const requestedActions: Array<Record<string, unknown>> = [];
  const userDocuments: Array<Record<string, unknown>> = [];
  const reviewRuns: Array<Record<string, unknown>> = [];
  const reviewSteps: Array<Record<string, unknown>> = [];
  const askThreads: Array<Record<string, unknown>> = [];
  const askTurns: Array<Record<string, unknown>> = [];
  const priorYearRuns: Array<Record<string, unknown>> = [];
  const threads = new Map<string, Record<string, unknown>>();
  const messages: Array<Record<string, unknown>> = [];
  const settings = new Map<string, string>();
  const blobs = new Map<string, Uint8Array>();
  const keys = new Map<ProviderId, string>();

  const now = () => new Date().toISOString();

  return {
    mode: "memory",
    recordedFacts,
    recordedDecisions,

    db: {
      /* Cade's SQL needs a real database: tests use tests/support/sqliteKernel.ts. */
      async run() {
        throw new Error("The memory kernel has no SQL database; open the desktop app.");
      },
      async batch() {
        throw new Error("The memory kernel has no SQL database; open the desktop app.");
      },
      async query(sql, params = []) {
        const norm = sql.replace(/\s+/g, " ").trim().toLowerCase();
        if (norm.includes("from filings")) {
          return [...filings].reverse();
        }
        if (norm.includes("from desktop_messages where thread_id = ?")) {
          return messages
            .filter((message) => message.thread_id === String(params[0]))
            .map((message) => ({ ...message }));
        }
        if (norm.includes("from desktop_threads where id = ?")) {
          const row = threads.get(String(params[0]));
          return row ? [{ ...row }] : [];
        }
        if (norm.includes("from tax_facts")) {
          const filingId = params[0] ? String(params[0]) : null;
          return recordedFacts
            .filter((fact) => !filingId || fact.filing_id === filingId)
            .slice()
            .reverse();
        }
        if (norm.includes("from assumptions")) {
          const filingId = params[0] ? String(params[0]) : null;
          return assumptions
            .filter((assumption) => !filingId || assumption.filing_id === filingId)
            .slice()
            .reverse();
        }
        if (norm.includes("from ai_decisions")) {
          const filingId = params[0] ? String(params[0]) : null;
          return recordedDecisions
            .filter((decision) => !filingId || decision.filing_id === filingId)
            .slice()
            .reverse();
        }
        if (norm.includes("from open_questions")) {
          const filingId = params[0] ? String(params[0]) : null;
          return openQuestions
            .filter((question) => !filingId || question.filing_id === filingId)
            .slice()
            .reverse();
        }
        if (norm.includes("from requested_actions")) {
          const filingId = params[0] ? String(params[0]) : null;
          return requestedActions
            .filter((action) => !filingId || action.filing_id === filingId)
            .slice()
            .reverse();
        }
        if (norm.includes("from user_documents")) {
          const filingId = params[0] ? String(params[0]) : null;
          return userDocuments
            .filter((document) => !filingId || document.filing_id === filingId)
            .slice()
            .reverse();
        }
        if (norm.includes("from review_runs")) {
          const decisionId = params[0] ? String(params[0]) : null;
          return reviewRuns
            .filter((run) => !decisionId || run.decision_id === decisionId)
            .slice()
            .reverse();
        }
        if (norm.includes("from review_run_steps")) {
          const runId = params[0] ? String(params[0]) : null;
          return reviewSteps.filter((step) => !runId || step.run_id === runId);
        }
        if (norm.includes("from ask_threads")) {
          return [...askThreads].reverse();
        }
        if (norm.includes("from ask_turns")) {
          const threadId = params[0] ? String(params[0]) : null;
          return askTurns.filter((turn) => !threadId || turn.thread_id === threadId);
        }
        if (norm.includes("from prior_year_ingest_runs")) {
          const filingId = params[0] ? String(params[0]) : null;
          return priorYearRuns
            .filter((run) => !filingId || run.filing_id === filingId)
            .slice()
            .reverse();
        }
        if (norm.includes("from desktop_settings")) {
          return Array.from(settings.entries()).map(([key, value]) => ({ key, value }));
        }
        return [];
      },

      async execute(sql, params = []) {
        const norm = sql.replace(/\s+/g, " ").trim().toLowerCase();

        if (
          norm.startsWith("insert into filings") ||
          norm.startsWith("insert or ignore into filings")
        ) {
          const id = String(params[0]);
          if (!filings.some((filing) => filing.id === id)) {
            filings.push({
              id,
              tax_year: Number(params[1]),
              title: String(params[2] ?? `${params[1]} Return`),
              status: String(params[3] ?? "draft"),
              created_at: now(),
            });
          }
          return { rows: [], rowsAffected: 1 };
        }
        if (norm.startsWith("delete from filings where id = ?")) {
          const id = String(params[0]);
          const idx = filings.findIndex((filing) => filing.id === id);
          if (idx >= 0) filings.splice(idx, 1);
          return { rows: [], rowsAffected: idx >= 0 ? 1 : 0 };
        }
        if (norm.startsWith("insert or ignore into desktop_threads")) {
          const id = String(params[0]);
          if (!threads.has(id)) {
            threads.set(id, {
              id,
              filing_id: String(params[1]),
              conversation: String(params[2]),
              loaded_tools_json: "[]",
              working_memory_json: '{"plan":[]}',
            });
          }
          return { rows: [], rowsAffected: 1 };
        }
        if (norm.startsWith("insert into desktop_messages")) {
          messages.push({
            id: String(params[0]),
            thread_id: String(params[1]),
            role: String(params[2]),
            content: String(params[3]),
            tool_calls_json: params[4] == null ? null : String(params[4]),
            tool_call_id: params[5] == null ? null : String(params[5]),
            tool_name: params[6] == null ? null : String(params[6]),
            attachment_name: params[7] == null ? null : String(params[7]),
            created_at: now(),
          });
          return { rows: [], rowsAffected: 1 };
        }
        if (norm.startsWith("update desktop_threads set working_memory_json")) {
          const row = threads.get(String(params[1]));
          if (row) row.working_memory_json = String(params[0]);
          return { rows: [], rowsAffected: row ? 1 : 0 };
        }
        if (norm.startsWith("update desktop_threads set loaded_tools_json")) {
          const row = threads.get(String(params[1]));
          if (row) row.loaded_tools_json = String(params[0]);
          return { rows: [], rowsAffected: row ? 1 : 0 };
        }
        if (norm.startsWith("insert into tax_facts")) {
          recordedFacts.push({
            id: params[0],
            user_id: params[1],
            filing_id: params[2],
            tax_year: params[3],
            category: params[4],
            fact_key: params[5],
            fact_value: params[6],
            source_note: params[7],
            created_at: now(),
          });
          return { rows: [], rowsAffected: 1 };
        }
        if (norm.startsWith("delete from tax_facts where id = ?")) {
          const idx = recordedFacts.findIndex((fact) => fact.id === String(params[0]));
          if (idx >= 0) recordedFacts.splice(idx, 1);
          return { rows: [], rowsAffected: idx >= 0 ? 1 : 0 };
        }
        if (norm.startsWith("insert into assumptions")) {
          assumptions.push({
            id: params[0],
            user_id: params[1],
            filing_id: params[2],
            tax_year: params[3],
            category: params[4],
            fact_key: params[5],
            fact_value: params[6],
            source_note: params[7],
            created_at: now(),
          });
          return { rows: [], rowsAffected: 1 };
        }
        if (norm.startsWith("insert into ai_decisions")) {
          recordedDecisions.push({
            id: params[0],
            user_id: params[1],
            filing_id: params[2],
            tax_year: params[3],
            decision_key: params[4],
            decision: params[5],
            rationale: params[6],
            supporting_fact_keys: params[7],
            confidence: params[8],
            source_note: params[9],
            verdict: params[10] ?? null,
            verdict_reason: params[11] ?? null,
            created_at: now(),
          });
          return { rows: [], rowsAffected: 1 };
        }
        if (norm.startsWith("update ai_decisions set verdict")) {
          const dec = recordedDecisions.find((decision) => decision.id === String(params[3]));
          if (dec) {
            dec.verdict = params[0];
            dec.verdict_reason = params[1];
            dec.latest_review_run_id = params[2];
            dec.verdict_at = now();
          }
          return { rows: [], rowsAffected: dec ? 1 : 0 };
        }
        if (norm.startsWith("insert into open_questions")) {
          openQuestions.push({
            id: params[0],
            user_id: params[1],
            filing_id: params[2],
            status: "open",
            question: params[3],
            context: params[4],
            decision_id: params[5],
            created_at: now(),
            resolved_at: null,
          });
          return { rows: [], rowsAffected: 1 };
        }
        if (norm.startsWith("update open_questions set status")) {
          const item = openQuestions.find((question) => question.id === String(params[1]));
          if (item) {
            item.status = params[0];
            item.resolved_at = now();
          }
          return { rows: [], rowsAffected: item ? 1 : 0 };
        }
        if (norm.startsWith("insert into requested_actions")) {
          requestedActions.push({
            id: params[0],
            user_id: params[1],
            filing_id: params[2],
            tax_year: params[3],
            conversation: params[4],
            kind: params[5],
            title: params[6],
            detail: params[7],
            document_type: params[8],
            status: "open",
            created_at: now(),
          });
          return { rows: [], rowsAffected: 1 };
        }
        if (norm.startsWith("update requested_actions set status")) {
          const item = requestedActions.find((action) => action.id === String(params[1]));
          if (item) {
            item.status = params[0];
            item.resolved_at = now();
          }
          return { rows: [], rowsAffected: item ? 1 : 0 };
        }
        if (norm.startsWith("insert into user_documents")) {
          userDocuments.push({
            id: params[0],
            user_id: params[1],
            filing_id: params[2],
            category: params[3],
            filename: params[4],
            storage_path: params[5],
            size_bytes: params[6],
            mime_type: params[7],
            created_at: now(),
          });
          return { rows: [], rowsAffected: 1 };
        }
        if (norm.startsWith("insert into review_runs")) {
          reviewRuns.push({
            id: params[0],
            decision_id: params[1],
            user_id: params[2],
            filing_id: params[3],
            status: params[4],
            final_verdict: params[5],
            iteration_count: params[6],
            duration_ms: params[7],
            started_at: now(),
            completed_at: now(),
          });
          return { rows: [], rowsAffected: 1 };
        }
        if (norm.startsWith("insert into review_run_steps")) {
          reviewSteps.push({
            id: params[0],
            run_id: params[1],
            user_id: params[2],
            filing_id: params[3],
            iteration: params[4],
            step_kind: params[5],
            input_json: params[6],
            output_json: params[7],
            duration_ms: params[8],
            created_at: now(),
          });
          return { rows: [], rowsAffected: 1 };
        }
        if (norm.startsWith("insert into ask_threads")) {
          askThreads.push({
            id: params[0],
            user_id: "local",
            title: params[1],
            jurisdictions_json: params[2],
            created_at: now(),
          });
          return { rows: [], rowsAffected: 1 };
        }
        if (norm.startsWith("insert into ask_turns")) {
          askTurns.push({
            id: params[0],
            thread_id: params[1],
            user_id: "local",
            turn_index: params[2],
            question: params[3],
            status: params[4],
            answer: params[5],
            coverage: params[6],
            citations_json: params[7],
            jurisdictions_json: params[8],
            log_json: params[9],
            duration_ms: params[10],
            created_at: now(),
          });
          return { rows: [], rowsAffected: 1 };
        }
        if (norm.startsWith("insert into prior_year_ingest_runs")) {
          priorYearRuns.push({
            id: params[0],
            user_id: "local",
            filing_id: params[1],
            document_id: params[2],
            filename: params[3],
            status: params[4],
            stage: params[5],
            page_count: params[6],
            started_at: now(),
          });
          return { rows: [], rowsAffected: 1 };
        }
        if (norm.startsWith("update prior_year_ingest_runs")) {
          const run = priorYearRuns.find((run) => run.id === String(params[params.length - 1]));
          if (run) {
            run.status = params[0];
            run.stage = params[1];
            run.forms_detected_json = params[2];
            run.facts_written_json = params[3];
            run.warnings_json = params[4];
            run.error = params[5];
            run.duration_ms = params[6];
            run.completed_at = now();
          }
          return { rows: [], rowsAffected: run ? 1 : 0 };
        }
        if (norm.startsWith("insert into desktop_settings")) {
          settings.set(String(params[0]), String(params[1]));
          return { rows: [], rowsAffected: 1 };
        }
        return { rows: [], rowsAffected: 0 };
      },
    },

    blobs: {
      async deleteBlob(relativePath) {
        for (const key of [...blobs.keys()]) {
          if (key === relativePath || key.startsWith(`${relativePath}/`)) blobs.delete(key);
        }
      },
      async saveBlob(relativePath, bytes) {
        blobs.set(relativePath, bytes);
        return relativePath;
      },
      async readBlob(relativePath) {
        const hit = blobs.get(relativePath);
        if (!hit) throw new Error(`Blob not found: ${relativePath}`);
        return hit;
      },
      async loadBlankPdf(taxYear, relativeDir) {
        if (options.loadBlankPdf) return options.loadBlankPdf(taxYear, relativeDir);
        throw new Error(`No blank PDF loader configured for ${taxYear}/${relativeDir}`);
      },
    },

    corpus: {
      async status() {
        return {
          corpusPath: "(memory)",
          corpusExists: (options.corpusHits?.length ?? 0) > 0,
          corpusDocCount: options.corpusHits?.length ?? 0,
          corpusBlockCount: options.corpusHits?.length ?? 0,
          corpusSizeMb: 0,
          federalLawExists: false,
          federalLawDocCount: 0,
          caLawExists: false,
          caLawDocCount: 0,
          appDbPath: "(memory)",
        };
      },
      async search(args): Promise<CorpusSearchResponse> {
        const hits = (options.corpusHits ?? []).slice(0, args.limit ?? 10);
        return {
          hits,
          elapsedMs: 0.4,
          ftsElapsedMs: 0.4,
          vectorElapsedMs: 0,
          scannedVectors: 0,
          library: args.library ?? "corpus",
        };
      },
      async listDocuments() {
        return [];
      },
      async getSections() {
        return [];
      },
      async getBlocks() {
        return [];
      },
      async getSource() {
        throw new Error("No embedded sources in memory preview mode");
      },
    },

    llm: {
      async streamRequest(request, onChunk) {
        if (!options.onStreamRequest) {
          onChunk({
            type: "error",
            message: "No live LLM transport in preview mode — launch via Tauri desktop app.",
          });
          return;
        }
        await options.onStreamRequest(request, onChunk);
      },
      async jsonRequest(request) {
        if (!options.onJsonRequest) {
          throw new Error("No jsonRequest handler configured");
        }
        return options.onJsonRequest(request);
      },
    },

    keychain: {
      async hasKey(provider) {
        return keys.has(provider);
      },
      async setKey(provider, apiKey) {
        keys.set(provider, apiKey);
      },
      async deleteKey(provider) {
        keys.delete(provider);
      },
    },
  };
}
