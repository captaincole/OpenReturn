/*
 * The app's own log: an error that no screen shows (a promise nobody waited for, a
 * console.error) is kept in the database, so `npm run trace -- --log` can show it later.
 */
import type { DbAdapter } from "../kernel/types";

const KEPT = 500;

const SCHEMA = `CREATE TABLE IF NOT EXISTS app_log (
  id      INTEGER PRIMARY KEY AUTOINCREMENT,
  at      TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  message TEXT NOT NULL
)`;

const wordOf = (part: unknown): string => {
  if (part instanceof Error) return part.stack ?? part.message;
  return typeof part === "string" ? part : (JSON.stringify(part) ?? String(part));
};

export async function logError(db: DbAdapter, ...parts: unknown[]): Promise<void> {
  try {
    await db.execute(`INSERT INTO app_log (message) VALUES (?)`, [
      parts.map(wordOf).join(" ").slice(0, 4000),
    ]);
    await db.execute(`DELETE FROM app_log WHERE id <= (SELECT max(id) FROM app_log) - ?`, [KEPT]);
  } catch {
    /* The log is the last place an error can go. */
  }
}

let connected: DbAdapter | null = null;

/** Keeps the page's errors from now on. A second call only changes the database. */
export async function keepErrors(db: DbAdapter): Promise<void> {
  await db.execute(SCHEMA);
  const first = connected === null;
  connected = db;
  if (!first || typeof window === "undefined") return;
  const keep = (...parts: unknown[]) => void (connected && logError(connected, ...parts));
  const print = console.error.bind(console);
  console.error = (...parts: unknown[]) => {
    print(...parts);
    keep(...parts);
  };
  window.addEventListener("error", (event) => keep(event.error ?? event.message));
  window.addEventListener("unhandledrejection", (event) => keep("Unhandled:", event.reason));
}
