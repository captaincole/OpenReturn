/*
 * Run the reader job on small synthetic documents without a WebView. The window suite
 * exercises isolation and worker termination. No extra process or network is needed here.
 */
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { gunzipSync } from "node:zlib";
import { vi } from "vitest";
import type { Apart } from "../../src/mastra/documents/apart";
import type { Engine } from "../../src/mastra/documents/ocrEngine";

vi.mock("../../src/mastra/documents/canvas", () => import("./canvas"));
vi.mock("../../src/mastra/documents/ocrEngine", () => ({
  async newEngine() {
    const load = createRequire(import.meta.url);
    const script = load.resolve("tesseract.js/src/worker-script/index.js");
    delete load.cache[script];
    const engine = load(script) as Engine & { setAdapter(adapter: { getCore: unknown }): void };
    const getCore = load("tesseract.js/src/worker-script/node/getCore.js");
    await getCore(1, undefined, { progress: () => {} });
    engine.setAdapter({ getCore });
    const language = load.resolve("@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz");
    return { engine, data: gunzipSync(readFileSync(language)) };
  },
}));

vi.mock("../../src/mastra/documents/apart", () => ({
  async start(): Promise<Apart> {
    const { worksFor } = await import("../../src/mastra/documents/readerJob");
    return {
      work: (job, hear) => worksFor(async (said) => hear(said))(job),
      rest() {},
      stop() {},
      isThere: () => true,
      ending: () => "finished",
    };
  },
}));
