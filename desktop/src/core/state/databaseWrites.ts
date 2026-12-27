/*
 * Every write to the database passes here and names its tables. The state that is read from a
 * table listens, so nobody who writes has to tell a screen that it is out of date.
 */
import type { DbAdapter } from "../../kernel/types";

const SPACES = /\s+/;
/* What can follow a table's name with no space: "tax_facts(id, …". */
const AFTER_NAME = /[(;]/;

const plainName = (word: string): string => {
  const [name] = word.split(AFTER_NAME);
  return name.replaceAll('"', "").replace("main.", "");
};

/** The table that a statement writes; null when it only reads. */
export function writtenTable(sql: string): string | null {
  const words = sql.trim().split(SPACES);
  const upper = words.map((word) => word.toUpperCase());
  const wordAfter = (keyword: string) => words[upper.indexOf(keyword) + 1] ?? "";
  switch (upper[0]) {
    case "INSERT":
    case "REPLACE":
      return plainName(wordAfter("INTO"));
    case "DELETE":
      return plainName(wordAfter("FROM"));
    case "UPDATE":
      /* UPDATE OR IGNORE table … */
      return plainName(upper[1] === "OR" ? words[3] : words[1]);
    default:
      return null;
  }
}

type WriteListener = (tables: ReadonlySet<string>) => void;

export class DatabaseWrites {
  private readonly listeners = new Set<WriteListener>();

  /** Calls the listener after each write to one of these tables. */
  listen(tables: readonly string[], listener: () => void): () => void {
    const onWrite: WriteListener = (written) => {
      if (tables.some((table) => written.has(table))) listener();
    };
    this.listeners.add(onWrite);
    return () => void this.listeners.delete(onWrite);
  }

  private announce(statements: readonly { sql: string }[]): void {
    const tables = new Set(
      statements.map(({ sql }) => writtenTable(sql)).filter((table) => table !== null),
    );
    if (tables.size > 0) for (const listener of [...this.listeners]) listener(tables);
  }

  /** The same database, which announces what was written to it. */
  watch(db: DbAdapter): DbAdapter {
    const announced = async <T>(statements: readonly { sql: string }[], done: Promise<T>) => {
      const result = await done;
      this.announce(statements);
      return result;
    };
    return {
      ...db,
      execute: (sql, params) => announced([{ sql }], db.execute(sql, params)),
      run: (sql, params) => announced([{ sql }], db.run(sql, params)),
      batch: (statements) => announced(statements, db.batch(statements)),
    };
  }
}
