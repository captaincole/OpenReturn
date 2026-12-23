/*
 * Cade's and Canon's code read settings from process.env when they run (DECISION_REVIEW,
 * EMBEDDINGS_MODEL). A WebView has no `process`, so each read would throw. Here every
 * setting is unset, and the code takes its own default. Import this file first.
 */
const page = globalThis as { process?: { env: Record<string, string | undefined> } };
page.process ??= { env: {} };

export {};
