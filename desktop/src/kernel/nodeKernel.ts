/*
 * A DesktopKernel with no Rust behind it: files and keys in memory, and a scripted model.
 * Tests build on it, and the page falls back to it when it runs in a plain browser.
 */

import type { DesktopKernel, LlmProxyRequest, LlmStreamChunk, ProviderId } from "./types";

export interface MockKernelOptions {
  onStreamRequest?: (
    request: LlmProxyRequest,
    emit: (chunk: LlmStreamChunk) => void,
  ) => Promise<void> | void;
  onJsonRequest?: (request: LlmProxyRequest) => Promise<{ status: number; body: string }>;
  loadBlankPdf?: (taxYear: number, relativeDir: string) => Promise<Uint8Array>;
}

/* Cade's and Canon's SQL needs a real database: tests use tests/unit/support/sqliteKernel.ts. */
function noDatabase(): Promise<never> {
  return Promise.reject(new Error("The memory kernel has no SQL database; open the desktop app."));
}

function memoryBlobs(options: MockKernelOptions): DesktopKernel["blobs"] {
  const blobs = new Map<string, Uint8Array>();
  return {
    async deleteBlob(relativePath) {
      for (const key of [...blobs.keys()]) {
        if (key === relativePath || key.startsWith(`${relativePath}/`)) blobs.delete(key);
      }
    },
    async saveBlob(relativePath, bytes) {
      blobs.set(relativePath, bytes);
      return relativePath;
    },
    async readBlob(relativePath) {
      const hit = blobs.get(relativePath);
      if (!hit) throw new Error(`Blob not found: ${relativePath}`);
      return hit;
    },
    async loadBlankPdf(taxYear, relativeDir) {
      if (options.loadBlankPdf) return options.loadBlankPdf(taxYear, relativeDir);
      throw new Error(`No blank PDF loader configured for ${taxYear}/${relativeDir}`);
    },
  };
}

const emptyLibrary: DesktopKernel["corpus"] = {
  async status() {
    return {
      corpusPath: "(memory)",
      corpusExists: false,
      corpusDocCount: 0,
      corpusBlockCount: 0,
      corpusSizeMb: 0,
      federalLawExists: false,
      federalLawDocCount: 0,
      caLawExists: false,
      caLawDocCount: 0,
      appDbPath: "(memory)",
    };
  },
  query: noDatabase,
  async listDocuments() {
    return [];
  },
  async getSections() {
    return [];
  },
  async getBlocks() {
    return [];
  },
  async getSource() {
    throw new Error("No embedded sources in memory preview mode");
  },
};

function scriptedModel(options: MockKernelOptions): DesktopKernel["llm"] {
  return {
    async streamRequest(request, onChunk) {
      if (!options.onStreamRequest) {
        onChunk({
          type: "error",
          message: "No live LLM transport in preview mode — launch via Tauri desktop app.",
        });
        return;
      }
      await options.onStreamRequest(request, onChunk);
    },
    async jsonRequest(request) {
      if (!options.onJsonRequest) {
        throw new Error("No jsonRequest handler configured");
      }
      return options.onJsonRequest(request);
    },
  };
}

function memoryKeys(): DesktopKernel["keychain"] {
  const keys = new Map<ProviderId, { value: string; persist: boolean }>();
  return {
    async hasKey(provider) {
      return keys.has(provider);
    },
    async keySource(provider) {
      const entry = keys.get(provider);
      if (!entry) return "none";
      return entry.persist ? "file" : "session";
    },
    async setKey(provider, apiKey, options) {
      keys.set(provider, { value: apiKey, persist: options?.persist ?? true });
    },
    async deleteKey(provider) {
      keys.delete(provider);
    },
  };
}

export function createMemoryKernel(options: MockKernelOptions = {}): DesktopKernel {
  return {
    mode: "memory",
    db: { query: noDatabase, execute: noDatabase, run: noDatabase, batch: noDatabase },
    blobs: memoryBlobs(options),
    corpus: emptyLibrary,
    llm: scriptedModel(options),
    keychain: memoryKeys(),
  };
}
