/*
 * State that outlives a screen. The Model keeps it in cells, a view model joins cells into what
 * one screen shows, and the screen reads that through ui/useViewModel.ts. A value is never
 * changed in place: a new value replaces it, so a reader can compare two by identity.
 */
export interface Readable<T> {
  get(): T;
  /** Calls the listener after each change, until the returned function is called. */
  subscribe(listener: () => void): () => void;
}

export class StateCell<T> implements Readable<T> {
  private readonly listeners = new Set<() => void>();

  /** `onWatched` runs when a first reader comes: the cell reads its value again. */
  constructor(
    private value: T,
    private readonly onWatched?: () => void,
  ) {}

  get watched(): boolean {
    return this.listeners.size > 0;
  }

  readonly get = (): T => this.value;

  readonly set = (next: T): void => {
    if (Object.is(next, this.value)) return;
    this.value = next;
    for (const listener of [...this.listeners]) listener();
  };

  readonly update = (change: (value: T) => T): void => this.set(change(this.value));

  readonly subscribe = (listener: () => void): (() => void) => {
    const first = !this.watched;
    this.listeners.add(listener);
    if (first) this.onWatched?.();
    return () => void this.listeners.delete(listener);
  };
}

type ReadablesOf<Values extends unknown[]> = { [At in keyof Values]: Readable<Values[At]> };

/** The value of the readable that `choose` picks for the source's value now. */
export function following<S, T>(
  source: Readable<S>,
  choose: (value: S) => Readable<T>,
): Readable<T> {
  let chosen: { by: S; readable: Readable<T> } | null = null;
  const readableNow = () => {
    const by = source.get();
    if (!chosen || !Object.is(chosen.by, by)) chosen = { by, readable: choose(by) };
    return chosen.readable;
  };
  return {
    get: () => readableNow().get(),
    subscribe(listener) {
      let followed = readableNow();
      let stop = followed.subscribe(listener);
      const stopSource = source.subscribe(() => {
        const next = readableNow();
        if (next !== followed) {
          stop();
          followed = next;
          stop = next.subscribe(listener);
        }
        listener();
      });
      return () => {
        stop();
        stopSource();
      };
    },
  };
}

/** The values of a list of readables, as one list. */
export const together = <T>(readables: Readable<T>[]): Readable<T[]> =>
  derived<T[], T[]>(readables as never, (...values) => values);

/** A value made from others. It is made again only when one of them changed. */
export function derived<Values extends unknown[], T>(
  sources: readonly [...ReadablesOf<Values>],
  make: (...values: Values) => T,
): Readable<T> {
  let made: { from: unknown[]; value: T } | null = null;
  return {
    get() {
      const from = sources.map((source) => source.get());
      if (!made || from.some((value, i) => !Object.is(value, made?.from[i])))
        made = { from, value: make(...(from as Values)) };
      return made.value;
    },
    subscribe(listener) {
      const stops = sources.map((source) => source.subscribe(listener));
      return () => stops.forEach((stop) => stop());
    },
  };
}
