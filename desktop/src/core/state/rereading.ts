/* State that is read from the database, and read again after each write to its tables. */
import type { DatabaseWrites } from "./databaseWrites";
import { StateCell, type Readable } from "./readable";

/** One reading at a time. It is repeated until it began after the last request for one. */
export class Rereading {
  private running: Promise<void> | null = null;
  private outOfDate = false;

  constructor(
    private readonly what: string,
    private readonly read: () => Promise<void>,
  ) {}

  /** Reads again. Calls that come during a reading share the next one. */
  readonly now = (): Promise<void> => {
    this.outOfDate = true;
    this.running ??= this.untilCurrent();
    return this.running;
  };

  /** What a running reading finds is out of date, so it reads once more. */
  repeatIfRunning(): void {
    this.outOfDate = this.running !== null;
  }

  private async untilCurrent(): Promise<void> {
    while (this.outOfDate) {
      this.outOfDate = false;
      try {
        await this.read();
      } catch (err) {
        console.error(`[${this.what}] could not be read:`, err);
      }
    }
    /* In the same step as the last look at outOfDate, so no write falls between the two. */
    this.running = null;
  }
}

export interface Saved<T> {
  state: Readable<T>;
  refresh(): Promise<void>;
}

/** What `read` gives, kept current while somebody watches it. */
export function savedState<T>(args: {
  what: string;
  writes: DatabaseWrites;
  tables: readonly string[];
  nothing: T;
  read: () => Promise<T>;
}): Saved<T> {
  const { what, writes, tables, nothing, read } = args;
  const cell: StateCell<T> = new StateCell(nothing, () => void rereading.now());
  const rereading = new Rereading(what, async () => cell.set(await read()));
  writes.listen(tables, () => {
    if (cell.watched) void rereading.now();
  });
  return { state: cell, refresh: rereading.now };
}

/** One saved state for each key, made when it is first asked for. */
export function savedByKey<T>(make: (key: string) => Saved<T>): (key: string) => Saved<T> {
  const made = new Map<string, Saved<T>>();
  return (key) => {
    const saved = made.get(key) ?? make(key);
    made.set(key, saved);
    return saved;
  };
}
