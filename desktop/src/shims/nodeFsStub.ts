/*
 * Browser/WebWorker stub for node:fs.
 * engine/src/catalog.ts imports `promises as fs` solely for offline test helpers, and
 * cade/src/mastra/db/appDb.ts imports mkdirSync for its Node default path. Runtime
 * catalogs are bundled statically and the desktop hands Cade its own database client,
 * so none of these is invoked at runtime.
 */
const disabled = (): never => {
  throw new Error("node:fs is not available in the desktop WebView");
};

export const promises = {
  readFile(): Promise<never> {
    return Promise.reject(
      new Error("node:fs is intentionally disabled inside the protected browser engine Worker"),
    );
  },
};

export const mkdirSync = disabled;
export const existsSync = (): boolean => false;

export default { promises, mkdirSync, existsSync };
