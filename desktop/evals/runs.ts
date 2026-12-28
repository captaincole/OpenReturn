/*
 * The runs of the evals: one at a time, in the background of the app, so a person can go to
 * another screen. Each finished document is stored at once, in evals.db: a database of its own,
 * next to the returns, so a backup of the returns has no test runs in it.
 */
import type { ModelConfig } from "../src/core/llm";
import { followReadHere, stopIfReadHere } from "../src/core/readHere";
import { StateCell, type Readable } from "../src/core/state/readable";
import type { DbAdapter, DesktopKernel } from "../src/kernel/types";
import { ingestEval } from "./ingest/definition";
import { priorYearEval } from "./prior-year/definition";
import type { EvalDefinition, EvalRow, EvalRun, EvalScope, RunStatus } from "./types";

export const EVALS: EvalDefinition[] = [ingestEval, priorYearEval];

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS evals.eval_runs (
     id          TEXT PRIMARY KEY,
     eval_id     TEXT NOT NULL,
     model       TEXT NOT NULL,
     scope       TEXT NOT NULL,
     status      TEXT NOT NULL,
     total       INTEGER NOT NULL,
     duration_ms INTEGER NOT NULL DEFAULT 0,
     error       TEXT,
     started_at  TEXT NOT NULL
   )`,
  `CREATE TABLE IF NOT EXISTS evals.eval_rows (
     run_id   TEXT NOT NULL REFERENCES eval_runs(id) ON DELETE CASCADE,
     position INTEGER NOT NULL,
     row_json TEXT NOT NULL,
     PRIMARY KEY (run_id, position)
   )`,
  /* A run lives in the page, so a new start of the app ended it. */
  `UPDATE evals.eval_runs SET status = 'stopped' WHERE status = 'running'`,
];

let ready: Promise<void> | null = null;
function ensureTables(db: DbAdapter): Promise<void> {
  ready ??= (async () => {
    for (const sql of SCHEMA) await db.execute(sql);
    await moveOldRuns(db);
  })();
  return ready;
}

/* Runs from before evals.db were in the database of the returns. */
async function moveOldRuns(db: DbAdapter): Promise<void> {
  const old = await db.query(`SELECT 1 FROM main.sqlite_master WHERE name = 'eval_runs'`);
  if (old.length === 0) return;
  await db.batch([
    { sql: `INSERT OR IGNORE INTO evals.eval_runs SELECT * FROM main.eval_runs` },
    { sql: `INSERT OR IGNORE INTO evals.eval_rows SELECT * FROM main.eval_rows` },
    { sql: `DROP TABLE main.eval_rows` },
    { sql: `DROP TABLE main.eval_runs` },
  ]);
}

/** The runs of an eval, the newest first. */
export async function listRuns(db: DbAdapter, evalId: string): Promise<EvalRun[]> {
  await ensureTables(db);
  const [runs, rows] = await Promise.all([
    db.query(`SELECT * FROM evals.eval_runs WHERE eval_id = ? ORDER BY started_at DESC`, [evalId]),
    db.query(
      `SELECT r.run_id, r.row_json FROM evals.eval_rows r JOIN evals.eval_runs e ON e.id = r.run_id
        WHERE e.eval_id = ? ORDER BY r.position`,
      [evalId],
    ),
  ]);
  return runs.map((run) => ({
    id: String(run.id),
    evalId,
    model: String(run.model),
    scope: String(run.scope) as EvalScope,
    status: String(run.status) as RunStatus,
    startedAt: String(run.started_at),
    durationMs: Number(run.duration_ms),
    total: Number(run.total),
    rows: rows
      .filter((row) => row.run_id === run.id)
      .map((row) => JSON.parse(String(row.row_json)) as EvalRow),
    current: null,
    currentSince: null,
    error: run.error == null ? null : String(run.error),
  }));
}

export async function deleteRun(db: DbAdapter, runId: string): Promise<void> {
  await db.execute(`DELETE FROM evals.eval_runs WHERE id = ?`, [runId]);
}

/* The run that is going on, or the last one of this start of the app. */
const latest = new StateCell<EvalRun | null>(null);
export const latestRun: Readable<EvalRun | null> = latest;
let stopAsked = false;

const show = (next: EvalRun): void => latest.set(next);
/** Changes the run that is going on. */
const change = (next: Partial<EvalRun>): void => latest.update((run) => run && { ...run, ...next });

/** Ends the run after the document that Cade reads now. */
export function stopRun(): void {
  stopAsked = true;
}

export interface StartOptions {
  kernel: DesktopKernel;
  model: ModelConfig;
  evalId: string;
  scope: EvalScope;
  /** Only the documents whose name has this in it. */
  filter?: string;
  /** How often each document is read. */
  repeat?: number;
}

const newRun = ({ model, evalId, scope }: StartOptions, started: number): EvalRun => ({
  id: crypto.randomUUID(),
  evalId,
  model: `${model.provider}/${model.model}`,
  scope,
  status: "running",
  startedAt: new Date(started).toISOString(),
  durationMs: 0,
  total: 0,
  rows: [],
  current: "Getting the documents",
  currentSince: started,
  error: null,
});

/** Starts a run, and gives it when it has ended. */
export async function startRun(options: StartOptions): Promise<EvalRun> {
  const { kernel, model, evalId, scope } = options;
  const definition = EVALS.find((one) => one.id === evalId);
  if (!definition) throw new Error(`No eval "${evalId}"`);
  if (latest.get()?.status === "running") throw new Error("An eval is running. Stop it first.");
  stopAsked = false;
  const started = Date.now();
  const base = newRun(options, started);
  show(base);
  try {
    await ensureTables(kernel.db);
    /*
     * Both the tab and the CLI can start a run. A saved preference must apply even
     * before the panel loads. Never turn off a setting the person just switched on.
     */
    const [saved] = await kernel.db.query(
      "SELECT value FROM desktop_settings WHERE key = 'readHere'",
    );
    if (saved?.value === "true") followReadHere(true);
    if (evalId === "prior-year") stopIfReadHere("Reading last year's return");
    const cases = await definition.load({
      scope,
      filter: options.filter,
      repeat: options.repeat ?? 1,
    });
    if (cases.length === 0) throw new Error("No document matches.");
    show({ ...base, total: cases.length });
    await kernel.db.execute(
      `INSERT INTO evals.eval_runs (id, eval_id, model, scope, status, total, started_at)
       VALUES (?, ?, ?, ?, 'running', ?, ?)`,
      [base.id, evalId, base.model, scope, cases.length, base.startedAt],
    );
    for (const [position, one] of cases.entries()) {
      if (stopAsked) break;
      change({ current: one.name, currentSince: Date.now() });
      const row = await one.run({ kernel, model });
      await kernel.db.execute(
        `INSERT INTO evals.eval_rows (run_id, position, row_json) VALUES (?, ?, ?)`,
        [base.id, position, JSON.stringify(row)],
      );
      change({ rows: [...latest.get()!.rows, row], durationMs: Date.now() - started });
    }
    await end(kernel.db, stopAsked ? "stopped" : "completed", null, started);
  } catch (err) {
    await end(kernel.db, "failed", err instanceof Error ? err.message : String(err), started);
  }
  return latest.get()!;
}

async function end(db: DbAdapter, status: RunStatus, error: string | null, started: number) {
  const durationMs = Date.now() - started;
  await db.execute(
    `UPDATE evals.eval_runs SET status = ?, error = ?, duration_ms = ? WHERE id = ?`,
    [status, error, durationMs, latest.get()!.id],
  );
  change({ status, error, durationMs, current: null, currentSince: null });
}
