/*
 * Minimal Uint8Array-backed Buffer class shim for browser/WebWorker runtimes.
 * Needed solely because engine/src/render/fillFromCatalog.ts & renderCopies.ts
 * wrap @cantoo/pdf-lib's Uint8Array output in Buffer.from(...).
 * Extending Uint8Array ensures `val instanceof Buffer` also works cleanly.
 */
export class BrowserBuffer extends Uint8Array {
  static from(input: unknown): Uint8Array<ArrayBuffer> {
    if (input instanceof Uint8Array) return new Uint8Array(input);
    if (ArrayBuffer.isView(input)) {
      return new Uint8Array(new Uint8Array(input.buffer, input.byteOffset, input.byteLength));
    }
    if (input instanceof ArrayBuffer) return new Uint8Array(input);
    if (typeof input === "string") return new TextEncoder().encode(input);
    if (input && typeof (input as Iterable<number>)[Symbol.iterator] === "function") {
      return Uint8Array.from(input as Iterable<number>);
    }
    return Uint8Array.from((input ?? []) as ArrayLike<number>);
  }

  static isBuffer(value: unknown): value is Uint8Array {
    return value instanceof Uint8Array;
  }
}

export function ensureBufferShim(): void {
  const globalObj = globalThis as unknown as { Buffer?: unknown };
  if (typeof globalObj.Buffer !== "undefined") return;
  globalObj.Buffer = BrowserBuffer;
}
