/*
 * Browser/WebWorker stub for node:fs.
 * engine/src/catalog.ts imports `promises as fs` solely for offline test helpers;
 * runtime catalogs are bundled statically, so this stub is never invoked at runtime.
 */
export const promises = {
  readFile(): Promise<never> {
    return Promise.reject(
      new Error("node:fs is intentionally disabled inside the protected browser engine Worker"),
    );
  },
};

export default { promises };
