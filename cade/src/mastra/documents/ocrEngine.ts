/// <reference path="./tesseract.d.ts" />
/* The reader gets the OCR engine and language data from this app. */
import languageFile from "@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz?url";
import core from "tesseract.js-core/tesseract-core-simd-lstm.js";
import coreFile from "tesseract.js-core/tesseract-core-simd-lstm.wasm?url";
import script from "tesseract.js/src/worker-script/index.js";

import { spend } from "./spend";

export type Answer = { status: "resolve" | "reject" | "progress"; data: unknown };
export interface Engine {
  dispatchHandlers(packet: object, answer: (answer: Answer) => void): void;
}

async function fileOf(address: string): Promise<Response> {
  const response = await fetch(address);
  if (!response.ok) throw new Error(`a file of the app is missing: ${response.status}`);
  return response;
}

/* A build may already have unpacked it: gzip has a mark of its own. */
async function unpacked(response: Response): Promise<Uint8Array> {
  const bytes = new Uint8Array(await response.arrayBuffer());
  if (bytes[0] !== 0x1f || bytes[1] !== 0x8b) return bytes;
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

let isUsed = false;
export async function newEngine(): Promise<{ engine: Engine; data: Uint8Array }> {
  /* A worker has the script once, and with it one engine. After a failure another worker reads on. */
  if (isUsed) {
    spend();
    await new Promise(() => {});
  }
  isUsed = true;
  const [wasm, data] = await Promise.all([
    fileOf(coreFile).then((response) => response.arrayBuffer()),
    fileOf(languageFile).then(unpacked),
  ]);
  const getCore = async () => (settings: object) => core({ ...settings, wasmBinary: wasm });
  script.setAdapter({ getCore });
  return { engine: script, data };
}
