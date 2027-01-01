/*
 * The Node globals that Cade's and Canon's code use when they run. A WebView has neither, so
 * each use would throw. Import this file first.
 *
 * - `process.env`: settings (DECISION_REVIEW, EMBEDDINGS_MODEL). Here every one is unset, and
 *   the code takes its own default.
 * - `Buffer`: generate-tax-documents wraps the bytes of its files in it.
 *
 * The tests run in Node, which has both: tests/e2e/specs/cadeTools.e2e.ts checks the real page.
 */
import { ensureBufferShim } from "./bufferPolyfill";

const page = globalThis as { process?: { env: Record<string, string | undefined> } };
page.process ??= { env: {} };
ensureBufferShim();
