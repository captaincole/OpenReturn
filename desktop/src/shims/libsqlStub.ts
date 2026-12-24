/*
 * Cade's appDb.ts imports createClient for its Node default. The desktop
 * calls setAppDbClient() before any query (core/cade.ts), so this never runs.
 */
export function createClient(): never {
  throw new Error("The desktop app passes its own database client to Cade (setAppDbClient).");
}
