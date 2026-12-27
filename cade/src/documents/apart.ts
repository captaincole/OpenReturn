/* A worker can be stopped even when the file parser is busy. */
import type { Job, Said } from "./readerJob";

export interface Apart {
  work(job: Job, hear: (said: Said) => void, over: () => void): void;
  rest(): void;
  stop(): void;
  isThere(): boolean;
  ending(): string | undefined;
}

/*
 * What the worker sends: what the reader says, or that it is of no more use (spend.ts).
 * pdf.js, which finds itself in a worker, sends a message of its own.
 */
export type Sent = { said: Said } | { spent: true };

/*
 * The OCR core needs SIMD. This module returns a vector of zeroes (i32.const 0,
 * i8x16.splat). Only its validity is checked. PDF.js calls Promise.try even to open a file.
 */
function canRead(): boolean {
  return (
    typeof Worker === "function" &&
    typeof createImageBitmap === "function" &&
    typeof DecompressionStream === "function" &&
    typeof Reflect.get(Promise, "try") === "function" &&
    typeof URL.parse === "function" &&
    typeof WebAssembly !== "undefined" &&
    WebAssembly.validate(
      new Uint8Array([
        0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 8, 1, 6, 0, 65, 0, 253,
        15, 11,
      ]),
    ) &&
    typeof OffscreenCanvas === "function" &&
    !!new OffscreenCanvas(1, 1).getContext("2d")
  );
}

/* Check when a file is offered, while the person can still be told why it won't be read. */
export function requireDocumentReader(): void {
  try {
    if (canRead()) return;
  } catch {
    /* Some web views expose a canvas but refuse to create it. */
  }
  throw new Error(
    "This computer's web view can't read documents locally. Update the web view or enter the figures by hand. Nothing was sent.",
  );
}

export async function start(): Promise<Apart> {
  requireDocumentReader();
  const worker = new Worker(new URL("./reader.worker.ts", import.meta.url), { type: "module" });
  let why: string | undefined;
  let whenOver: (() => void) | undefined;
  function end(reason: string) {
    if (why) return;
    why = reason;
    worker.terminate();
    whenOver?.();
  }
  worker.addEventListener("error", (event) => {
    /* Its words may quote the document. */
    event.preventDefault();
    end("an error of the worker");
  });
  let hear: ((said: Said) => void) | undefined;
  worker.addEventListener("message", ({ data }: MessageEvent<Sent | object>) => {
    if ("spent" in data) end("spent");
    else if ("said" in data) hear?.(data.said);
  });
  return {
    work(job, whoHears, over) {
      hear = whoHears;
      whenOver = over;
      worker.postMessage(job);
    },
    rest() {
      hear = undefined;
      whenOver = undefined;
    },
    stop: () => end("stopped"),
    isThere: () => !why,
    ending: () => why,
  };
}
