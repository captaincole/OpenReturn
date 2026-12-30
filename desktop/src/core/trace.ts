/*
 * What the agents did, step by step: each turn of Cade with its model calls and tool calls,
 * how long each took, its tokens and its error. The Ledger's Activity tab shows it, and
 * `npm run trace` prints it. It is in the return's own database and goes with the return.
 *
 * A call outside a turn (a judge of Canon, a document reader) has a row with no turn and no
 * content: Canon's own tables hold what a review or an answer read and said.
 *
 * A trace that cannot be written never stops the work it describes.
 */
import type { DbAdapter, LlmTransport, SqlValue } from "../kernel/types";
import type { LlmTurnResult, TokenUsage } from "./llm";

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS trace_turns (
     id           TEXT PRIMARY KEY,
     filing_id    TEXT NOT NULL REFERENCES filings(id) ON DELETE CASCADE,
     conversation TEXT NOT NULL,
     message      TEXT NOT NULL,
     model        TEXT NOT NULL,
     status       TEXT NOT NULL DEFAULT 'running',
     error        TEXT,
     duration_ms  INTEGER,
     started_at   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
   )`,
  `CREATE INDEX IF NOT EXISTS idx_trace_turns_filing ON trace_turns(filing_id, started_at)`,
  `CREATE TABLE IF NOT EXISTS trace_steps (
     id            INTEGER PRIMARY KEY AUTOINCREMENT,
     turn_id       TEXT REFERENCES trace_turns(id) ON DELETE CASCADE,
     kind          TEXT NOT NULL,
     name          TEXT NOT NULL,
     input_json    TEXT,
     output_json   TEXT,
     error         TEXT,
     input_tokens  INTEGER,
     output_tokens INTEGER,
     duration_ms   INTEGER NOT NULL,
     ended_at      TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
   )`,
  `CREATE INDEX IF NOT EXISTS idx_trace_steps_turn ON trace_steps(turn_id, id)`,
];

export type TurnStatus = "running" | "completed" | "failed";

export interface TraceStep {
  id: number;
  kind: "model" | "tool";
  name: string;
  input: unknown;
  output: unknown;
  error: string | null;
  tokens: TokenUsage | null;
  durationMs: number;
}

export interface TraceTurn {
  id: string;
  conversation: string;
  message: string;
  model: string;
  status: TurnStatus;
  error: string | null;
  durationMs: number | null;
  startedAt: string;
  steps: TraceStep[];
}

/* Run after Cade's schema exists: a turn belongs to a row of Cade's filings table. */
export async function ensureTraceTables(db: DbAdapter): Promise<void> {
  for (const sql of SCHEMA) await db.execute(sql);
}

const textOf = (err: unknown) => (err instanceof Error ? err.message : String(err)).slice(0, 2000);

/* `params` is a function: a value that cannot be written as JSON is caught here too. */
async function write(db: DbAdapter, sql: string, params: () => SqlValue[]): Promise<void> {
  try {
    await db.execute(sql, params());
  } catch (err) {
    console.warn("[trace] not written:", textOf(err));
  }
}

interface StepRow {
  turnId: string | null;
  kind: "model" | "tool";
  name: string;
  input?: unknown;
  output?: unknown;
  error?: string;
  tokens?: TokenUsage;
  startedAt: number;
}

const json = (value: unknown) => (value === undefined ? null : JSON.stringify(value));

/* The calls outside a turn belong to no return, so no deletion takes them: the newest stay. */
const LONE_CALLS_KEPT = 500;

async function writeStep(db: DbAdapter, step: StepRow): Promise<void> {
  await write(
    db,
    `INSERT INTO trace_steps
       (turn_id, kind, name, input_json, output_json, error, input_tokens, output_tokens, duration_ms)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    () => [
      step.turnId,
      step.kind,
      step.name,
      json(step.input),
      json(step.output),
      step.error ?? null,
      step.tokens?.input ?? null,
      step.tokens?.output ?? null,
      Date.now() - step.startedAt,
    ],
  );
  if (step.turnId !== null) return;
  await write(
    db,
    `DELETE FROM trace_steps WHERE turn_id IS NULL AND id NOT IN
       (SELECT id FROM trace_steps WHERE turn_id IS NULL ORDER BY id DESC LIMIT ?)`,
    () => [LONE_CALLS_KEPT],
  );
}

/** The record of one turn of Cade. */
export class TurnTrace {
  private readonly startedAt = Date.now();

  private constructor(
    private readonly db: DbAdapter,
    private readonly id: string,
    private readonly model: string,
  ) {}

  static async start(
    db: DbAdapter,
    turn: { filingId: string; conversation: string; message: string; model: string },
  ): Promise<TurnTrace> {
    const id = crypto.randomUUID();
    await write(
      db,
      `INSERT INTO trace_turns (id, filing_id, conversation, message, model) VALUES (?, ?, ?, ?, ?)`,
      () => [id, turn.filingId, turn.conversation, turn.message, turn.model],
    );
    return new TurnTrace(db, id, turn.model);
  }

  /** Runs one model call. `offered` says what the model could see: how much, and which tools. */
  async modelCall(
    offered: { messages: number; tools: string[] },
    call: () => Promise<LlmTurnResult>,
  ): Promise<LlmTurnResult> {
    const step = {
      turnId: this.id,
      kind: "model" as const,
      name: this.model,
      input: offered,
      startedAt: Date.now(),
    };
    try {
      const result = await call();
      const output = {
        text: result.text,
        toolCalls: result.toolCalls.map((toolCall) => toolCall.name),
        stopReason: result.stopReason,
      };
      await writeStep(this.db, { ...step, output, tokens: result.usage });
      return result;
    } catch (err) {
      await writeStep(this.db, { ...step, error: textOf(err) });
      throw err;
    }
  }

  /** Runs one tool. The loop gives a tool's error back to the model as `{ error }`. */
  async toolCall(name: string, input: unknown, call: () => Promise<unknown>): Promise<unknown> {
    const startedAt = Date.now();
    const output = await call();
    const error = (output as { error?: unknown } | null | undefined)?.error;
    await writeStep(this.db, {
      turnId: this.id,
      kind: "tool",
      name,
      input,
      output,
      error: typeof error === "string" ? error.slice(0, 2000) : undefined,
      startedAt,
    });
    return output;
  }

  async end(failure?: unknown): Promise<void> {
    const error = failure === undefined ? null : textOf(failure);
    await write(
      this.db,
      `UPDATE trace_turns SET status = ?, error = ?, duration_ms = ? WHERE id = ?`,
      () => [error === null ? "completed" : "failed", error, Date.now() - this.startedAt, this.id],
    );
  }
}

/** One model call outside a turn: its name, time, tokens and error, and none of its content. */
export async function traceLoneCall<T>(
  db: DbAdapter,
  name: string,
  call: () => Promise<T>,
  usageOf: (result: T) => TokenUsage | undefined,
): Promise<T> {
  const step = { turnId: null, kind: "model" as const, name, startedAt: Date.now() };
  try {
    const result = await call();
    await writeStep(db, { ...step, tokens: usageOf(result) });
    return result;
  } catch (err) {
    await writeStep(db, { ...step, error: textOf(err) });
    throw err;
  }
}

/* The token counts of a whole answer: Claude's, OpenAI's, or Gemini's names. */
function usageOfBody(body: string): TokenUsage | undefined {
  try {
    const parsed = JSON.parse(body) as {
      usage?: Record<string, unknown>;
      usageMetadata?: Record<string, unknown>;
    };
    const { usage, usageMetadata } = parsed;
    if (typeof usageMetadata?.promptTokenCount === "number") {
      const candidates =
        typeof usageMetadata.candidatesTokenCount === "number"
          ? usageMetadata.candidatesTokenCount
          : 0;
      const thoughts =
        typeof usageMetadata.thoughtsTokenCount === "number" ? usageMetadata.thoughtsTokenCount : 0;
      return { input: usageMetadata.promptTokenCount, output: candidates + thoughts };
    }
    const input = usage?.input_tokens ?? usage?.prompt_tokens;
    const output = usage?.output_tokens ?? usage?.completion_tokens;
    return typeof input === "number" && typeof output === "number" ? { input, output } : undefined;
  } catch {
    return undefined;
  }
}

/** The transport of Canon's judges: each request that waits for a whole answer is recorded. */
export function tracedTransport(
  transport: LlmTransport,
  db: DbAdapter,
  name: string,
): LlmTransport {
  return {
    streamRequest: (request, onChunk, signal) => transport.streamRequest(request, onChunk, signal),
    jsonRequest: (request, signal) =>
      traceLoneCall(
        db,
        name,
        () => transport.jsonRequest(request, signal),
        (response) => usageOfBody(response.body),
      ),
  };
}

const parsed = (value: unknown) => (value == null ? null : (JSON.parse(String(value)) as unknown));

const stepOf = (row: Record<string, unknown>): TraceStep => ({
  id: Number(row.id),
  kind: String(row.kind) as TraceStep["kind"],
  name: String(row.name),
  input: parsed(row.input_json),
  output: parsed(row.output_json),
  error: row.error == null ? null : String(row.error),
  tokens:
    row.input_tokens == null
      ? null
      : { input: Number(row.input_tokens), output: Number(row.output_tokens) },
  durationMs: Number(row.duration_ms),
});

/** The turns of a return, the newest first, each with its steps in order. */
export async function listTurns(db: DbAdapter, filingId: string): Promise<TraceTurn[]> {
  const [turns, steps] = await Promise.all([
    db.query(`SELECT * FROM trace_turns WHERE filing_id = ? ORDER BY started_at DESC, rowid DESC`, [
      filingId,
    ]),
    db.query(
      `SELECT step.* FROM trace_steps step JOIN trace_turns turn ON turn.id = step.turn_id
        WHERE turn.filing_id = ? ORDER BY step.id`,
      [filingId],
    ),
  ]);
  return turns.map((turn) => ({
    id: String(turn.id),
    conversation: String(turn.conversation),
    message: String(turn.message),
    model: String(turn.model),
    status: String(turn.status) as TurnStatus,
    error: turn.error == null ? null : String(turn.error),
    durationMs: turn.duration_ms == null ? null : Number(turn.duration_ms),
    startedAt: String(turn.started_at),
    steps: steps.filter((step) => step.turn_id === turn.id).map(stepOf),
  }));
}
