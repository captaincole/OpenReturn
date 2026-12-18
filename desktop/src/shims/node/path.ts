/*
 * Cade's appDb.ts and blobStore.ts compute their default paths at import time.
 * In the WebView those paths are never used (the desktop hands in its own
 * client and blob store), so plain string joins are enough.
 */
const join = (...parts: string[]): string => parts.filter(Boolean).join("/").replace(/\/+/g, "/");
export const resolve = join;
export { join };
export const dirname = (path: string): string => path.replace(/\/[^/]*$/, "") || "/";
export const sep = "/";
export default { resolve, join, dirname, sep };
