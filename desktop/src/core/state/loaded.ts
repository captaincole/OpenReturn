/*
 * What is only read, and never written by the app: a document of the library, a section of the
 * law, a chart. Each has a state of its own, so what is read late is found under its own name.
 */
import { StateCell, type Readable } from "./readable";

export interface Loaded<T> {
  /** Null until it is read, and when it could not be. */
  value: T | null;
  /** Why it could not be read. */
  problem: string | null;
}

export const NOT_LOADED: Loaded<never> = { value: null, problem: null };

/**
 * Reads what a key names each time that a first screen shows it: a library can be installed
 * meanwhile. Until the new one is there, the screen keeps the one before.
 */
export function loadedByKey<T>(
  load: (key: string) => Promise<T>,
): (key: string) => Readable<Loaded<T>> {
  const cells = new Map<string, StateCell<Loaded<T>>>();
  return (key) => {
    const known = cells.get(key);
    if (known) return known;
    const read = async () => {
      try {
        cell.set({ value: await load(key), problem: null });
      } catch (err) {
        cell.set({ value: null, problem: err instanceof Error ? err.message : String(err) });
      }
    };
    const cell: StateCell<Loaded<T>> = new StateCell<Loaded<T>>(NOT_LOADED, () => void read());
    cells.set(key, cell);
    return cell;
  };
}
