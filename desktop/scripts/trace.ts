/*
 * Prints what Cade did in his last turns, from the desktop app's database.
 *
 *   npm --prefix desktop run trace                 the last 5 turns: steps, times, tokens, errors
 *   npm --prefix desktop run trace -- 20           the last 20
 *   npm --prefix desktop run trace -- 1 --full     with every message, input and output
 *   npm --prefix desktop run trace -- --calls      the last model calls of Canon and the readers
 *   npm --prefix desktop run trace -- --log        the errors that no screen showed
 *
 * With no --full it prints no word of a conversation and no amount of a return: `--full` is
 * for made-up people, or for your own eyes. OPENRETURN_DESKTOP_DATA_DIR names another data folder.
 */
import { existsSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";

type Row = Record<string, string | number | null>;

const args = process.argv.slice(2);
const has = (flag: string) => args.includes(flag);
const count = Number(args.find((arg) => Number(arg) > 0) ?? 5);
/* The system's folder for the app's data, as Tauri names it (src-tauri/src/lib.rs, returns_folder). */
function appDataFolder(): string {
  const app = "org.openreturn.desktop";
  if (process.platform === "darwin") return join(homedir(), "Library/Application Support", app);
  if (process.platform === "win32") return join(process.env.APPDATA ?? homedir(), app);
  return join(process.env.XDG_DATA_HOME ?? join(homedir(), ".local/share"), app);
}
const folder = process.env.OPENRETURN_DESKTOP_DATA_DIR || appDataFolder();
const file = join(folder, "openreturn.db");

if (!existsSync(file)) {
  console.error(`No database at ${file}. Start the app once, or set OPENRETURN_DESKTOP_DATA_DIR.`);
  process.exit(1);
}
const db = new DatabaseSync(file, { readOnly: true });
const rows = (sql: string, ...params: (string | number)[]) =>
  db.prepare(sql).all(...params) as Row[];

if (rows("SELECT name FROM sqlite_master WHERE name = 'trace_turns'").length === 0) {
  console.error("This database has no trace yet. Open the app once with the current code.");
  process.exit(1);
}

const seconds = (ms: Row[string]) =>
  ms === null ? "running" : `${(Number(ms) / 1000).toFixed(1)} s`;
const tokens = (row: Row) =>
  row.input_tokens === null ? "" : `  ${row.input_tokens} tokens in, ${row.output_tokens} out`;

/* An error can hold the words of an answer, so without --full only its first words show. */
const errorOf = (row: Row) =>
  row.error === null ? "" : `  ERROR ${has("--full") ? row.error : String(row.error).slice(0, 80)}`;

const printStep = (step: Row) => {
  console.log(
    `  ${step.kind}  ${step.name}  ${seconds(step.duration_ms)}${tokens(step)}${errorOf(step)}`,
  );
  if (!has("--full")) return;
  console.log(`      in:  ${step.input_json ?? ""}`);
  console.log(`      out: ${step.output_json ?? ""}`);
};

const printTurn = (turn: Row) => {
  const steps = rows("SELECT * FROM trace_steps WHERE turn_id = ? ORDER BY id", String(turn.id));
  console.log(
    `\n${turn.started_at}  ${turn.conversation}  ${turn.model}  ${turn.status}  ${seconds(turn.duration_ms)}  ${steps.length} steps${errorOf(turn)}`,
  );
  if (has("--full")) console.log(`  message: ${turn.message}`);
  steps.forEach(printStep);
};

const newest = (sql: string) => rows(`${sql} LIMIT ?`, count).reverse();

if (has("--log")) {
  for (const line of newest("SELECT * FROM app_log ORDER BY id DESC"))
    console.log(`${line.at}  ${line.message}`);
} else if (has("--calls")) {
  newest("SELECT * FROM trace_steps WHERE turn_id IS NULL ORDER BY id DESC").forEach(printStep);
} else newest("SELECT * FROM trace_turns ORDER BY started_at DESC, rowid DESC").forEach(printTurn);
